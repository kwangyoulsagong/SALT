import { logger } from "../../shared/config/logger";
import {
  createHttpClient,
  createRatePacer,
  prisma,
  withRetry,
  type RatePacer,
} from "../../shared/infrastructure";
import {
  KR_ORDERBOOK_DEPTH,
  KR_PROVIDER_DEGRADED_AFTER,
  KR_RATE_LIMITED_CODE,
  kstDateOf,
  type Candle,
  type KrIndexQuoteFact,
  type KrInvestorFlowFact,
  type KrInvestorNet,
  type KrAfterHoursFact,
  type KrMarketDay,
  type KrOrderbookFact,
  type KrOrderbookLevel,
  type KrProviderHealthPort,
  type KrProviderSnapshot,
  type KrStockQuoteFact,
  type KrStockQuotePort,
  type KrSupplementPort,
  type KrMarketStatusPort,
  type KrViEventFact,
  krViKindOf,
  type KrMoveSourcePort,
  type KrIndexDailyClose,
  cleanKrNewsTitle,
  type KrNewsTitleFact,
  type KrProgramFlowFact,
} from "../domain";

/**
 * 한국투자증권 Open API — **국내 주식 시세 조회 전용** (F011 FR-1 · FR-3).
 *
 * ## 주문 · 계좌 TR 을 부를 수 없게 만든다
 *
 * KIS 규약상 `tr_id` 가 `U` 로 끝나면 주문 · 등록이고, 잔고 · 매수가능처럼 `R` 로 끝나도 계좌 TR 이
 * 있다(`TTTC8434R`). 그래서 "주문만 막는" 거부 목록이 아니라 **조회 TR 허용 목록**만 둔다 — 새 TR 을
 * 부르려면 이 표에 이름을 올려야 하고, 표에 들어갈 수 있는 접두는 `assertQueryTr` 가 정한다.
 * 레포 전체에 주문 · 계좌 TR 문자열이 0건인지는 테스트(`kisClient.test.ts`)가 따로 본다.
 *
 * ## 키 · 토큰이 로그로 새지 않게
 *
 * axios 오류 객체는 `config.headers` 에 `appkey` · `appsecret` · `authorization` 을 그대로 들고 있다.
 * 그것을 `logger.warn(msg, error)` 로 넘기면 비밀값이 로그 파일에 찍힌다. 그래서 이 파일 밖으로는
 * **원본 오류를 내보내지 않고** 상태 코드 · KIS 메시지 코드만 담은 `KisApiError` 로 바꾼다(FR-5).
 */

/** 조회 TR 허용 목록 — 이 파일이 부르는 TR 은 여기 있는 것뿐이다 */
export const KIS_QUERY_TR = {
  /** 주식현재가 시세 */
  inquirePrice: "FHKST01010100",
  /** 국내주식 기간별 시세(일/주/월/년) — 한 번에 최대 100건 */
  dailyItemChart: "FHKST03010100",
  /** 주식당일분봉조회 — 1분봉, 한 번에 최대 30건 · 당일만. 5분봉 대조 · 장 마감 보정(FR-21) */
  intradayMinutes: "FHKST03010200",
  /** 주식일별분봉조회 — 1분봉, 한 번에 최대 120건 · 최대 1년 보관. 장 마감 보정 · 과거 5분봉 백필(FR-21) */
  dailyMinutes: "FHKST03010230",
  /** 국내 휴장일 조회 — KIS 권고 "가급적 1일 1회" */
  holiday: "CTCA0903R",
  /** 국내업종 현재지수 — 코스피 · 코스닥 요약(슬라이스 6 FR-48) */
  indexPrice: "FHPUP02100000",
  /** 주식현재가 투자자 — 최근 30거래일 개인 · 외국인 · 기관 순매수(슬라이스 6 FR-29) */
  investor: "FHKST01010900",
  /** 주식현재가 호가/예상체결 — 매도 · 매수 10단계 잔량(슬라이스 6b FR-28) */
  askingPrice: "FHKST01010200",
  /** 국내주식 시간외현재가 — 시간외 단일가(슬라이스 6b FR-27). 장중엔 전부 0 이다(2026-10-27 10:12 실측) */
  overtimePrice: "FHPST02300000",
  /** 변동성완화장치(VI) 현황 — 시장 전체 한 번 · 한 쪽 30건 · 발동 시각 내림차순(F016 단계 A · `SRV-REQ-051` FR-2, 2026-11-06 실측) */
  viStatus: "FHPST01390000",
  /** 종합 시황/공시(제목) — 시장 전체 한 쪽 40건 · 게시 시각 내림차순 · 본문 · 링크 없음(F016 단계 B · `SRV-REQ-051` FR-1, 2026-11-06 실측) */
  newsTitle: "FHKST01011800",
  /** 종목별 프로그램매매추이(체결) — 장중 누적 · 금액 원 단위(F016 단계 B · FR-5, 2026-11-06 실측) */
  programTrade: "FHPPG04650101",
  /** 국내주식업종기간별시세(일) — 시장 지수 · 업종 일별 종가, 한 번에 50거래일 · 최신이 앞 · 등락률 칸 없음(F016 단계 C β 재료, 2026-11-09 실측) */
  indexDailyChart: "FHKUP03500100",
} as const;

/**
 * 조회 TR 인가. 허용 접두는 시세(`FH`) · 공통 조회(`CTCA`) · 실시간 시세(`H0`, 체결통보 `H0STCNI` 제외)
 * 이고, `U` 로 끝나는 TR 은 접두와 무관하게 거부한다(F011 §KIS 사실 — 주문 TR 규약)
 */
export const assertQueryTr = (trId: string): void => {
  const allowedPrefix = /^(FH|CTCA|H0)/.test(trId) && !trId.startsWith("H0STCNI");
  if (!allowedPrefix || trId.endsWith("U")) {
    throw new Error(`KIS TR 허용 목록 밖: ${trId}`);
  }
};

for (const trId of Object.values(KIS_QUERY_TR)) assertQueryTr(trId);

/** 비밀값 마스킹(FR-5) — 오류 메시지에 섞여 들어온 경우까지 */
export const maskKisSecrets = (text: string, secrets: Array<string | undefined>): string => {
  let masked = text.replace(/(Bearer\s+)[A-Za-z0-9._-]+/g, "$1***");
  for (const secret of secrets) {
    if (secret && secret.length >= 6) masked = masked.split(secret).join("***");
  }
  return masked;
};

/** KIS 오류 — 원본 axios 오류 대신 이것만 밖으로 나간다 */
export class KisApiError extends Error {
  constructor(
    readonly status: number | undefined,
    readonly msgCode: string | undefined,
    message: string
  ) {
    super(message);
    this.name = "KisApiError";
  }
}

/** 초당 거래건수 초과 — HTTP 상태와 무관하게 이 코드로 온다. 부가 작업이 같은 코드로 물러난다(FR-91) */
const RATE_LIMITED = KR_RATE_LIMITED_CODE;
/** 토큰 재발급 제한(1분 1회) — 캐시된 토큰을 그대로 쓴다(FR-2) */
const TOKEN_ISSUE_LIMITED = "EGW00133";
/** 만료 · 무효 토큰 — 한 번 다시 발급한다 */
const TOKEN_INVALID = new Set(["EGW00121", "EGW00123"]);

const isRetryableKisError = (error: unknown): boolean => {
  if (!(error instanceof KisApiError)) return false;
  if (error.msgCode === RATE_LIMITED) return true;
  // KIS 는 업무 오류도 HTTP 500 으로 준다(2026-10-07 실측 EGW02004). 메시지 코드가 있으면 다시 걸어도 같은 답이다
  if (error.msgCode) return false;
  if (error.status === undefined) return true;
  return error.status === 429 || error.status >= 500;
};

/**
 * 한도를 나눠 쓰는 순서(F011 FR-91): 실시간 유지 > 보유 · 관심 · 시총 폴링 > 일봉 · 분봉 > 부가(지수 · 투자자).
 * 호가는 부가 정보지만 **화면이 기다리는** 요청 시점 조회라 폴링보다 앞(`viewer`)에 선다. 처음엔 폴링 줄이었다 — "앞에 많아야 6건"이라 봤지만
 * 2026-11-10 실측 한 건 1.5~2.6초 · 동시 4건 7~10초(57종목 폴링이 늘 줄을 채운다, `SRV-REQ-053` FR-3).
 * 페이서가 출발 자리가 날 때마다 작은 값부터 보낸다. 폴링 안의 보유 → 관심 → 시총 순서는 유니버스 순서가 정한다
 * (같은 우선순위는 요청 순서). 실시간(WS) 자체는 REST 를 쓰지 않는다 — 승인키 · 토큰 발급이 그 자리다
 */
/**
 * `backfill` — 지난 이력 채우기(전 종목 일봉 5년 · 과거 제목 · 새 종목 5분봉 1년). `bulk` — 그중 가장 큰 것(유니버스 5분봉 1년 ·
 * 회차 2만 호출)이라 다른 백필보다도 뒤: 국내 장기 3종(과거 검산)이 전 종목 일봉을 기다린다(2026-11-17 `SRV-REQ-057` FR-9).
 * **오늘 값이 아니면 3(일봉 · 분봉)에 두지 않는다** — 5분봉 1년 백필이 3 에 서서 몇 시간 동안 전 종목 일봉 · 시황 제목을 굶겼다.
 * 예외 하나: 장중 슬롯 밖 5분봉(10분마다 12건)은 오늘 값이지만 `backfill` 줄이다 — 분봉 줄에선 한 묶음이 지수 · VI 앞을 막았다
 * (`SRV-REQ-265`). 장중엔 큰 백필이 쉬어 이 줄이 비어 있다.
 * 순서는 절대가 아니다 — 페이서가 한 단계당 30초씩 나이를 들여(`pacer.ts` 굶는 요청 0) 낮은 쪽도 묶인 시간 안에 나간다
 */
export const KIS_PRIORITY = { realtime: 0, viewer: 1, poll: 2, candles: 3, supplement: 4, backfill: 5, bulk: 6 } as const;
type KisPriority = (typeof KIS_PRIORITY)[keyof typeof KIS_PRIORITY];

/**
 * 기본 상한 3건/s. 실시간 · 백필 · 폴링이 이 한 줄을 나눠 쓴다. 한도는 앱 키 단위라 이 페이서가 프로세스에 하나여야
 * 한다(`composition.ts` 가 한 벌만 만든다). 2026-10-07 실측 처리량 상한이 약 2건/s 라 문서상 20건/s 의 30%(6)에서
 * 내렸다 — 값은 설정(`KIS_REQUESTS_PER_SECOND`)이 정하고 이것은 테스트용 기본이다.
 * 2026-10-27 장중 10분 창 현재가 초과율 3건/s 23% · 2건/s 19% · 1.5건/s 21% — 속도를 내려도 줄지 않아 3 그대로(슬라이스 6b)
 */
const DEFAULT_REQUESTS_PER_SECOND = 3;

/**
 * 초당 건수 초과를 받으면 이 프로세스의 KIS 호출 전체를 잠깐 세운다 — 1초에서 시작해 연속이면 두 배, 상한 8초.
 *
 * 한도는 **앱 키 단위**인데 페이서는 프로세스마다 하나다. 개발 서버(`npm run dev`)와 스크립트가 같은 키로
 * 동시에 돌면 각자 6건/s 를 지켜도 합이 넘는다 — 2026-10-07 실측에서 그 상태로 재시도가 회차당 40~120건
 * 쌓이고 종목이 실패했다. 페이서가 다른 프로세스를 볼 수 없으니, 초과 신호를 받은 쪽이 물러선다.
 */
const COOLDOWN_BASE_MS = 1_000;
const COOLDOWN_MAX_MS = 8_000;

/**
 * 초과 뒤 감속 창(`KIS_ADAPTIVE_PACING=window`, `SRV-REQ-071`) — 새 초과 신호에 간격을 2배로, 출발마다 기본 간격의 1/10 씩 되돌린다
 * (약 10건 · 15초 뒤 설정값). 초과는 몰려 온다 — 첫 재시도(1.5 ~ 2.5초 뒤)가 또 초과할 확률 7.8% 로 기저(1.65%)의 약 4배(11-16 ~ 11-20).
 * 몰린 구간만 느리게 지나가 뒤따르는 초과를 덜어 낸다. **기본은 꺼짐** — 재생 시뮬레이션에서 모형 셋 중 둘(`second` · `busy`)은
 * 포화 받는 양 −3 ~ −5% 에 초과 0.9 ~ 1.05%, `inflight` 모형에선 2.2%(못 미침)라 켤지는 실측으로 정한다(spec 결정 표)
 */
export const KIS_ADAPTIVE_WINDOW = { slowdown: 2, recoverStarts: 10 } as const;

/** 만료 10분 전이면 새로 받는다(FR-2) */
const TOKEN_REFRESH_MARGIN_MS = 10 * 60_000;

const num = (value: unknown): number | null => {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/** 가격 칸 — KIS 는 값 없음을 0 으로 준다 */
const positiveOrNull = (n: number | null): number | null => (n !== null && n > 0 ? n : null);

/** `YYYYMMDD` → `YYYY-MM-DD` */
const isoDate = (yyyymmdd: string) =>
  `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
const compactDate = (iso: string) => iso.replaceAll("-", "");

/** `YYYYMMDD` + `hhmmss`(KST 벽시계) → 실제 시각. 형식이 틀리면 `null` */
const kstWallClock = (yyyymmdd: unknown, hhmmss: unknown): Date | null =>
  typeof yyyymmdd === "string" && /^\d{8}$/.test(yyyymmdd) && typeof hhmmss === "string" && /^\d{6}$/.test(hhmmss)
    ? new Date(`${isoDate(yyyymmdd)}T${hhmmss.slice(0, 2)}:${hhmmss.slice(2, 4)}:${hhmmss.slice(4, 6)}+09:00`)
    : null;

/** 거래일 00:00 KST(= 전날 15:00 UTC) — `PriceHistory(1d)` 국내 주식 봉 시각(FR-20) */
const kstMidnight = (yyyymmdd: string) => new Date(Date.parse(`${isoDate(yyyymmdd)}T00:00:00+09:00`));

export interface KisClientOptions {
  appKey: string;
  appSecret: string;
  baseUrl: string;
  requestsPerSecond?: number;
  /** 동시에 응답을 기다리는 호출 상한(`KIS_MAX_IN_FLIGHT`) — 없으면 무제한 */
  maxInFlight?: number;
  /** 초과 뒤 감속 창(`KIS_ADAPTIVE_PACING`) — 없으면 고정 간격 */
  adaptivePacing?: "off" | "window";
  now?: () => Date;
}

export class KisClient
  implements KrStockQuotePort, KrSupplementPort, KrProviderHealthPort, KrMarketStatusPort, KrMoveSourcePort
{
  private readonly http;
  private readonly pacer: RatePacer;
  private readonly adaptive: boolean;
  private readonly now: () => Date;
  /** 같은 프로세스에서 발급이 겹치지 않게 — 동시에 만료를 본 호출이 둘이어도 발급은 한 번 */
  private issuing: Promise<string> | null = null;
  private cached: { token: string; expiresAt: Date } | null = null;
  private cooldownUntil = 0;
  private cooldownMs = COOLDOWN_BASE_MS;
  // 관측(FR-92 · 94) — 호출 결과에서만 센다
  private health: KrProviderSnapshot = { status: "ok", since: null, lastSuccessAt: null, consecutiveFailures: 0 };
  private metrics: Record<string, { calls: number; failures: number; rateLimited: number }> = {};
  private tokenIssues: { date: string; count: number } = { date: "", count: 0 };

  snapshot(): KrProviderSnapshot {
    return { ...this.health };
  }

  drainMetrics() {
    const byTr = this.metrics;
    this.metrics = {};
    const today = kstDateOf(this.now());
    return {
      byTr,
      tokensIssuedToday: this.tokenIssues.date === today ? this.tokenIssues.count : 0,
      // 감속 창을 켰을 때만 — 꺼져 있으면 늘 설정값이라 줄만 길어진다
      pacingIntervalMs: this.adaptive ? this.pacer.intervalMs() : undefined,
    };
  }

  private record(trId: string, outcome: "ok" | "fail" | "rate") {
    const m = (this.metrics[trId] ??= { calls: 0, failures: 0, rateLimited: 0 });
    m.calls++;
    const at = this.now();
    if (outcome === "ok") {
      if (this.health.status !== "ok") this.health.since = at;
      this.health = { status: "ok", since: this.health.since, lastSuccessAt: at, consecutiveFailures: 0 };
      return;
    }
    if (outcome === "rate") m.rateLimited++;
    else m.failures++;
    // 초과는 장애가 아니다 — 감속이 처리한다. 진짜 실패만 연속으로 센다
    if (outcome === "fail") {
      const failures = this.health.consecutiveFailures + 1;
      const degraded = failures >= KR_PROVIDER_DEGRADED_AFTER;
      this.health = {
        status: degraded ? "degraded" : this.health.status,
        since: degraded && this.health.status !== "degraded" ? at : this.health.since,
        lastSuccessAt: this.health.lastSuccessAt,
        consecutiveFailures: failures,
      };
    }
  }

  constructor(private readonly options: KisClientOptions) {
    this.http = createHttpClient({ baseURL: options.baseUrl, timeoutMs: 10_000 });
    const perSecond = options.requestsPerSecond ?? DEFAULT_REQUESTS_PER_SECOND;
    const baseIntervalMs = 1_000 / perSecond;
    this.adaptive = options.adaptivePacing === "window";
    this.pacer = createRatePacer({
      perSecond,
      maxInFlight: options.maxInFlight,
      // 켜면 설정값은 상한이 된다 — 초과가 몰린 구간만 느리게, 조용하면 다시 설정값으로(`SRV-REQ-071`)
      adaptive: this.adaptive
        ? {
            maxIntervalMs: baseIntervalMs * KIS_ADAPTIVE_WINDOW.slowdown,
            increaseFactor: KIS_ADAPTIVE_WINDOW.slowdown,
            recoverMsPerStart: baseIntervalMs / KIS_ADAPTIVE_WINDOW.recoverStarts,
          }
        : undefined,
    });
    this.now = options.now ?? (() => new Date());
  }

  async quote(code: string): Promise<KrStockQuoteFact> {
    const body = await this.get("/uapi/domestic-stock/v1/quotations/inquire-price", KIS_QUERY_TR.inquirePrice, {
      FID_COND_MRKT_DIV_CODE: "J",
      FID_INPUT_ISCD: code,
    }, KIS_PRIORITY.poll);
    const o = body.output ?? {};
    const price = num(o.stck_prpr);
    if (price === null) throw new KisApiError(undefined, undefined, `KIS 현재가 없음 — ${code}`);

    // 시총은 억 단위다(2026-09-27 프로브 · 마스터 시총과 대조)
    const capEok = num(o.hts_avls);
    return {
      code,
      price,
      change: num(o.prdy_vrss) ?? 0,
      changeRate: num(o.prdy_ctrt) ?? 0,
      volume: BigInt(Math.trunc(num(o.acml_vol) ?? 0)),
      tradeValue: num(o.acml_tr_pbmn) ?? 0,
      marketCap: capEok === null ? null : capEok * 100_000_000,
      basePrice: num(o.stck_sdpr),
      upperLimit: num(o.stck_mxpr),
      lowerLimit: num(o.stck_llam),
      statusCode: o.iscd_stat_cls_code || null,
      warnCode: o.mrkt_warn_cls_code || null,
      // 거래정지 플래그 · 종목상태 58(거래정지) 둘 중 하나 — 필드 의미 근거 등급 [약]
      isHalted: o.temp_stop_yn === "Y" || o.iscd_stat_cls_code === "58",
      // 상태 칸 넓히기(F016 단계 A · FR-6) — 2026-11-06 실측 필드. 평소 값 `N`
      viCode: o.vi_cls_code || null,
      cautionFlag: o.invt_caful_yn === "Y",
      managedFlag: o.mang_issu_cls_code === "Y",
      liquidationFlag: o.sltr_yn === "Y",
      shortOverheatFlag: o.short_over_yn === "Y",
      per: num(o.per),
      pbr: num(o.pbr),
      eps: num(o.eps),
      bps: num(o.bps),
      week52High: num(o.w52_hgpr),
      week52Low: num(o.w52_lwpr),
      foreignRate: num(o.hts_frgn_ehrt),
      // 당일 시가 · 고가 · 저가 — 장 전 · 거래정지는 0 이 온다(값 없음)
      openPrice: positiveOrNull(num(o.stck_oprc)),
      highPrice: positiveOrNull(num(o.stck_hgpr)),
      lowPrice: positiveOrNull(num(o.stck_lwpr)),
    };
  }

  async dailyCandles(code: string, from: string, to: string, opts: { backfill?: boolean } = {}): Promise<Candle[]> {
    const body = await this.get(
      "/uapi/domestic-stock/v1/quotations/inquire-daily-itemchartprice",
      KIS_QUERY_TR.dailyItemChart,
      {
        FID_COND_MRKT_DIV_CODE: "J",
        FID_INPUT_ISCD: code,
        FID_INPUT_DATE_1: compactDate(from),
        FID_INPUT_DATE_2: compactDate(to),
        FID_PERIOD_DIV_CODE: "D",
        // 0 = 수정주가 — 지표 · 전망은 액면분할로 끊기지 않은 값을 쓴다(Open Question: 원주가 병행)
        FID_ORG_ADJ_PRC: "0",
      },
      opts.backfill ? KIS_PRIORITY.backfill : KIS_PRIORITY.candles
    );
    const rows: any[] = Array.isArray(body.output2) ? body.output2 : [];
    return rows
      .filter((row) => typeof row?.stck_bsop_date === "string" && row.stck_bsop_date.length === 8)
      .flatMap((row) => {
        const [open, high, low, close] = [row.stck_oprc, row.stck_hgpr, row.stck_lwpr, row.stck_clpr].map(num);
        // 거래 없는 날은 KIS 가 0 을 준다 — 0 원 봉을 저장하면 지표가 무너진다
        if (!open || !high || !low || !close) return [];
        return [{ open, high, low, close, volume: num(row.acml_vol), timestamp: kstMidnight(row.stck_bsop_date) }];
      });
  }

  /**
   * 당일 1분봉 — `hhmmss` 이전 30개(최신이 앞). 봉 시각은 그 분의 시작(KST → UTC).
   * 5분봉 대조와 장 마감 보정에 쓴다 — 실시간 집계가 놓친 버킷을 채우는 근거다
   */
  async intradayMinuteCandles(code: string, hhmmss: string): Promise<Candle[]> {
    const body = await this.get(
      "/uapi/domestic-stock/v1/quotations/inquire-time-itemchartprice",
      KIS_QUERY_TR.intradayMinutes,
      {
        FID_ETC_CLS_CODE: "",
        FID_COND_MRKT_DIV_CODE: "J",
        FID_INPUT_ISCD: code,
        FID_INPUT_HOUR_1: hhmmss,
        FID_PW_DATA_INCU_YN: "N",
      },
      KIS_PRIORITY.candles
    );
    const rows: any[] = Array.isArray(body.output2) ? body.output2 : [];
    return rows.flatMap((row) => {
      const date = row?.stck_bsop_date;
      const time = row?.stck_cntg_hour;
      const [open, high, low, close] = [row.stck_oprc, row.stck_hgpr, row.stck_lwpr, row.stck_prpr].map(num);
      if (typeof date !== "string" || typeof time !== "string" || !open || !high || !low || !close) return [];
      const at = new Date(`${isoDate(date)}T${time.slice(0, 2)}:${time.slice(2, 4)}:00+09:00`);
      return [{ open, high, low, close, volume: num(row.cntg_vol), timestamp: at }];
    });
  }

  /**
   * 그날(`date`, KST) `hhmmss` 이전 1분봉 최대 120개(최신이 앞). 봉 시각은 그 분의 시작(KST → UTC)
   */
  async dayMinuteCandles(
    code: string,
    date: string,
    hhmmss: string,
    opts: { history?: "backfill" | "bulk"; afterStatus?: boolean } = {}
  ): Promise<Candle[]> {
    const body = await this.get(
      "/uapi/domestic-stock/v1/quotations/inquire-time-dailychartprice",
      KIS_QUERY_TR.dailyMinutes,
      {
        FID_COND_MRKT_DIV_CODE: "J",
        FID_INPUT_ISCD: code,
        FID_INPUT_HOUR_1: hhmmss,
        FID_INPUT_DATE_1: compactDate(date),
        FID_PW_DATA_INCU_YN: "Y",
        FID_FAKE_TICK_INCU_YN: "",
      },
      opts.history ? KIS_PRIORITY[opts.history] : opts.afterStatus ? KIS_PRIORITY.backfill : KIS_PRIORITY.candles
    );
    const rows: any[] = Array.isArray(body.output2) ? body.output2 : [];
    return rows.flatMap((row) => {
      const d = row?.stck_bsop_date;
      const time = row?.stck_cntg_hour;
      const [open, high, low, close] = [row.stck_oprc, row.stck_hgpr, row.stck_lwpr, row.stck_prpr].map(num);
      if (typeof d !== "string" || typeof time !== "string" || d !== compactDate(date) || !open || !high || !low || !close) return [];
      return [{ open, high, low, close, volume: num(row.cntg_vol), timestamp: new Date(`${isoDate(d)}T${time.slice(0, 2)}:${time.slice(2, 4)}:00+09:00`) }];
    });
  }

  async marketDays(baseDate: string): Promise<KrMarketDay[]> {
    const body = await this.get("/uapi/domestic-stock/v1/quotations/chk-holiday", KIS_QUERY_TR.holiday, {
      BASS_DT: compactDate(baseDate),
      CTX_AREA_NK: "",
      CTX_AREA_FK: "",
    }, KIS_PRIORITY.poll);
    const rows: any[] = Array.isArray(body.output) ? body.output : body.output ? [body.output] : [];
    return rows
      .filter((row) => typeof row?.bass_dt === "string" && row.bass_dt.length === 8)
      .map((row) => ({
        date: isoDate(row.bass_dt),
        isOpen: row.opnd_yn === "Y",
        isTradingDay: row.tr_day_yn === "Y",
        isBusinessDay: row.bzdy_yn === "Y",
        isSettlementDay: row.sttl_day_yn === "Y",
      }));
  }

  /**
   * 업종 현재지수. 등락은 부호가 붙어 온다(2026-10-26 실측: 코스피 5469.47 · −80.83 · −1.46%).
   * 상승 · 보합 · 하락 종목 수도 같은 응답에 있다
   */
  async indexQuote(code: string): Promise<KrIndexQuoteFact> {
    const body = await this.get("/uapi/domestic-stock/v1/quotations/inquire-index-price", KIS_QUERY_TR.indexPrice, {
      FID_COND_MRKT_DIV_CODE: "U",
      FID_INPUT_ISCD: code,
    }, KIS_PRIORITY.supplement);
    const o = body.output ?? {};
    const value = num(o.bstp_nmix_prpr);
    if (value === null) throw new KisApiError(undefined, undefined, `KIS 지수 없음 — ${code}`);
    const count = (v: unknown) => {
      const n = num(v);
      return n === null ? null : Math.trunc(n);
    };
    return {
      code,
      value,
      change: num(o.bstp_nmix_prdy_vrss) ?? 0,
      changeRate: num(o.bstp_nmix_prdy_ctrt) ?? 0,
      advancers: count(o.ascn_issu_cnt),
      unchanged: count(o.stnr_issu_cnt),
      decliners: count(o.down_issu_cnt),
      // 고가 · 저가는 포인트, 거래대금은 **백만 원** 단위다(2026-11-02 실측: 코스피 장중 `11022338` ≈ 11조) — 원으로 바꾼다
      high: positiveOrNull(num(o.bstp_nmix_hgpr)),
      low: positiveOrNull(num(o.bstp_nmix_lwpr)),
      tradeValue: (() => {
        const v = num(o.acml_tr_pbmn);
        return v === null ? null : v * 1_000_000;
      })(),
    };
  }

  /**
   * 투자자별 순매수 — 최근 30거래일(최신이 앞). 금액 칸(`*_ntby_tr_pbmn`)은 **백만 원** 단위다
   * (2026-10-26 실측: 삼성전자 외국인 −1,002,291주 × 종가 213,500 ≈ −2,139억 = `-213891`)
   */
  async investorFlows(code: string): Promise<KrInvestorFlowFact[]> {
    const body = await this.get("/uapi/domestic-stock/v1/quotations/inquire-investor", KIS_QUERY_TR.investor, {
      FID_COND_MRKT_DIV_CODE: "J",
      FID_INPUT_ISCD: code,
    }, KIS_PRIORITY.supplement);
    const rows: any[] = Array.isArray(body.output) ? body.output : [];
    return rows.flatMap((row) => {
      const date = row?.stck_bsop_date;
      if (typeof date !== "string" || date.length !== 8) return [];
      const net = (qty: unknown, millions: unknown): KrInvestorNet | null => {
        const q = num(qty);
        const v = num(millions);
        return q === null || v === null ? null : { quantity: BigInt(Math.trunc(q)), value: v * 1_000_000 };
      };
      const individual = net(row.prsn_ntby_qty, row.prsn_ntby_tr_pbmn);
      const foreign = net(row.frgn_ntby_qty, row.frgn_ntby_tr_pbmn);
      const institution = net(row.orgn_ntby_qty, row.orgn_ntby_tr_pbmn);
      // 장중 · 휴장 행은 빈 칸으로 온다 — 0 으로 채우면 "순매수 0" 이라는 거짓 사실이 된다
      if (!individual || !foreign || !institution) return [];
      return [{ date: isoDate(date), individual, foreign, institution }];
    });
  }

  /**
   * 호가 10단계. `askp1` 이 가장 싼 매도 · `bidp1` 이 가장 비싼 매수다. 가격 0 은 그 단계가 비었다는 뜻이라 뺀다.
   * 접수 시각 `aspr_acpt_hour` 는 오늘 KST hhmmss(2026-10-27 실측 10:11:45 삼성전자 223,500 / 223,000 · 총잔량 703,049 / 457,349)
   */
  async orderbook(code: string): Promise<KrOrderbookFact> {
    const body = await this.get(
      "/uapi/domestic-stock/v1/quotations/inquire-asking-price-exp-ccn",
      KIS_QUERY_TR.askingPrice,
      { FID_COND_MRKT_DIV_CODE: "J", FID_INPUT_ISCD: code },
      KIS_PRIORITY.viewer
    );
    const o = body.output1 ?? {};
    const side = (price: string, qty: string): KrOrderbookLevel[] =>
      Array.from({ length: KR_ORDERBOOK_DEPTH }, (_, i) => i + 1).flatMap((n) => {
        const p = num(o[`${price}${n}`]);
        return p && p > 0 ? [{ price: p, quantity: BigInt(Math.trunc(num(o[`${qty}${n}`]) ?? 0)) }] : [];
      });
    const hour = typeof o.aspr_acpt_hour === "string" && /^\d{6}$/.test(o.aspr_acpt_hour) ? o.aspr_acpt_hour : null;
    // 날짜는 응답에 없다 — 자정 넘어 본 장 마감 호가(15:30)는 오늘 날짜면 미래가 되니 하루 앞으로 돌린다
    const now = this.now();
    let at = hour ? new Date(`${kstDateOf(now)}T${hour.slice(0, 2)}:${hour.slice(2, 4)}:${hour.slice(4, 6)}+09:00`) : null;
    if (at && at.getTime() > now.getTime() + 60_000) at = new Date(at.getTime() - 86_400_000);
    return {
      code,
      asks: side("askp", "askp_rsqn"),
      bids: side("bidp", "bidp_rsqn"),
      totalAskQuantity: BigInt(Math.trunc(num(o.total_askp_rsqn) ?? 0)),
      totalBidQuantity: BigInt(Math.trunc(num(o.total_bidp_rsqn) ?? 0)),
      at,
    };
  }

  /**
   * 시간외 단일가. 가격이 0 이면 그날 체결이 없다 → `null`. 등락은 부호 칸(`*_sign` 1 · 2 상승, 4 · 5 하락)으로 방향을
   * 정한다 — 값 칸에 부호가 붙어 오는지 아직 실측 전이라(장중엔 전부 0) 둘 다 받아도 같은 답이 나오게 절댓값에 부호를 씌운다
   */
  async afterHoursQuote(code: string): Promise<KrAfterHoursFact | null> {
    const body = await this.get(
      "/uapi/domestic-stock/v1/quotations/inquire-overtime-price",
      KIS_QUERY_TR.overtimePrice,
      { FID_COND_MRKT_DIV_CODE: "J", FID_INPUT_ISCD: code },
      KIS_PRIORITY.supplement
    );
    const o = body.output ?? {};
    const price = num(o.ovtm_untp_prpr);
    if (!price || price <= 0) return null;
    const sign = o.ovtm_untp_prdy_vrss_sign === "4" || o.ovtm_untp_prdy_vrss_sign === "5" ? -1 : 1;
    const flat = o.ovtm_untp_prdy_vrss_sign === "3";
    return {
      code,
      price,
      change: flat ? 0 : sign * Math.abs(num(o.ovtm_untp_prdy_vrss) ?? 0),
      changeRate: flat ? 0 : sign * Math.abs(num(o.ovtm_untp_prdy_ctrt) ?? 0),
      volume: BigInt(Math.trunc(num(o.ovtm_untp_vol) ?? 0)),
    };
  }

  /**
   * VI 현황 한 쪽(F016 단계 A · FR-2) — 시장 전체 · 발동 시각 내림차순 **최근 30건**. 해제 전 사건은 `vi_cncl_hour = 000000`.
   * 시각은 그날(`bsop_date`) KST 벽시계 → UTC. 연속 조회 규약(응답 `tr_cont` F · M → 요청 `N`)을 따르지만 2026-11-06 10:51 실측에선
   * 이 TR 이 `tr_cont` 를 비워 줬다 — 늘 최근 30건 한 쪽이다(그때 약 9분치)
   */
  async viEventsPage(date: string, continued: boolean): Promise<{ events: KrViEventFact[]; hasMore: boolean }> {
    const { body, trCont } = await this.request(
      "/uapi/domestic-stock/v1/quotations/inquire-vi-status",
      KIS_QUERY_TR.viStatus,
      {
        FID_DIV_CLS_CODE: "0",
        FID_COND_SCR_DIV_CODE: "20139",
        FID_MRKT_CLS_CODE: "0",
        FID_INPUT_ISCD: "",
        FID_RANK_SORT_CLS_CODE: "0",
        FID_INPUT_DATE_1: compactDate(date),
        FID_TRGT_CLS_CODE: "",
        FID_TRGT_EXLS_CLS_CODE: "",
      },
      KIS_PRIORITY.supplement,
      continued ? "N" : ""
    );
    const rows: any[] = Array.isArray(body.output) ? body.output : [];
    const at = (day: unknown, hhmmss: unknown): Date | null =>
      typeof day === "string" && /^\d{8}$/.test(day) && typeof hhmmss === "string" && /^\d{6}$/.test(hhmmss) && hhmmss !== "000000"
        ? new Date(`${isoDate(day)}T${hhmmss.slice(0, 2)}:${hhmmss.slice(2, 4)}:${hhmmss.slice(4, 6)}+09:00`)
        : null;
    const events = rows.flatMap((row): KrViEventFact[] => {
      const code = typeof row?.mksc_shrn_iscd === "string" ? row.mksc_shrn_iscd.trim() : "";
      const triggeredAt = at(row?.bsop_date, row?.cntg_vi_hour);
      if (!code || !triggeredAt) return [];
      const gap = (v: unknown) => {
        const n = num(v);
        return n === null || n === 0 ? null : n;
      };
      const count = num(row.vi_count);
      return [
        {
          code,
          triggeredAt,
          releasedAt: at(row.bsop_date, row.vi_cncl_hour),
          kind: krViKindOf(row.vi_kind_code),
          triggerPrice: positiveOrNull(num(row.vi_prc)),
          staticGapRate: gap(row.vi_dprt),
          dynamicGapRate: gap(row.vi_dmc_dprt),
          count: count === null ? null : Math.trunc(count),
        },
      ];
    });
    return { events, hasMore: trCont === "F" || trCont === "M" };
  }

  /**
   * 시황/공시 제목 한 쪽(F016 단계 B · FR-1) — 종목 칸을 비우면 **시장 전체**(2026-11-06 11:42 실측 40건 ≈ 4분치). `before` 를 주면 그 시각
   * 이하부터(쪽 넘김 — 같은 날 09:00 을 주면 09:00:00 ~ 08:58:26 40건). 시각은 그날 KST 벽시계 → UTC. 관련 종목은 `iscd1`~`iscd10`
   */
  async newsTitlesPage(before: { date: string; hhmmss: string } | null, opts: { backfill?: boolean } = {}): Promise<KrNewsTitleFact[]> {
    const body = await this.get(
      "/uapi/domestic-stock/v1/quotations/news-title",
      KIS_QUERY_TR.newsTitle,
      {
        FID_NEWS_OFER_ENTP_CODE: "",
        FID_COND_MRKT_CLS_CODE: "",
        FID_INPUT_ISCD: "",
        FID_TITL_CNTT: "",
        FID_INPUT_DATE_1: before ? compactDate(before.date) : "",
        FID_INPUT_HOUR_1: before ? before.hhmmss : "",
        FID_RANK_SORT_CLS_CODE: "",
        FID_INPUT_SRNO: "",
      },
      opts.backfill ? KIS_PRIORITY.backfill : KIS_PRIORITY.supplement
    );
    const rows: any[] = Array.isArray(body.output) ? body.output : [];
    return rows.flatMap((row): KrNewsTitleFact[] => {
      const serial = typeof row?.cntt_usiq_srno === "string" ? row.cntt_usiq_srno.trim() : "";
      const title = typeof row?.hts_pbnt_titl_cntt === "string" ? cleanKrNewsTitle(row.hts_pbnt_titl_cntt) : "";
      const publishedAt = kstWallClock(row?.data_dt, row?.data_tm);
      if (!serial || !title || !publishedAt) return [];
      const codes = [...new Set(
        Array.from({ length: 10 }, (_, i) => row[`iscd${i + 1}`]).flatMap((c) =>
          typeof c === "string" && /^[0-9A-Z]{6}$/.test(c.trim()) ? [c.trim()] : []
        )
      )];
      const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
      return [
        {
          serial,
          providerCode: text(row.news_ofer_entp_code) ?? "",
          providerName: text(row.dorg) ?? "",
          publishedAt,
          title,
          categoryCode: text(row.news_lrdv_code),
          codes,
        },
      ];
    });
  }

  /**
   * 종목 프로그램 매매 누적 최신 행(FR-5) — 응답은 체결 시각 내림차순 30행, 맨 앞이 지금까지 누적. 금액 칸은 **원**이다
   * (2026-11-06 11:43 실측 삼성전자 순매수 `60550831650` ≈ 605억 · 매수 1.06조 · 매도 0.99조). 그날 체결이 없으면 `null`
   */
  async programFlow(code: string): Promise<KrProgramFlowFact | null> {
    const body = await this.get(
      "/uapi/domestic-stock/v1/quotations/program-trade-by-stock",
      KIS_QUERY_TR.programTrade,
      { FID_COND_MRKT_DIV_CODE: "J", FID_INPUT_ISCD: code },
      KIS_PRIORITY.supplement
    );
    const rows: any[] = Array.isArray(body.output) ? body.output : [];
    const row = rows[0];
    const hour = typeof row?.bsop_hour === "string" && /^\d{6}$/.test(row.bsop_hour) ? row.bsop_hour : null;
    const qty = num(row?.whol_smtn_ntby_qty);
    const net = num(row?.whol_smtn_ntby_tr_pbmn);
    const buy = num(row?.whol_smtn_shnu_tr_pbmn);
    const sell = num(row?.whol_smtn_seln_tr_pbmn);
    if (!hour || qty === null || net === null || buy === null || sell === null) return null;
    // 날짜는 응답에 없다 — 자정 넘어 본 장 마감 행은 오늘 날짜면 미래가 되니 하루 앞으로(호가와 같은 규칙)
    const now = this.now();
    let at = kstWallClock(compactDate(kstDateOf(now)), hour)!;
    if (at.getTime() > now.getTime() + 60_000) at = new Date(at.getTime() - 86_400_000);
    return { code, at, netQuantity: BigInt(Math.trunc(qty)), netValue: net, buyValue: buy, sellValue: sell };
  }

  /**
   * 지수 · 업종 일별 종가(F016 단계 C) — `to` 부터 거슬러 최대 50거래일. 시장 지수(`0001` · `1001`)와 업종(`0027` …)이 같은 TR 이다
   * (2026-11-09 08:40 모의 키 실측: `0001` 2026-08-25~11-06 50행 · `1001` 2025년 구간도 받힘). 휴장일은 행이 없다
   */
  async indexDailyCloses(code: string, from: string, to: string): Promise<{ name: string | null; closes: KrIndexDailyClose[] }> {
    const body = await this.get(
      "/uapi/domestic-stock/v1/quotations/inquire-daily-indexchartprice",
      KIS_QUERY_TR.indexDailyChart,
      {
        FID_COND_MRKT_DIV_CODE: "U",
        FID_INPUT_ISCD: code,
        FID_INPUT_DATE_1: compactDate(from),
        FID_INPUT_DATE_2: compactDate(to),
        FID_PERIOD_DIV_CODE: "D",
      },
      KIS_PRIORITY.supplement
    );
    const rows: any[] = Array.isArray(body.output2) ? body.output2 : [];
    const rawName = body.output1?.hts_kor_isnm;
    return {
      // 지수 이름(`코스피` · `전기전자` …) — 화면 라벨. 원천 값 그대로(앞뒤 공백만)
      name: typeof rawName === "string" && rawName.trim() ? rawName.trim() : null,
      closes: rows.flatMap((row): KrIndexDailyClose[] => {
        const d = typeof row?.stck_bsop_date === "string" ? row.stck_bsop_date : "";
        const close = num(row?.bstp_nmix_prpr);
        if (!/^\d{8}$/.test(d) || close === null || close <= 0) return [];
        return [{ tradeDate: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`, close }];
      }),
    };
  }

  // ==================== 요청 ====================

  private async get(path: string, trId: string, params: Record<string, string>, priority: KisPriority): Promise<any> {
    return (await this.request(path, trId, params, priority, "")).body;
  }

  /** `get` + 연속 조회 머리(`tr_cont`) — 요청엔 이어 받기 표시, 응답엔 더 있는지 */
  private async request(
    path: string,
    trId: string,
    params: Record<string, string>,
    priority: KisPriority,
    trCont: "" | "N"
  ): Promise<{ body: any; trCont: string }> {
    assertQueryTr(trId);
    let reissued = false;

    const once = async () => {
      const token = await this.accessToken();
      try {
        return await this.send(path, trId, params, token, priority, trCont);
      } catch (error) {
        // 토큰이 서버에서 먼저 죽었다 — 한 번만 새로 받는다(FR-92)
        if (!reissued && error instanceof KisApiError && TOKEN_INVALID.has(error.msgCode ?? "")) {
          reissued = true;
          this.cached = null;
          await prisma.externalApiToken.deleteMany({ where: { provider: "kis", tokenType: "access" } });
          return this.send(path, trId, params, await this.accessToken(), priority, trCont);
        }
        throw error;
      }
    };

    return withRetry(once, {
      isRetryable: isRetryableKisError,
      onRetry: (error, attempt, waitMs) =>
        logger.warn(`KIS 재시도 ${attempt}회 — ${trId} (${waitMs}ms 후): ${(error as Error).message}`),
    });
  }

  /** 페이서 안쪽 — 재시도도 KIS 에는 한 건이다 */
  private send(
    path: string,
    trId: string,
    params: Record<string, string>,
    token: string,
    priority: KisPriority,
    trCont: "" | "N"
  ): Promise<{ body: any; trCont: string }> {
    // 쉬기는 페이서가 한다(`pauseUntil`) — 출발한 호출 안에서 기다리면 쉬기가 끝날 때 줄이 한꺼번에 나간다
    return this.pacer.run(async (startedAt) => {
      try {
        const response = await this.http.get(path, {
          params,
          headers: {
            "content-type": "application/json; charset=utf-8",
            authorization: `Bearer ${token}`,
            appkey: this.options.appKey,
            appsecret: this.options.appSecret,
            tr_id: trId,
            custtype: "P",
            tr_cont: trCont,
          },
        });
        const body = response.data ?? {};
        if (body.rt_cd !== undefined && body.rt_cd !== "0") {
          throw new KisApiError(response.status, body.msg_cd, this.describe(trId, response.status, body));
        }
        this.cooldownMs = COOLDOWN_BASE_MS;
        this.record(trId, "ok");
        const next = response.headers?.["tr_cont"];
        return { body, trCont: typeof next === "string" ? next : "" };
      } catch (error) {
        const sanitized = this.sanitize(trId, error);
        this.record(trId, sanitized.msgCode === RATE_LIMITED ? "rate" : "fail");
        // 새 신호일 때만 쉬고 · 쉬기를 늘린다 — 감속 전에 이미 떠 있던 호출(동시 2 ~ 3건)의 초과로 쉬기를 1 → 2 → 4초로
        // 키우면 그동안 한도가 빈다. 같은 판정이 페이서 간격을 넓힌다(`SRV-REQ-071`)
        if (sanitized.msgCode === RATE_LIMITED && this.pacer.slowDown(startedAt)) {
          this.cooldownUntil = Date.now() + this.cooldownMs;
          this.pacer.pauseUntil(this.cooldownUntil);
          this.cooldownMs = Math.min(this.cooldownMs * 2, COOLDOWN_MAX_MS);
        }
        throw sanitized;
      }
    }, priority);
  }

  private describe(trId: string, status: number | undefined, body: any) {
    return this.mask(`KIS ${trId} 실패 — HTTP ${status ?? "-"} ${body?.msg_cd ?? ""} ${body?.msg1 ?? ""}`.trim());
  }

  /** axios 오류 → `KisApiError`. 원본(헤더 포함)은 여기서 버린다 */
  private sanitize(trId: string, error: unknown): KisApiError {
    if (error instanceof KisApiError) return error;
    const response = (error as { response?: { status?: number; data?: any } })?.response;
    if (response) return new KisApiError(response.status, response.data?.msg_cd, this.describe(trId, response.status, response.data));
    const code = (error as { code?: string })?.code ?? "NETWORK";
    return new KisApiError(undefined, undefined, this.mask(`KIS ${trId} 응답 없음 — ${code}`));
  }

  private mask(text: string) {
    return maskKisSecrets(text, [this.options.appKey, this.options.appSecret, this.cached?.token]);
  }

  // ==================== WS 승인키 (FR-25) ====================

  /**
   * 실시간 접속 승인키. 토큰과 같은 표(`tokenType = approval`)에 캐시한다 — 유효 기간이 문서에 없어(근거 [약])
   * 12시간 뒤 새로 받는다. `force` 는 재접속이 거부됐을 때
   */
  async approvalKey(force = false): Promise<string> {
    const where = { provider_tokenType: { provider: "kis", tokenType: "approval" } };
    if (!force) {
      const stored = await prisma.externalApiToken.findUnique({ where });
      if (stored && stored.expiresAt.getTime() > this.now().getTime()) return stored.token;
    }
    try {
      const response = await this.pacer.run(() =>
        this.http.post("/oauth2/Approval", {
          grant_type: "client_credentials",
          appkey: this.options.appKey,
          secretkey: this.options.appSecret,
        }),
        KIS_PRIORITY.realtime
      );
      const key = response.data?.approval_key;
      if (typeof key !== "string") {
        throw new KisApiError(response.status, response.data?.msg_cd, this.describe("Approval", response.status, response.data));
      }
      const issuedAt = this.now();
      const expiresAt = new Date(issuedAt.getTime() + 12 * 3_600_000);
      await prisma.externalApiToken.upsert({
        where,
        update: { token: key, issuedAt, expiresAt },
        create: { provider: "kis", tokenType: "approval", token: key, issuedAt, expiresAt },
      });
      logger.info("🔑 KIS 실시간 승인키 발급");
      return key;
    } catch (error) {
      throw this.sanitize("Approval", error);
    }
  }

  // ==================== 토큰 (FR-2) ====================

  /**
   * 접근 토큰. 메모리 → DB → 발급 순. **재시작이 발급을 늘리지 않는다** — DB 캐시가 프로세스보다 오래 산다.
   * 발급은 1분 1회 제한(공식 README)이고 1일 1회가 권장이다
   */
  async accessToken(): Promise<string> {
    const fresh = (t: { expiresAt: Date } | null) =>
      !!t && t.expiresAt.getTime() - TOKEN_REFRESH_MARGIN_MS > this.now().getTime();

    if (fresh(this.cached)) return this.cached!.token;

    const stored = await prisma.externalApiToken.findUnique({
      where: { provider_tokenType: { provider: "kis", tokenType: "access" } },
    });
    if (stored && fresh(stored)) {
      this.cached = { token: stored.token, expiresAt: stored.expiresAt };
      return stored.token;
    }

    this.issuing ??= this.issue(stored).finally(() => {
      this.issuing = null;
    });
    return this.issuing;
  }

  private async issue(stored: { token: string; expiresAt: Date } | null): Promise<string> {
    try {
      const response = await this.pacer.run(() =>
        this.http.post("/oauth2/tokenP", {
          grant_type: "client_credentials",
          appkey: this.options.appKey,
          appsecret: this.options.appSecret,
        }),
        KIS_PRIORITY.realtime
      );
      const body = response.data ?? {};
      if (typeof body.access_token !== "string") {
        throw new KisApiError(response.status, body.error_code ?? body.msg_cd, this.describe("tokenP", response.status, body));
      }

      const issuedAt = this.now();
      // 만료 일시는 KST 문자열("2026-10-08 13:50:00") — 없으면 expires_in(초)
      const expiresAt =
        typeof body.access_token_token_expired === "string"
          ? new Date(`${body.access_token_token_expired.replace(" ", "T")}+09:00`)
          : new Date(issuedAt.getTime() + (Number(body.expires_in) || 86_400) * 1000);

      await prisma.externalApiToken.upsert({
        where: { provider_tokenType: { provider: "kis", tokenType: "access" } },
        update: { token: body.access_token, issuedAt, expiresAt },
        create: { provider: "kis", tokenType: "access", token: body.access_token, issuedAt, expiresAt },
      });
      this.cached = { token: body.access_token, expiresAt };
      const today = kstDateOf(issuedAt);
      this.tokenIssues = { date: today, count: (this.tokenIssues.date === today ? this.tokenIssues.count : 0) + 1 };
      // 발급 횟수는 관측 지표다(FR-94) — 하루 3회를 넘으면 캐시가 깨진 것이다
      logger.info(`🔑 KIS 접근 토큰 발급 — 만료 ${expiresAt.toISOString()}`);
      return body.access_token;
    } catch (error) {
      const sanitized = this.sanitize("tokenP", error);
      // 재발급 제한인데 아직 살아 있는 토큰이 있으면 그것을 쓴다(FR-2)
      const limited =
        sanitized.msgCode === TOKEN_ISSUE_LIMITED ||
        (error as { response?: { data?: { error_code?: string } } })?.response?.data?.error_code === TOKEN_ISSUE_LIMITED;
      if (limited && stored && stored.expiresAt.getTime() > this.now().getTime()) {
        this.cached = { token: stored.token, expiresAt: stored.expiresAt };
        return stored.token;
      }
      throw sanitized;
    }
  }
}
