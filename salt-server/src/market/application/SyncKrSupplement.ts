import { reportRun } from "../../shared/lib/runReport";
import { logger } from "../../shared/config/logger";
import {
  isKrAfterHoursPollMinute,
  isKrQuoteWindow,
  isKrRateLimited,
  isSettledInvestorDay,
  kstDateOf,
  latestInvestorSettleAt,
  type KrAfterHoursFact,
  type KrIndexQuoteFact,
  type KrMarketCalendarStore,
  type KrSupplementPort,
  type KrSupplementStore,
} from "../domain";
import { loadKrSession, type ResolveKrStockUniverse } from "./SyncKrStock";

/**
 * 국내 주식 부가 정보 수집(F011 슬라이스 6 · `SRV-REQ-040` FR-49 · 50).
 *
 * **둘 다 한도에서 맨 뒤다**(FR-91: 실시간 > 보유 · 관심 폴링 > 시총 폴링 > 일봉 > 부가). 그래서 한도 초과
 * (`EGW00201`)를 한 번이라도 만나면 그 회차를 그 자리에서 멈춘다 — 재시도로 줄을 붙잡지 않고 다음 회차에 양보한다.
 * 이미 받은 값은 저장한다.
 */

/** 장전 · 장후 시간외 종가엔 5분 간격 — 현재가 폴링과 같은 박자 */
const OFF_REGULAR_EVERY_MINUTES = 5;

/**
 * 지수 현재값(FR-49). 워커가 매분 부르고(`kr-market-status`), 부를지는 여기서 정한다 — 정규장 매분 · 장전/장후 시간외
 * 종가 5분마다 · 그 밖엔 기동 뒤 한 번과 저장값이 없는 지수만. 지수 2~3개라 순서대로 부른다
 */
export class PollKrIndices {
  private polledOnce = false;

  constructor(
    private readonly kis: KrSupplementPort,
    private readonly store: KrSupplementStore,
    private readonly calendar: KrMarketCalendarStore,
    private readonly indices: readonly string[],
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute() {
    if (this.indices.length === 0) return { skipped: true as const, reason: "no_indices" as const };
    const at = this.now();
    const session = await loadKrSession(this.calendar, at);
    const minute = Math.floor(at.getTime() / 60_000);
    const regular = session.session === "regular" || session.session === "closing_auction";
    const due = regular || (isKrQuoteWindow(session) && minute % OFF_REGULAR_EVERY_MINUTES === 0);

    let codes: string[];
    if (due || !this.polledOnce) {
      this.polledOnce = true;
      codes = [...this.indices];
    } else {
      const stored = new Set((await this.store.indexQuotes([...this.indices])).map((q) => q.code));
      codes = this.indices.filter((code) => !stored.has(code));
      if (codes.length === 0) return { skipped: true as const, reason: "not_due" as const };
    }

    const facts: KrIndexQuoteFact[] = [];
    let failed = 0;
    for (const code of codes) {
      try {
        facts.push(await this.kis.indexQuote(code));
      } catch (error) {
        failed++;
        logger.warn(`국내 지수 실패 — ${code}: ${(error as Error).message}`);
        if (isKrRateLimited(error)) break;
      }
    }
    await this.store.upsertIndexQuotes(facts, this.now());
    // 장중 선(`DB-REQ-035`) — 지수가 움직이는 정규장 · 종가 단일가 때만 쌓는다. 장전 · 장후엔 값이 그대로라 같은 점만 는다
    if (regular) await this.store.appendIndexTicks(facts, at);
    return { skipped: false as const, updated: facts.length, failed };
  }
}

/** 지수 분 기록 보존(달력일) — 긴 연휴(설 · 추석 5일)에도 3거래일 이상 남는다(`DB-REQ-035` FR-2) */
export const KR_INDEX_TICK_RETENTION_DAYS = 10;

/** 지수 분 기록 정리 — 장 마감 뒤 하루 한 번(워커). 요약 띠는 마지막 거래일 하루치만 읽는다 */
export class PruneKrIndexTicks {
  constructor(
    private readonly store: KrSupplementStore,
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute() {
    const before = new Date(this.now().getTime() - KR_INDEX_TICK_RETENTION_DAYS * 86_400_000);
    const deleted = await this.store.pruneIndexTicks(before);
    logger.info(`🇰🇷 국내 지수 분 기록 정리: ${deleted}행`);
    return { deleted };
  }
}

/** 연속 실패가 이만큼이면 회차를 멈춘다 — 장애에 한도만 태우지 않는다(현재가 폴링과 같은 값) */
const CIRCUIT_FAILURES = 5;

/**
 * 종목별 투자자 순매수(FR-50) — 개장일 저녁 한 번, 유니버스(보유 → 관심 → 시총 순)만. 종목마다 최근 30거래일을 받아
 * 덮는다 — 처음 보는 종목도 첫 회차에 30거래일이 차고, 어제 저장한 잠정치는 오늘 확정치로 바뀐다.
 * 당일 행은 18:00 KST 뒤에만 저장한다(`isSettledInvestorDay`). 같은 확정 뒤에 이미 받은 종목은 건너뛴다 — 한도에 양보한
 * 회차 · 놓친 회차를 다음 회차가 이어 받는다(슬라이스 6b).
 */
export class SyncKrInvestorFlows {
  constructor(
    private readonly kis: KrSupplementPort,
    private readonly store: KrSupplementStore,
    private readonly calendar: KrMarketCalendarStore,
    private readonly universe: ResolveKrStockUniverse,
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute() {
    const at = this.now();
    const today = kstDateOf(at);
    // 휴장일엔 새 거래일이 없다 — 달력을 모르면(평일 추정) 받는다
    const [day] = await this.calendar.days(today, today);
    if (day && !day.isOpen) return { skipped: true as const, reason: "closed" as const };

    // 이어 받기 — 가장 최근 확정(18:00) 뒤에 이미 받은 종목은 건너뛴다. 30거래일을 통째로 덮으므로 다시 받아도 같은 행이다
    const universe = await this.universe.execute();
    const done = new Set(await this.store.investorFlowCodesCollectedSince(latestInvestorSettleAt(at)));
    const codes = universe.filter((code) => !done.has(code));
    if (codes.length === 0) {
      logger.info(`🇰🇷 국내 투자자 동향: 이미 받음 ${done.size}/${universe.length}종목`);
      reportRun({ rows: 0, remaining: 0, note: `이미 받음 ${done.size}/${universe.length}종목` });
      return { skipped: true as const, reason: "already_collected" as const };
    }
    let saved = 0;
    let rows = 0;
    let failed = 0;
    let consecutive = 0;
    let yielded = false;
    for (const code of codes) {
      try {
        const flows = (await this.kis.investorFlows(code)).filter((f) => isSettledInvestorDay(f.date, this.now()));
        await this.store.upsertInvestorFlows(code, flows, this.now());
        saved++;
        rows += flows.length;
        consecutive = 0;
      } catch (error) {
        failed++;
        consecutive++;
        logger.warn(`국내 투자자 동향 실패 — ${code}: ${(error as Error).message}`);
        if (isKrRateLimited(error)) {
          yielded = true;
          break;
        }
        if (consecutive >= CIRCUIT_FAILURES) break;
      }
    }
    const stopped = yielded ? " · 한도 초과로 양보" : consecutive >= CIRCUIT_FAILURES ? " · 연속 실패로 중단" : "";
    const resumed = done.size > 0 ? ` · 이어 받기(앞서 ${done.size})` : "";
    logger.info(`🇰🇷 국내 투자자 동향: ${saved}/${codes.length}종목 · ${rows}행 · 실패 ${failed}${resumed}${stopped}`);
    // 53종목 중 15종목만 받고 접은 회차도 원장에는 그냥 ok 였다(12-07)
    reportRun({ rows, remaining: codes.length - saved, note: `받음 ${saved}/${codes.length}종목 · 실패 ${failed}${stopped}` });
    return { skipped: false as const, codes: codes.length, saved, rows, failed, yielded };
  }
}

/**
 * 시간외 단일가(FR-27) — 16:11 … 18:01, 10분마다 체결 1분 뒤에 유니버스만. 워커가 매분 부르고 부를지는 여기서 정한다
 * (`isKrAfterHoursPollMinute`). 부가 작업이라 한도 초과를 만나면 회차를 접는다(FR-91) — 10분 뒤 회차가 다시 받는다.
 * 체결이 없는 종목(`null`)은 쓰지 않는다 — 앞 회차 값이 그대로 마지막 시간외 값이다
 */
export class PollKrAfterHours {
  constructor(
    private readonly kis: KrSupplementPort,
    private readonly store: KrSupplementStore,
    private readonly calendar: KrMarketCalendarStore,
    private readonly universe: ResolveKrStockUniverse,
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute() {
    const at = this.now();
    const session = await loadKrSession(this.calendar, at);
    if (!isKrAfterHoursPollMinute(at, session)) return { skipped: true as const, reason: "not_due" as const };

    const codes = await this.universe.execute();
    const facts: KrAfterHoursFact[] = [];
    let failed = 0;
    let consecutive = 0;
    let yielded = false;
    for (const code of codes) {
      try {
        const fact = await this.kis.afterHoursQuote(code);
        if (fact) facts.push(fact);
        consecutive = 0;
      } catch (error) {
        failed++;
        consecutive++;
        logger.warn(`국내 시간외 단일가 실패 — ${code}: ${(error as Error).message}`);
        if (isKrRateLimited(error)) {
          yielded = true;
          break;
        }
        if (consecutive >= CIRCUIT_FAILURES) break;
      }
    }
    await this.store.upsertAfterHours(facts, this.now());
    const stopped = yielded ? " · 한도 초과로 양보" : consecutive >= CIRCUIT_FAILURES ? " · 연속 실패로 중단" : "";
    logger.info(`🌙 국내 시간외 단일가: 체결 ${facts.length}/${codes.length}종목 · 실패 ${failed}${stopped}`);
    return { skipped: false as const, codes: codes.length, traded: facts.length, failed, yielded };
  }
}
