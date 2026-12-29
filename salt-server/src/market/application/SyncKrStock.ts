import { logger } from "../../shared/config/logger";
import { mapConcurrent } from "../../shared/lib";
import { reportRun } from "../../shared/lib/runReport";
import {
  krFiveMinuteBucketsOn,
  krMinuteDayNeedsFetch,
  krMinutesHaveClose,
  krRegularHoursOn,
  KR_TOKEN_ISSUE_WARN_PER_DAY,
  addKstDays,
  dropUnopenedKrDay,
  findDailyRewrite,
  krMinutesToFiveMinute,
  isKrQuoteWindow,
  kstAt,
  krBackfillWindow,
  lastClosedKrDay,
  krMarketSession,
  krxNoticeDays,
  kstDateOf,
  KRX_NOTICE_COVERED_THROUGH,
  type KrHeldCodesSource,
  type KrMinuteDayMark,
  type KrMarketCalendarStore,
  type KrProviderHealthPort,
  type KrSessionView,
  type KrStockMasterSource,
  type KrStockQuoteFact,
  type KrStockQuotePort,
  type KrStockStore,
  type Candle,
  type KrDailyRewrite,
  type KrBackfillWindow,
  type UniverseSnapshotStore,
} from "../domain";

/**
 * 국내 주식 수집(F011 슬라이스 0 · `SRV-REQ-040`). 워커가 부르고, 같은 유스케이스를 스크립트가 부른다.
 *
 * KIS 호출은 전부 `KisClient` 의 페이서 하나를 지나간다 — 출발 간격은 거기서 지킨다. 여기서는 응답을
 * 기다리는 동안 다음 요청이 출발하게 **동시 `KIS_CONCURRENCY` 개**로 겹쳐 부른다. 하나씩 기다리면
 * 응답 지연(약 0.75s) × 종목 수가 걸린다 — 현재가 50종목 순차 38s(2026-10-07 실측).
 * 저장은 회차당 배치 한 번이다.
 */
const KIS_CONCURRENCY = 6;

/** 장 상태 계산에 쓰는 달력 창 — 앞뒤 연휴(최장 10일 안팎)를 넉넉히 덮는다 */
const CALENDAR_WINDOW_DAYS = 20;

export const loadKrSession = async (calendar: KrMarketCalendarStore, now: Date): Promise<KrSessionView> => {
  const today = kstDateOf(now);
  const days = await calendar.days(addKstDays(today, -CALENDAR_WINDOW_DAYS), addKstDays(today, CALENDAR_WINDOW_DAYS));
  return krMarketSession(now, new Map(days.map((d) => [d.date, d.isOpen])));
};

/** 큰 백필이 지금 KIS 를 불러도 되나 · 언제 멈추나(`krBackfillWindow` — 개장일 08:30~16:00 엔 안 부른다) */
export const loadKrBackfillWindow = async (calendar: KrMarketCalendarStore, now: Date): Promise<KrBackfillWindow> => {
  const today = kstDateOf(now);
  const days = await calendar.days(addKstDays(today, -1), addKstDays(today, CALENDAR_WINDOW_DAYS));
  return krBackfillWindow(now, new Map(days.map((d) => [d.date, d.isOpen])));
};

const hhmmKst = (at: Date) => new Date(at.getTime() + 9 * 3_600_000).toISOString().slice(5, 16).replace("T", " ");

/** 유니버스 = 보유(누구든) ∪ 관심(누구든) ∪ 시총 상위 N(FR-11). 보유는 거래 입력이 `kr_stock` 을 받으면서 더했다(슬라이스 3b) */
export class ResolveKrStockUniverse {
  constructor(
    private readonly store: KrStockStore,
    private readonly held: KrHeldCodesSource,
    private readonly topN: number
  ) {}

  async execute(): Promise<string[]> {
    const [held, watched, top] = await Promise.all([
      this.held.heldCodes(),
      this.store.watchedCodes(),
      this.store.topByMarketCap(this.topN),
    ]);
    // 보유 → 관심 → 시총 — 실시간 슬롯 배정(FR-12)과 한도에 걸려 회차가 잘릴 때(FR-91) 이 순서로 먼저 받는다
    return [...new Set([...held, ...watched, ...top])];
  }
}

/** 종목 마스터(FR-10) — 매일 07:30 KST. 실패하면 이전 마스터를 그대로 둔다 */
export class SyncKrStockMaster {
  constructor(
    private readonly source: KrStockMasterSource,
    private readonly store: KrStockStore,
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute() {
    const listings = await this.source.listings();
    const at = this.now();
    await this.store.upsertListings(listings, at);
    const delisted = await this.store.markDelistedExcept(
      listings.map((l) => l.code),
      at
    );
    logger.info(`🇰🇷 국내 주식 마스터: ${listings.length}종목 · 상폐 표시 ${delisted}`);
    return { listings: listings.length, delisted };
  }
}

/** 역산 창 — 일봉 백필 2년 전부. 한 문장 집계라 길이가 비용을 크게 바꾸지 않는다 */
const DERIVE_DAYS = 730;
/** 오늘 개장 관측 기준 종목(시총 1위) · 시각 — 09:00 개장 뒤 첫 체결이 봉에 잡힐 여유 */
const PROBE_CODE = "005930";
const PROBE_AFTER_MINUTES = 9 * 60 + 10;
/** 공시 표 끝 며칠 전부터 경고하나 — 거래소 다음 해 공시(12월)를 놓치지 않게 */
const NOTICE_EXPIRY_WARN_DAYS = 31;

/**
 * 개장일 달력(FR-14). 매 평일 09:10 KST · 부팅.
 *
 * 1. KIS 휴장일 조회 — 앞으로의 휴장까지 알 수 있는 유일한 출처. **이 앱 키로는 거부된다**(2026-10-07
 *    `EGW02004`) — 실패하면 2 · 3 으로 지난날과 오늘을 채운다. 키 권한이 풀리면 1 이 그대로 이긴다
 * 2. 저장된 일봉으로 지난 개장일 역산 — 실제 체결 기록이라 지난날은 정확하다
 * 3. 오늘 09:10 이후면 시총 1위 종목의 당일 봉 유무로 오늘 개장을 확정한다(호출 1건)
 * 4. 오늘 ~ 공시 표 끝을 KRX 휴장일 공시(`krxNoticeDays`)로 채운다 — 2 · 3 이 쓴 행은 덮지 않는다(출처 우선순위).
 *    지난날 역산과 공시 표가 어긋나면 경고한다(표 오타 · 공시 뒤 임시공휴일)
 *
 * 표 끝 뒤 미래는 모른다 — 장 상태가 `calendarKnown = false` 로 그 추정을 드러낸다. 끝나기 31일 전부터 경고한다.
 */
export class SyncKrMarketCalendar {
  constructor(
    private readonly kis: KrStockQuotePort,
    private readonly calendar: KrMarketCalendarStore,
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute() {
    const at = this.now();
    const today = kstDateOf(at);

    try {
      const days = await this.kis.marketDays(today);
      await this.calendar.upsertDays(days, at, "kis");
      logger.info(`🗓️ KRX 달력(KIS): ${days.length}일 ${days[0]?.date ?? ""}~${days.at(-1)?.date ?? ""}`);
      return { source: "kis" as const, days: days.length };
    } catch (error) {
      logger.warn(`KRX 휴장일 조회 실패 — 일봉 역산으로 대신한다: ${(error as Error).message}`);
    }

    const derived = await this.calendar.daysFromDailyCandles(addKstDays(today, -DERIVE_DAYS), addKstDays(today, -1));
    await this.calendar.upsertDays(derived, at, "candles");

    const kstMinutes = Math.floor(((at.getTime() + 9 * 3_600_000) % 86_400_000) / 60_000);
    const weekday = ![0, 6].includes(new Date(`${today}T00:00:00Z`).getUTCDay());
    let todayOpen: boolean | null = null;
    if (weekday && kstMinutes >= PROBE_AFTER_MINUTES) {
      const bars = await this.kis.dailyCandles(PROBE_CODE, today, today);
      todayOpen = bars.length > 0;
      await this.calendar.upsertDays(
        [{ date: today, isOpen: todayOpen, isTradingDay: todayOpen, isBusinessDay: todayOpen, isSettlementDay: todayOpen }],
        at,
        "probe"
      );
    }

    const notice = krxNoticeDays(today, KRX_NOTICE_COVERED_THROUGH);
    await this.calendar.upsertDays(notice, at, "krx_notice");

    const noticed = new Map(krxNoticeDays(derived[0]?.date ?? today, today).map((d) => [d.date, d.isOpen]));
    const mismatched = derived.filter((d) => noticed.has(d.date) && noticed.get(d.date) !== d.isOpen).map((d) => d.date);
    if (mismatched.length > 0) logger.warn(`KRX 휴장일 공시 표가 일봉 역산과 어긋난다 — ${mismatched.join(", ")}`);
    if (addKstDays(today, NOTICE_EXPIRY_WARN_DAYS) > KRX_NOTICE_COVERED_THROUGH) {
      logger.warn(`KRX 휴장일 공시 표가 ${KRX_NOTICE_COVERED_THROUGH} 에 끝난다 — 다음 해 공시를 KRX_NOTICE_CLOSURES 에 더할 것`);
    }

    const closed = derived.filter((d) => !d.isOpen).length;
    const noticeClosed = notice.filter((d) => !d.isOpen).length;
    logger.info(
      `🗓️ KRX 달력(역산): ${derived.length}일 · 휴장 ${closed} · 오늘 ${todayOpen ?? "미확인"} · 공시 ${notice.length}일(휴장 ${noticeClosed}, ~${KRX_NOTICE_COVERED_THROUGH})`
    );
    return { source: "candles" as const, days: derived.length, closed, todayOpen, noticeDays: notice.length, mismatched };
  }
}

/** 일봉 2년(약 490 거래일, FR-20). 정기 보관 정책(`price_history` 1d 2년)과 같은 길이 */
const BACKFILL_DAYS = 730;
/** 한 호출 최대 100건 — 달력 140일이면 거래일 100일을 넘지 않는다 */
const PAGE_CALENDAR_DAYS = 140;

/**
 * 저장된 마지막 날 앞으로 겹쳐 받는 달력일(FR-42) — 마지막 날은 장중에 받은 미확정 봉일 수 있어 비교에서 빼므로,
 * 그 앞 확정 봉이 몇 개는 겹쳐야 수정주가 재작성이 보인다. 페이지(140일) 안이라 호출 수는 그대로다
 */
const REWRITE_OVERLAP_DAYS = 14;

/** from~to 를 140일 페이지로 앞으로 받아 모은다 — 저장은 부른 쪽이 한 번에 */
const fetchDailyRange = async (
  kis: KrStockQuotePort,
  code: string,
  from: string,
  to: string,
  now: Date,
  opts: { backfill?: boolean } = {}
) => {
  const candles: Candle[] = [];
  let requests = 0;
  while (from <= to) {
    const end = [addKstDays(from, PAGE_CALENDAR_DAYS - 1), to].sort()[0];
    candles.push(...dropUnopenedKrDay(await kis.dailyCandles(code, from, end, opts), now));
    requests++;
    from = addKstDays(end, 1);
  }
  return { candles, requests };
};

/**
 * 받은 봉이 저장본과 어긋나면(`findDailyRewrite`) **그 종목 이력을 통째로 다시 받아 바꾼다**(FR-42 · `FC-REQ-020` FR-10).
 * KIS 수정주가는 분할 · 병합 · 증자 · 감자 뒤 과거 쪽 전체가 새 기준으로 바뀌는데, 마지막 날부터만 이어 받으면 옛 기준
 * 과거와 새 기준 최근이 섞여 가짜 급등락(예: 1:5 병합이 +400%)이 남는다. 다 받은 뒤 한 문장으로 바꾸므로 중간에
 * 실패하면 옛 이력이 그대로 남고 다음 회차가 다시 판정한다.
 */
const applyDailyPage = async (
  kis: KrStockQuotePort,
  store: KrStockStore,
  code: string,
  fresh: Candle[],
  stored: ReadonlyArray<{ timestamp: Date; close: number }>,
  range: { earliest: Date; latest: Date },
  now: Date,
  opts: { backfill?: boolean } = {}
): Promise<{ requests: number; candles: number; rewrite: KrDailyRewrite | null }> => {
  const today = kstDateOf(now);
  const rewrite = findDailyRewrite(stored, fresh, range.latest);
  if (!rewrite) {
    await store.upsertDailyCandles(code, fresh);
    return { requests: 0, candles: fresh.length, rewrite: null };
  }
  const full = await fetchDailyRange(kis, code, kstDateOf(range.earliest), today, now, opts);
  await store.replaceDailyCandles(code, full.candles);
  logger.warn(
    `국내 주식 일봉 수정주가 재작성 — ${code}: ${kstDateOf(rewrite.timestamp)} 저장 ${rewrite.stored} → 지금 ${rewrite.fresh}, 이력 ${full.candles.length}봉 다시 받음`
  );
  return { requests: full.requests, candles: full.candles.length, rewrite };
};

/**
 * 일봉 백필 · 확정(FR-20). 부팅과 매 거래일 15:45 KST 에 돈다.
 *
 * 종목마다 **마지막 저장 일봉 날짜 앞 `REWRITE_OVERLAP_DAYS` 일부터** 오늘까지 다시 받는다 — 장중에 받은 그날 봉(미확정)을
 * 장 마감 뒤 실행이 덮어쓰고, 겹친 확정 봉으로 수정주가 재작성을 판정한다(FR-42). 처음 보는 종목은 2년 전부터. 저장은
 * 유니크 키 위의 upsert 라 재실행이 행을 늘리지 않는다. 한 종목의 실패가 회차를 멈추지 않는다.
 */
export class SyncKrDailyCandles {
  constructor(
    private readonly kis: KrStockQuotePort,
    private readonly store: KrStockStore,
    private readonly universe: ResolveKrStockUniverse,
    private readonly now: () => Date = () => new Date()
  ) {}

  /**
   * `only` — 이 코드만(유니버스에 새로 든 종목 즉시 백필, `SRV-REQ-057` FR-4). 없으면 유니버스 전부.
   */
  async execute(only?: string[]) {
    const now = this.now();
    const today = kstDateOf(now);
    const codes = only ?? (await this.universe.execute());
    const [range, stored] = await Promise.all([
      this.store.dailyCandleRange(codes),
      this.store.edgeDailyCloses(codes, "latest", REWRITE_OVERLAP_DAYS),
    ]);

    let requests = 0;
    let candles = 0;
    let failed = 0;
    let rewritten = 0;

    await mapConcurrent(codes, KIS_CONCURRENCY, async (code) => {
      const r = range.get(code);
      try {
        if (!r) {
          const page = await fetchDailyRange(this.kis, code, addKstDays(today, -BACKFILL_DAYS), today, now);
          requests += page.requests;
          await this.store.upsertDailyCandles(code, page.candles);
          candles += page.candles.length;
          return;
        }
        const page = await fetchDailyRange(this.kis, code, addKstDays(kstDateOf(r.latest), -REWRITE_OVERLAP_DAYS), today, now);
        const applied = await applyDailyPage(this.kis, this.store, code, page.candles, stored.get(code) ?? [], r, now);
        requests += page.requests + applied.requests;
        candles += applied.candles;
        if (applied.rewrite) rewritten++;
      } catch (error) {
        failed++;
        logger.warn(`국내 주식 일봉 실패 — ${code}: ${(error as Error).message}`);
      }
    });

    logger.info(
      `🕯️ 국내 주식 일봉: 종목 ${codes.length} · 요청 ${requests} · 봉 ${candles} · 재작성 ${rewritten} · 실패 ${failed}`
    );
    // 새 종목 백필(`only`)은 부른 작업의 회차다 — 그 진척을 덮지 않는다
    if (!only) reportRun({ rows: candles, remaining: failed, note: `대상 ${codes.length} · 실패 ${failed}` });
    return { codes: codes.length, requests, candles, rewritten, failed };
  }
}

/** 전 종목 일봉 하한 — 5년(사용자 결정 2026-10-09). 상장이 더 늦으면 상장일 */
const FULL_BACKFILL_YEARS = 5;
/** 첫 봉이 하한에서 이만큼 안이면 앞쪽은 다 받은 것으로 본다 — 하한 날이 휴장 · 연휴면 첫 봉이 며칠 늦다 */
const FULL_BACKFILL_SLACK_DAYS = 10;
type FullWork = { code: string; from: string; to: string; direction: "forward" | "audit" | "backward" };

/**
 * 주말 회차 하나는 전 종목 앞쪽 끝도 한 페이지 받아 대조한다 — 겹침 창이 놓친 재작성(서버가 꺼져 있던 동안 등).
 * 그 주말의 토요일 날짜, 평일이면 null. 토요일만 보던 때는 금요일 회차가 락을 쥔 채 넘어와 12월 내내 한 번도 못 돌았다(SRV-REQ-274)
 */
export const weekendSaturday = (today: string): string | null => {
  const day = new Date(`${today}T00:00:00Z`).getUTCDay();
  return day === 6 ? today : day === 0 ? addKstDays(today, -1) : null;
};
/** 계획의 단계 순서 — `plan` 이 돌려주는 순서와 같다 */
const PHASES = ["forward", "audit", "backward"] as const;

/**
 * 전 종목 일봉(FR-40 · `FC-REQ-020` FR-7). 상장 보통주 약 2,450 종목 × 5년 — 시세 유니버스(약 50)와 따로 돈다.
 *
 * 모의 키 처리량이 약 2건/s 라 첫 백필은 약 3.4만 호출 · 5시간 남짓이다. 그래서 **시세 창 밖에서만** 돌고
 * (`krBackfillWindow` — 개장일 08:30~16:00 이면 호출 0 으로 끝난다) 다음 개장일 08:30 KST 에 새 요청을 멈춘다
 * (~~밤에만 · 07:20 멈춤~~ 2026-11-16 — 맥이 평일 업무 시간에만 켜져 밤 회차가 돌지 않는다). 다 못 받은 종목은 다음 회차가 저장된 봉에서 잇는다 —
 * 진행 상태를 따로 두지 않고 **저장된 첫 · 마지막 봉**이 진행 표시다. 같은 프로세스에서 회차가 겹치면 뒤 회차는 건너뛴다.
 *
 * 순서: ① 전 종목 증분(마지막 봉 날짜 앞 `REWRITE_OVERLAP_DAYS` 일부터 오늘까지, 대개 한 호출 — 겹친 봉으로 수정주가
 * 재작성 판정, FR-42) ② 토요일이면 전 종목 앞쪽 끝 한 페이지 대조(약 2,600 호출) ③ 앞쪽 백필(첫 봉 직전부터 **거꾸로** 140일씩).
 * 재작성이면 그 종목 이력을 통째로 다시 받아 바꾼다(`applyDailyPage`).
 * 거꾸로 받다가 빈 페이지가 나오면 그 종목의 앞쪽은 끝이다(상장일 정보가 없거나 KIS 수정주가 이력이 짧은 종목) —
 * 그 종목은 다음 밤에도 한 호출만 쓴다. 정규장(`J`) 수정주가만(`KisClient.dailyCandles`).
 */
/** 전 종목 일봉 5년 백필은 페이서 맨 뒤 — 저녁 보조 수집(투자자 동향 18:40 · 21:40 · 시간외)이 먼저 나간다 */
const BACKFILL = { backfill: true } as const;

export class SyncKrFullDailyCandles {
  private running = false;
  /** 지금(또는 마지막) 회차의 남은 종목 — 건너뛴 회차도 이 수를 원장에 남긴다. 빈 ok 행이 진짜 남음을 밀어내 모니터가 "끝"이라 했다(12-17) */
  private remaining: number | null = null;
  /** 앞쪽 대조를 끝까지 마친 주말(그 토요일 날짜) */
  private auditedWeekend: string | null = null;

  constructor(
    private readonly kis: KrStockQuotePort,
    private readonly store: KrStockStore,
    private readonly calendar: KrMarketCalendarStore,
    private readonly now: () => Date = () => new Date()
  ) {}

  /**
   * 할 일 — 증분 먼저(오늘 값이 빠지지 않게), 토요일이면 앞쪽 끝 대조(FR-42), 그다음 앞쪽 백필.
   *
   * 증분은 **가장 오래 밀린 종목부터**(SRV-REQ-266) — 코드 순서였을 때 회차가 끊기면 늘 뒤쪽 코드가 남았다(12-21 182종목이 12-16 에
   * 멈춤). `through` = 일봉이 끝난 마지막 거래일. 이미 거기까지 있는 종목은 할 일이 없다 — 자정 뒤 "오늘"과 비교해 다 받은 종목을
   * 처음부터 다시 받던 것(12-18 새벽 131호출 · 새 봉 0)
   */
  plan(
    listings: Array<{ code: string; listedAt: Date | null }>,
    range: Map<string, { earliest: Date; latest: Date }>,
    today: string,
    through: string = today,
    auditDay: boolean = weekendSaturday(today) === today
  ): FullWork[] {
    const floor = addKstDays(today, -Math.round(FULL_BACKFILL_YEARS * 365.25));
    const forward: Array<FullWork & { latest: string }> = [];
    const audit: FullWork[] = [];
    const backward: FullWork[] = [];
    for (const { code, listedAt } of listings) {
      const listed = listedAt ? listedAt.toISOString().slice(0, 10) : null;
      const start = listed && listed > floor ? listed : floor;
      const r = range.get(code);
      if (!r) {
        backward.push({ code, from: start, to: today, direction: "backward" });
        continue;
      }
      const latest = kstDateOf(r.latest);
      if (latest < through) {
        forward.push({ latest, code, from: addKstDays(latest, -REWRITE_OVERLAP_DAYS), to: through, direction: "forward" });
      }
      if (auditDay) {
        const first = kstDateOf(r.earliest);
        audit.push({ code, from: first, to: addKstDays(first, PAGE_CALENDAR_DAYS - 1), direction: "audit" });
      }
      const earliest = kstDateOf(r.earliest);
      if (earliest > addKstDays(start, FULL_BACKFILL_SLACK_DAYS)) {
        backward.push({ code, from: start, to: addKstDays(earliest, -1), direction: "backward" });
      }
    }
    forward.sort((a, b) => a.latest.localeCompare(b.latest));
    return [...forward.map(({ latest: _latest, ...w }) => w), ...audit, ...backward];
  }

  async execute() {
    if (this.running) {
      logger.info("🗄️ 국내 주식 전 종목 일봉 — 이전 회차가 아직 돈다, 건너뜀");
      this.reportSkipped("이전 회차가 아직 돈다");
      return { skipped: true as const, reason: "running" as const };
    }
    this.running = true;
    try {
      const window = await loadKrBackfillWindow(this.calendar, this.now());
      if (!window.open) {
        this.reportSkipped("시세 창이라 쉼");
        logger.info(`🗄️ 국내 주식 전 종목 일봉 — 시세 창(개장일 08:30~16:00)이라 건너뜀, ${hhmmKst(window.reopensAt)} 뒤에 잇는다`);
        return { skipped: true as const, reason: "quote_window" as const };
      }
      return await this.run(window.stopAt);
    } finally {
      this.running = false;
    }
  }

  private reportSkipped(why: string) {
    reportRun({ ...(this.remaining == null ? {} : { remaining: this.remaining }), note: `${why} — 건너뜀` });
  }

  private async run(stop: Date) {
    const startedAt = this.now();
    const today = kstDateOf(startedAt);
    const weekend = weekendSaturday(today);
    const listings = await this.store.commonStockListings();
    const range = await this.store.dailyCandleRange(listings.map((l) => l.code));
    const days = await this.calendar.days(addKstDays(today, -CALENDAR_WINDOW_DAYS), today);
    const work = this.plan(listings, range, today, lastClosedKrDay(startedAt, new Map(days.map((d) => [d.date, d.isOpen]))), weekend !== null && weekend !== this.auditedWeekend);
    this.remaining = work.length;
    const auditing = work.some((w) => w.direction === "audit");
    const [recent, oldest] = await Promise.all([
      this.store.edgeDailyCloses(listings.map((l) => l.code), "latest", REWRITE_OVERLAP_DAYS),
      auditing
        ? this.store.edgeDailyCloses(listings.map((l) => l.code), "earliest", PAGE_CALENDAR_DAYS)
        : Promise.resolve(new Map<string, Array<{ timestamp: Date; close: number }>>()),
    ]);

    let requests = 0;
    let candles = 0;
    let failed = 0;
    let rewritten = 0;
    // 대조가 이미 통째로 다시 받은 종목은 같은 회차의 다른 일을 건너뛴다
    const replaced = new Set<string>();
    let done = 0;
    let stopped = false;

    // 단계마다 끝까지 — 같은 종목의 증분과 대조가 동시에 돌면 둘 다 재작성을 보고 이력을 두 번 받는다(2026-10-23 실측 3종목)
    for (const phase of PHASES) {
      await mapConcurrent(
        work.filter((w) => w.direction === phase),
        KIS_CONCURRENCY,
        async (w) => {
          if (stopped || this.now() >= stop) {
            stopped = true;
            return;
          }
          try {
            if (replaced.has(w.code)) {
              done++;
              return;
            }
            if (w.direction === "forward" || w.direction === "audit") {
              const r = range.get(w.code)!;
              const page = await fetchDailyRange(this.kis, w.code, w.from, w.to, this.now(), BACKFILL);
              const stored = (w.direction === "forward" ? recent : oldest).get(w.code) ?? [];
              const applied = await applyDailyPage(this.kis, this.store, w.code, page.candles, stored, r, this.now(), BACKFILL);
              requests += page.requests + applied.requests;
              candles += applied.candles;
              if (applied.rewrite) {
                rewritten++;
                replaced.add(w.code);
              }
            } else {
              let to = w.to;
              while (to >= w.from) {
                if (this.now() >= stop) {
                  stopped = true;
                  return;
                }
                const from = [addKstDays(to, -(PAGE_CALENDAR_DAYS - 1)), w.from].sort().reverse()[0];
                const page = dropUnopenedKrDay(await this.kis.dailyCandles(w.code, from, to, BACKFILL), this.now());
                requests++;
                if (page.length === 0) break;
                await this.store.upsertDailyCandles(w.code, page);
                candles += page.length;
                to = addKstDays(from, -1);
              }
            }
            done++;
            this.remaining = work.length - done - failed;
          } catch (error) {
            failed++;
            logger.warn(`국내 주식 전 종목 일봉 실패 — ${w.code}: ${(error as Error).message}`);
          }
        }
      );
    }

    const remaining = work.length - done - failed;
    // 멈추지 않고 대조까지 갔으면 이번 주말 몫은 끝 — 일요일 회차가 또 하지 않는다
    if (auditing && !stopped) this.auditedWeekend = weekend;
    // 실행 원장(SRV-REQ-066) — 남은 종목이 로그에만 있어 재기동 때 사라졌다(11-20 ~ 12-02, OPS-007)
    reportRun({ rows: candles, remaining, note: `대상 ${listings.length} · 끝 ${done} · 실패 ${failed}${stopped ? " · 시세 창 전 멈춤" : ""}` });
    logger.info(
      `🗄️ 국내 주식 전 종목 일봉: 대상 ${listings.length} · 할 일 ${work.length}${auditing ? "(앞쪽 대조 포함)" : ""} · 끝 ${done} · 요청 ${requests} · 봉 ${candles} · 재작성 ${rewritten} · 실패 ${failed} · 남음 ${remaining}${stopped ? ` (${hhmmKst(stop)} 시세 창 전 멈춤 — 다음 회차가 잇는다)` : ""}`
    );
    return {
      skipped: false as const,
      listings: listings.length,
      work: work.length,
      done,
      requests,
      candles,
      rewritten,
      failed,
      remaining,
      stopped,
    };
  }
}

/** 연속 실패가 이만큼이면 이번 회차를 멈춘다(FR-90 서킷) — 장애에 한도만 태우지 않는다 */
const CIRCUIT_FAILURES = 5;
/** 장전 · 시간외는 5분 간격(F011 §Worker). 정규장 실시간 종목의 나머지 칸 채우기 주기도 같다 */
const OFF_REGULAR_EVERY_MINUTES = 5;

/**
 * 실시간 종목이 나머지 칸(상하한 · PER …)을 받는 분 — `분 % 5` 가 이 값일 때. 종목 코드의 고정 해시(FNV-1a)라
 * 유니버스 · 실시간 슬롯이 바뀌어도 한 종목의 간격은 늘 5분이다.
 * 전: 41종목을 :x0 · :x5 에 몰아 받아(모의 키 초당 1건) 그 회차가 65 ~ 95초 — 다음 분 회차가 매번 건너뛰어
 * 폴링 종목 현재가가 5분마다 2분 묵었다(장중 시간당 12회, 2026-12-09 `SRV-REQ-257`).
 * **0(:x0 · :x5)은 쓰지 않는다** — :x0 엔 슬롯 밖 5분봉(`kr-slotless-minute-bars`, 47 ~ 65초)이 같은 KIS 줄을 써서
 * 실시간 9종목만 얹혀도 회차가 50 ~ 75초였다(재기동 뒤 실측, FR-4). 1 ~ 4 네 분에 나눈다
 */
/**
 * 회차 시작 뒤 이 시간이 지나면 실시간 종목 칸 채우기를 새로 시작하지 않고 다음 회차로 넘긴다(FR-5). 지수 · VI
 * (`kr-market-status`)와 같은 KIS 줄을 쓰고, 그 줄을 다른 작업(:x0 슬롯 밖 5분봉 · :x3 프로그램 매매 · :15 · :45 업종)이 나눠 쓴다 —
 * 분 배정만으로는 그 일정에 끌려다녀 61초 회차가 남았다(#289 재기동 뒤 시간당 3회, 2026-12-09).
 * 35초 = 마감 전에 시작한 조회(동시 6)가 1분 안에 끝나는 값
 */
export const KR_FIELD_REFRESH_DEADLINE_MS = 35_000;

/**
 * 실시간 종목 나머지 칸(상하한 · PER …) 채우기 주기 — 10분(SRV-REQ-265). 5분이던 때 KIS 간격을 1.2초로 넓히자
 * 장 마감 전 현재가 회차가 1분을 넘겨 15시에 11번 건너뛰었다(2026-12-18). 상하한은 하루 하나 · PER 은 현재가로
 * 다시 계산되는 값이라 10분이면 충분하다.
 */
export const KR_FIELD_REFRESH_EVERY_MINUTES = 10;
/**
 * 칸 채우기 분 — :x0(슬롯 밖 5분봉이 같은 KIS 줄) · :x3(프로그램 매매 유니버스 묶음) · :x5(5분봉 다음 회차)는 비운다.
 * 몰리는 분과 겹치면 그 분 회차만 길어진다
 */
export const KR_FIELD_REFRESH_SLOTS: readonly number[] = [1, 2, 4, 6, 7, 8, 9];

export const krFieldRefreshSlot = (code: string): number => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < code.length; i++) hash = Math.imul(hash ^ code.charCodeAt(i), 0x01000193);
  return KR_FIELD_REFRESH_SLOTS[(hash >>> 0) % KR_FIELD_REFRESH_SLOTS.length]!;
};

/**
 * 마감 동시호가 회차의 마감 — 이 뒤엔 새로 받지 않는다(SRV-REQ-265). 지수 · VI 는 다른 작업이지만 같은 KIS 줄을 쓴다.
 * 실측에서 가장 느린 조회당 1.8초면 절반(27종목)의 마지막 조회가 약 38초에 시작한다 — 35초로 두면 두 종목이 밀려 화면에 지연이 뜬다.
 * 이미 줄에 선 조회(동시 6)는 끝까지 간다
 */
export const KR_AUCTION_POLL_DEADLINE_MS = 40_000;

/**
 * 마감 동시호가(평상일 15:20 ~ 15:30) 회차가 받을 종목 — 저장 시각이 가장 오래된 절반(SRV-REQ-265). 시세가 없는 종목이 맨 앞이다.
 * 동시호가엔 체결이 없어 실시간 종목이 모두 "신선하지 않음"이 된다 — 전부 받으면 54종목 × 1.2초로 회차가 67 ~ 99초라
 * 거래일마다 네 번씩 다음 회차를 건너뛰었다(12-18 ~ 12-23). 아예 쉬면 가격은 그대로여도 3분 뒤 화면에 지연이 뜬다
 * (`KR_QUOTE_STALE_MS`). 절반이면 회차는 1분 안, 종목마다 2분에 한 번이다.
 * 분의 홀짝이 아니라 저장 시각으로 고른다 — 회차가 하나 빠져도 같은 절반을 두 번 받지 않는다
 */
export const krAuctionPollCodes = (universe: readonly string[], updatedAt: ReadonlyMap<string, Date>): string[] =>
  [...universe]
    .sort((a, b) => (updatedAt.get(a)?.getTime() ?? 0) - (updatedAt.get(b)?.getTime() ?? 0))
    .slice(0, Math.ceil(universe.length / 2));

/**
 * 현재가 1분 폴링(FR-23). 워커는 매분 부르고, **부를지 말지는 여기서** 장 상태로 정한다.
 *
 * - 정규장(09:00~15:20) — 매분
 * - 마감 동시호가(15:20~15:30) — 매분 절반씩(`krAuctionPollCodes`)
 * - 장전 · 장후 시간외 종가(08:30~09:00 · 15:30~16:00) — 5분마다
 * - 그 밖 — 건너뛴다. 단 **프로세스가 뜬 뒤 한 번은** 받는다(빈 표로 시작하지 않게, 마감 값 확정)
 * - 그 밖이어도 **시세가 한 번도 없는 유니버스 종목**은 받는다 — 밤에 처음 기록한 보유 · 관심이 아침까지 평가 0 으로
 *   남지 않게(F011 슬라이스 3b). 대개 0건이라 조회 두 번으로 끝난다
 *
 * 받은 값을 회차 끝에 한 번에 쓴다. 실패한 종목은 이전 값이 남는다 — 빈 값으로 덮지 않는다(FR-90).
 */
export class PollKrStockQuotes {
  private polledOnce = false;
  /** 마감 시각을 넘겨 다음 회차로 넘긴 실시간 종목 칸 채우기 — 다음 정규장 회차가 제 분 종목보다 먼저 받는다 */
  private readonly deferred = new Set<string>();

  constructor(
    private readonly kis: KrStockQuotePort,
    private readonly store: KrStockStore,
    private readonly calendar: KrMarketCalendarStore,
    private readonly universe: ResolveKrStockUniverse,
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute() {
    const at = this.now();
    const session = await loadKrSession(this.calendar, at);
    const minute = Math.floor(at.getTime() / 60_000);
    const regular = session.session === "regular";
    const pollDue = regular || (isKrQuoteWindow(session) && minute % OFF_REGULAR_EVERY_MINUTES === 0);

    // 기동 직후 한 번은 받되, 시간외 단일가 중이면 받지 않는다 — 그 시간 현재가는 시간외 값이다(isKrQuoteWindow)
    const bootFill = !this.polledOnce && session.session !== "after_hours_single";
    let codes: string[];
    let fieldCodes = new Set<string>();
    let deadlineMs = KR_FIELD_REFRESH_DEADLINE_MS;
    if (session.session === "closing_auction") {
      this.polledOnce = true;
      // 넘긴 칸 채우기도 이 절반에 들어 있다 — 현재가 한 번이 나머지 칸까지 준다
      this.deferred.clear();
      const universe = await this.universe.execute();
      const stored = await this.store.quotes({ codes: universe, limit: universe.length, offset: 0 });
      codes = krAuctionPollCodes(universe, new Map(stored.map((q) => [q.code, q.priceUpdatedAt])));
      // 전부 마감에 건다 — KIS 가 느려도 1분 안. 못 받은 종목은 가장 오래된 값이라 다음 회차 맨 앞이다
      fieldCodes = new Set(codes);
      deadlineMs = KR_AUCTION_POLL_DEADLINE_MS;
    } else if (pollDue || bootFill) {
      this.polledOnce = true;
      // 실시간 값이 90초 안에 들어온 종목은 체결이 이미 현재가를 준다 — 상하한 · PER 같은 나머지 칸만 10분마다 채운다.
      // 정규장엔 그 칸 채우기를 종목마다 정해진 분에 나눠 받는다(`krFieldRefreshSlot`). 장 밖 회차(5분마다)는 전부.
      // 순서는 폴링 종목(실시간 없음) → 넘겨받은 칸 → 이번 분 칸 — 칸 채우기만 마감에 걸린다(FR-5)
      const slot = minute % KR_FIELD_REFRESH_EVERY_MINUTES;
      const fresh = new Set(regular ? await this.store.realtimeFreshCodes(new Date(at.getTime() - 90_000)) : []);
      const universe = await this.universe.execute();
      const carried = universe.filter((code) => fresh.has(code) && this.deferred.has(code));
      const due = universe.filter((code) => fresh.has(code) && !this.deferred.has(code) && krFieldRefreshSlot(code) === slot);
      this.deferred.clear();
      fieldCodes = new Set([...carried, ...due]);
      codes = [...universe.filter((code) => !fresh.has(code)), ...carried, ...due];
    } else {
      // 시간외 단일가 중엔 받지 않는다 — 그 시간 현재가는 시간외 값이다
      if (session.session === "after_hours_single") return { skipped: true as const, session: session.session };
      const universe = await this.universe.execute();
      const stored = new Set((await this.store.quotes({ codes: universe, limit: universe.length, offset: 0 })).map((q) => q.code));
      codes = universe.filter((code) => !stored.has(code));
      if (codes.length === 0) return { skipped: true as const, session: session.session };
    }
    const facts: KrStockQuoteFact[] = [];
    let consecutive = 0;
    let failed = 0;
    let tripped = false;

    const startedAt = this.now().getTime();
    await mapConcurrent(codes, KIS_CONCURRENCY, async (code) => {
      // 서킷이 열리면 남은 종목은 부르지 않는다(FR-90) — 장애에 한도만 태우지 않는다
      if (tripped) return;
      // 칸 채우기는 마감 뒤 새로 시작하지 않는다 — 회차가 1분을 넘겨 다음 분 폴링이 건너뛰지 않게(FR-5)
      if (fieldCodes.has(code) && this.now().getTime() - startedAt > deadlineMs) {
        this.deferred.add(code);
        return;
      }
      try {
        facts.push(await this.kis.quote(code));
        consecutive = 0;
      } catch (error) {
        failed++;
        consecutive++;
        logger.warn(`국내 주식 현재가 실패 — ${code}: ${(error as Error).message}`);
        if (consecutive >= CIRCUIT_FAILURES && !tripped) {
          tripped = true;
          logger.warn(`국내 주식 현재가 — 연속 실패 ${consecutive}회, 이번 회차 중단`);
        }
      }
    });

    await this.store.upsertQuotes(facts, "poll_1m", this.now());
    return { skipped: false as const, session: session.session, codes: codes.length, updated: facts.length, failed, deferred: this.deferred.size };
  }
}

/**
 * 한도 초과율 — 전체 호출 중 초과(EGW00201) 비율. 수용 기준 "장중 1시간 ≤ 1%"(`SRV-REQ-057` FR-3)를 이 줄로 센다. 호출 0 이면 0
 */
export const krRateLimitRatio = (byTr: Record<string, { calls: number; rateLimited: number }>): number => {
  const all = Object.values(byTr);
  const calls = all.reduce((sum, m) => sum + m.calls, 0);
  return calls === 0 ? 0 : all.reduce((sum, m) => sum + m.rateLimited, 0) / calls;
};

/**
 * KIS 관측 지표(FR-94) — 10분마다 TR 별 호출 · 실패 · 초과 수를 한 줄로 남긴다. 토큰 발급이 하루 3회를 넘으면 경고
 * (재시작이 발급을 늘리면 DB 캐시가 깨진 것이다). 지표 저장소가 없어 로그가 지표다
 */
export class ReportKrProviderMetrics {
  constructor(private readonly health: KrProviderHealthPort) {}

  execute() {
    const { byTr, tokensIssuedToday, pacingIntervalMs } = this.health.drainMetrics();
    const snapshot = this.health.snapshot();
    const parts = Object.entries(byTr).map(([tr, m]) => `${tr} ${m.calls}/${m.failures}/${m.rateLimited}`);
    const rateLimitRatio = krRateLimitRatio(byTr);
    // 간격은 맨 끝 — 수집 모니터(`ops/collect-monitor` logtail)가 앞 칸을 읽는다
    const pacing = pacingIntervalMs === undefined ? "" : ` · 간격 ${(pacingIntervalMs / 1_000).toFixed(2)}s`;
    logger.info(
      `📊 KIS 10분(호출/실패/초과): ${parts.join(" · ") || "호출 없음"} · 초과율 ${(rateLimitRatio * 100).toFixed(1)}% · 상태 ${snapshot.status} · 연속 실패 ${snapshot.consecutiveFailures} · 오늘 토큰 ${tokensIssuedToday}${pacing}`
    );
    if (tokensIssuedToday > KR_TOKEN_ISSUE_WARN_PER_DAY) {
      logger.warn(`KIS 접근 토큰이 오늘 ${tokensIssuedToday}회 발급됐다 — DB 캐시를 확인한다`);
    }
    return { byTr, tokensIssuedToday, status: snapshot.status, rateLimitRatio };
  }
}

/**
 * 5분봉 백필 창 — ~~코인과 같은 30일~~ **1년(2026-11-16, 기획 원문 FR-21 으로 되돌림)**. 30일로 줄였던 이유는 보관 정책이었다 —
 * 국내 5분봉 보관을 400일로 늘려(`SyncMarketData` `RETENTION`) 장중 기저율(`FC-REQ-028` FR-7)이 1년 이력을 쓴다.
 * KIS 일별분봉(`FHKST03010230`)이 주는 끝이 1년이다
 */
const MINUTE_BACKFILL_DAYS = 365;
/** 한 회차 KIS 호출 상한 — 실측 처리량 약 2건/s 에서 10분 남짓. 남은 날은 다음 회차가 잇는다 */
const MINUTE_CALLS_PER_RUN = 1_200;
/**
 * 밤 백필 회차 상한(`kr-minute-backfill`) — 1년 × 유니버스 약 50종목 × 4쪽 ≈ 5만 호출을 밤 2~3번에 나눈다.
 * 2만 = 약 2건/s 에서 3시간 남짓(전 종목 일봉 회차와 한도를 나눠 쓰면 더 길다). 다음 개장일 08:30 이 오면 그 전에 멈춘다
 */
const MINUTE_BACKFILL_CALLS_PER_NIGHT = 20_000;
/** 하루 1분봉 390개 = 120 × 4 페이지 */
const MINUTE_PAGES_PER_DAY = 4;
/** 이만큼 있고 종가 봉(15:25)이 있으면 그날은 채워진 것으로 본다 — 체결 없는 5분이 드물게 있다 */
/** 다 찼다고 보는 봉 수 — 그날 칸 수(`krFiveMinuteBucketsOn` — 평상일 78 · 새해 첫날 66) − 8. 고정 70 이던 때 새해 첫날(65봉)은 늘 미완이라 회차마다 다시 받았다 */
const MINUTE_DAY_SLACK = 8;
/**
 * 종가 봉(15:25)이 없는 날을 다시 받는 기간 — 최근 개장일 이만큼. 15:40 회차엔 15:30 종가 1분봉이 아직 없는 날이 있어
 * 다음 회차가 채운다(10-30 실측). 그런데 KIS 에 종가 1분봉이 아예 없는 날도 있다(10-08 8종목 — 2026-11-02 KIS 직접 조회).
 * 그런 날을 30일 내내 회차마다 다시 받지 않게, 지난 날은 봉 수만 본다. 5 = 서버가 며칠 꺼져 있어도 종가를 놓치지 않는 여유
 */
const MINUTE_CLOSE_RETRY_OPEN_DAYS = 5;

/**
 * 5분봉 장 마감 보정 · 백필(FR-21). 평일 15:40 KST.
 *
 * - **오늘**(개장일 · 15:35 뒤): 실시간 집계를 KIS 1분봉에서 만든 5분봉으로 덮어쓴다 — 재시작 · 끊김으로 빈 버킷과
 *   슬롯 밖 종목(실시간 집계가 없다)을 채운다
 * - **받음 표**(`SRV-REQ-073`): 마감 뒤 원천을 끝까지 받은 날은 다시 받지 않는다 — 오늘 · 원천이 원래 덜 주는 날 포함(`policy/krMinuteRefetch.ts`)
 * - **지난 1년**: 봉이 모자란 날 · 종가 봉이 없는 최근 5개장일만, 최신 날부터. 회차 호출 상한을 넘으면 다음 회차가 잇는다.
 *   장 마감 회차(15:40 · 20:40)는 1,200 호출, 밤 백필 회차(`kr-minute-backfill`)는 2만 호출
 */
export class SyncKrMinuteBars {
  constructor(
    private readonly kis: KrStockQuotePort,
    private readonly store: KrStockStore,
    private readonly calendar: KrMarketCalendarStore,
    private readonly universe: ResolveKrStockUniverse,
    private readonly now: () => Date = () => new Date()
  ) {}

  /**
   * `only` — 이 코드만(유니버스에 새로 든 종목 즉시 백필, `SRV-REQ-057` FR-4). 없으면 유니버스 전부.
   * `calls` — 회차 호출 상한(기본 장 마감 회차 1,200 · 큰 백필 `MINUTE_BACKFILL_CALLS_PER_NIGHT`).
   * `stop` — 이 시각부터 새 종목·일을 고르지 않는다(큰 백필의 시세 창 앞 멈춤). 장 마감 회차는 없다
   */
  async execute(only?: string[], calls: number = MINUTE_CALLS_PER_RUN, stop?: Date) {
    const at = this.now();
    const today = kstDateOf(at);
    const kstMinutes = Math.floor(((at.getTime() + 9 * 3_600_000) % 86_400_000) / 60_000);
    // 창 끝 날은 넣지 않는다 — 보관(400일)보다 짧은 1년이라 정리와 겹치지 않지만, 30일 때 끝 날을 넣어 회차마다 다시 받고
    // 정리가 다시 지우던 낭비(2026-11-02 실측: 회차 호출의 절반)를 같은 모양으로 막아 둔다
    const from = addKstDays(today, -(MINUTE_BACKFILL_DAYS - 1));
    const calendarDays = await this.calendar.days(from, today);
    const calendar = new Map(calendarDays.map((d) => [d.date, d.isOpen]));
    // 오늘은 마감 5분 뒤부터(평상일 15:35 · 수능일 16:35) — 그 전엔 종가 분봉이 없다
    const openDays = calendarDays
      .filter((d) => d.isOpen && (d.date < today || kstMinutes >= krRegularHoursOn(today, calendar).close + 5))
      .map((d) => d.date)
      .sort()
      .reverse();
    const codes = only ?? (await this.universe.execute());
    const [coverage, marks] = await Promise.all([this.store.minuteBarCoverage(codes, from), this.store.minuteDayMarks(codes, from)]);

    // 받음 표를 믿는 날은 건너뛴다(`SRV-REQ-073` — 규칙은 `policy/krMinuteRefetch.ts`)
    const work: Array<{ code: string; date: string }> = [];
    let settled = 0;
    const closeRetryFrom = openDays[Math.min(MINUTE_CLOSE_RETRY_OPEN_DAYS, openDays.length) - 1] ?? today;
    for (const date of openDays) {
      for (const code of codes) {
        const coverageOfDay = coverage.get(code)?.get(date);
        const mark = marks.get(code)?.get(date);
        const fetch = krMinuteDayNeedsFetch({
          date,
          today,
          coverage: coverageOfDay,
          mark,
          close: krRegularHoursOn(date, calendar).close,
          complete: krFiveMinuteBucketsOn(date, calendar) - MINUTE_DAY_SLACK,
          closeRetry: date >= closeRetryFrom,
        });
        if (fetch) work.push({ code, date });
        else if (mark) settled++;
      }
    }

    let used = 0;
    let days = 0;
    let bars = 0;
    let failed = 0;
    let stopped = false;
    const budget = Math.floor(calls / MINUTE_PAGES_PER_DAY);
    const fetched: Array<{ code: string; date: string } & KrMinuteDayMark> = [];
    await mapConcurrent(work.slice(0, budget), KIS_CONCURRENCY, async ({ code, date }) => {
      // 잠에서 깨어 이어 도는 회차도 여기서 멈춘다 — 깬 시각이 시세 창 안이면 새 호출 0
      if (stopped || (stop && this.now() >= stop)) {
        stopped = true;
        return;
      }
      try {
        const minutes = [];
        const hours = krRegularHoursOn(date, calendar);
        // 마감 1분 뒤부터 거슬러 받는다(평상일 153100 · 수능일 163100) — 고정 153100 이던 때 수능일 15:30~16:30 을 영영 못 받았다
        let cursor = `${String(Math.floor((hours.close + 1) / 60)).padStart(2, "0")}${String((hours.close + 1) % 60).padStart(2, "0")}00`;
        // 오늘만 분봉 줄. 지난 날은 백필 줄 — 새 종목(`only`)은 백필, 유니버스 1년은 그 뒤(`bulk`). 1년 백필이 분봉 줄에 서서
        // 전 종목 일봉 · 시황 제목을 몇 시간 굶겼다(2026-11-17 `SRV-REQ-057` FR-9)
        const history = date === today ? undefined : only ? "backfill" : "bulk";
        // 끝까지 = 빈 쪽 또는 개장 앞에 닿음. 쪽 상한에 잘린 받기는 받음 표에 적지 않는다(다음 회차가 다시)
        let exhausted = false;
        for (let page = 0; page < MINUTE_PAGES_PER_DAY; page++) {
          const batch = await this.kis.dayMinuteCandles(code, date, cursor, history ? { history } : {});
          used++;
          if (batch.length === 0) {
            exhausted = true;
            break;
          }
          minutes.push(...batch);
          const earliest = batch.reduce((a, b) => (a.timestamp < b.timestamp ? a : b)).timestamp;
          const kst = new Date(earliest.getTime() + 9 * 3_600_000 - 60_000);
          // 그날 개장보다 앞이면 더 거슬러 가지 않는다(평상일 09:00 · 새해 첫날 · 수능일 10:00)
          if (kst.getUTCHours() * 60 + kst.getUTCMinutes() < hours.open) {
            exhausted = true;
            break;
          }
          cursor = kst.toISOString().slice(11, 19).replaceAll(":", "");
        }
        const fiveMinute = krMinutesToFiveMinute(minutes, hours);
        await this.store.replaceMinuteCandles(code, fiveMinute);
        // 원천을 받은 날만 장 시간 밖 봉을 걷는다(동시호가 중 실시간 집계가 만든 예상가 봉) — 못 받은 날은 있는 것을 지키고 다음 회차에
        if (fiveMinute.length > 0) await this.store.pruneMinuteCandlesOutside(code, date, hours);
        // 받기 시작 시각으로 적는다 — 그날이 오늘이면 같은 날, 지난 날이면 뒤 날(규칙의 "뒤 날에 받았다")
        if (exhausted) {
          fetched.push({ code, date, bars: fiveMinute.length, hasClose: krMinutesHaveClose(minutes, hours.close), fetchedAt: at });
        }
        bars += fiveMinute.length;
        days++;
      } catch (error) {
        failed++;
        logger.warn(`국내 주식 5분봉 보정 실패 — ${code} ${date}: ${(error as Error).message}`);
      }
    });

    // 받음 표 — 회차 끝에 한 문장(실패한 날은 없다). 회차가 중간에 죽으면 그 날들은 다음 회차가 한 번 더 받는다
    await this.store.saveMinuteDayMarks(fetched, from);

    // 남은 = 다음 회차가 받을 것 — 상한에 걸려 못 고른 것 + 실패한 것. 실패를 빼면 "남은 0" 이 다 된 것처럼 읽힌다
    const remaining = work.length - days;
    reportRun({ rows: bars, remaining, note: `종목·일 ${days} · 실패 ${failed} · 받음 표로 건너뜀 ${settled}${stopped ? " · 시세 창 전 멈춤" : ""}` });
    logger.info(
      `🧱 국내 주식 5분봉 보정: 종목·일 ${days} · 호출 ${used} · 봉 ${bars} · 실패 ${failed} · 남은 ${remaining}(실패 포함) · 받음 표로 건너뜀 ${settled}${stopped && stop ? ` (${hhmmKst(stop)} 시세 창 전 멈춤)` : ""}`
    );
    return { days, calls: used, bars, failed, remaining, stopped, settled };
  }

  /**
   * 큰 백필 회차 — 1년 창의 빈 날을 큰 상한으로(`kr-minute-backfill`). **시세 창(개장일 08:30~16:00)이면 호출 0** 으로 끝나고,
   * 창 밖이면 다음 개장일 08:30 에 새 요청을 멈춘다(`krBackfillWindow`, 2026-11-16 — ~~밤 22:00 만~~ 맥이 밤에 잔다)
   */
  async backfillOffHours() {
    const window = await loadKrBackfillWindow(this.calendar, this.now());
    if (!window.open) {
      logger.info(`🧱 국내 주식 5분봉 큰 백필 — 시세 창(개장일 08:30~16:00)이라 건너뜀, ${hhmmKst(window.reopensAt)} 뒤에 잇는다`);
      reportRun({ note: `시세 창 — ${hhmmKst(window.reopensAt)} 뒤에 잇는다` });
      return { skipped: true as const, reason: "quote_window" as const };
    }
    return { skipped: false as const, ...(await this.execute(undefined, MINUTE_BACKFILL_CALLS_PER_NIGHT, window.stopAt)) };
  }
}

/**
 * 실시간 슬롯 밖 종목의 장중 5분봉(`SRV-REQ-057` FR-5 — 사용자 결정 "장중에도 돌아가며"). 10분마다.
 *
 * 실시간 41칸 밖 종목은 5분봉이 장 마감 보정(15:40)에서만 생겨 장중 m5 · h1 지표가 하루 묵었다. 종목마다 지금부터 1분봉
 * 한 쪽(120개 = 2시간)을 받아 5분봉으로 묶어 병합 저장한다(`upsertMinuteCandles` — 시가는 먼저 쓴 값 · 고저 넓은 쪽).
 * 같은 분의 현재가 · 지수 · VI 뒤에 선다(`afterStatus`) — 앞에 서면 그 분 회차가 1분을 넘겼다(`SRV-REQ-265`).
 * 창 시작이 버킷 중간이면 첫 버킷은 반쪽이라 버린다. 슬롯 안 종목은 실시간 집계가 쓴다 — 건드리지 않는다
 */
export class SyncKrSlotlessMinuteBars {
  constructor(
    private readonly kis: KrStockQuotePort,
    private readonly store: KrStockStore,
    private readonly calendar: KrMarketCalendarStore,
    private readonly universe: ResolveKrStockUniverse,
    private readonly subscribed: () => string[],
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute() {
    const at = this.now();
    const session = await loadKrSession(this.calendar, at);
    if (session.session !== "regular" && session.session !== "closing_auction") {
      return { skipped: true as const, session: session.session };
    }
    const inSlot = new Set(this.subscribed());
    const codes = (await this.universe.execute()).filter((code) => !inSlot.has(code));
    const today = kstDateOf(at);
    const cursor = new Date(at.getTime() + 9 * 3_600_000).toISOString().slice(11, 19).replaceAll(":", "");

    const bars: Array<{ code: string; candle: Candle }> = [];
    let failed = 0;
    await mapConcurrent(codes, KIS_CONCURRENCY, async (code) => {
      try {
        const minutes = await this.kis.dayMinuteCandles(code, today, cursor, { afterStatus: true });
        bars.push(...completeFiveMinuteBars(minutes, session.regularHours).map((candle) => ({ code, candle })));
      } catch (error) {
        failed++;
        logger.warn(`국내 주식 슬롯 밖 5분봉 실패 — ${code}: ${(error as Error).message}`);
      }
    });
    // 한 문장 — 종목마다 흩지 않는다(`noParallelRowWrites`)
    await this.store.upsertMinuteCandles(bars);
    logger.info(`🧩 국내 슬롯 밖 5분봉: 종목 ${codes.length} · 봉 ${bars.length} · 실패 ${failed}`);
    return { skipped: false as const, codes: codes.length, bars: bars.length, failed };
  }
}

/** 1분봉 창 → 5분봉. 창 시작이 버킷 중간이면 첫(가장 오래된) 버킷은 반쪽이라 뺀다 */
export const completeFiveMinuteBars = (minutes: Candle[], hours?: { open: number; close: number }): Candle[] => {
  if (minutes.length === 0) return [];
  const five = krMinutesToFiveMinute(minutes, hours);
  const earliest = Math.min(...minutes.map((m) => m.timestamp.getTime()));
  return five.filter((bar) => bar.timestamp.getTime() >= earliest);
};

/**
 * 유니버스에 새로 든 종목 즉시 백필(`SRV-REQ-057` FR-4) — 직전 날 스냅샷(`DB-REQ-044` FR-1)에 없던 코드만 일봉 2년 + 5분봉 29일.
 * 예전엔 다음 15:45 · 15:40 회차까지 비었고, 그 전에 빠지면 영영 비었다(10-29 KODEX 인버스 — 일봉 0 · 5분봉 2).
 * 직전 스냅샷이 없으면(첫날) 고를 수 없다 — 0. 같은 날 다시 돌아도 멱등(일봉은 이어 받기 · 5분봉은 찬 날과 받음 표를 믿는 날을 건너뛴다 — ~~오늘은 15분마다 다시 받았다~~ `SRV-REQ-073`)
 */
export class BackfillKrUniverseJoiners {
  constructor(
    private readonly universe: ResolveKrStockUniverse,
    private readonly snapshots: UniverseSnapshotStore,
    private readonly daily: SyncKrDailyCandles,
    private readonly minute: SyncKrMinuteBars,
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute() {
    const [codes, previous] = await Promise.all([
      this.universe.execute(),
      this.snapshots.latestBefore("kr_stock", kstDateOf(this.now())),
    ]);
    if (!previous) return { joiners: [] as string[] };
    const known = new Set(previous);
    const joiners = codes.filter((code) => !known.has(code));
    if (joiners.length === 0) return { joiners };
    logger.info(`🆕 국내 유니버스 새 종목 ${joiners.length} — 즉시 백필: ${joiners.join(", ")}`);
    await this.daily.execute(joiners);
    await this.minute.execute(joiners);
    return { joiners };
  }
}
