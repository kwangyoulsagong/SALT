import { DomainError, ErrorKind } from "../../shared/domain";
import type { KrIntradayPoint } from "./KrMarketSummary";
import type { Candle } from "./ports";
import type { KrMinuteDayMark } from "./policy/krMinuteRefetch";

/**
 * 국내 주식(F011 · `SRV-REQ-040`) — 한국투자증권(KIS) Open API 로 **시세만** 받는다.
 *
 * 주문 · 계좌 · 잔고 · 체결통보는 이 컨텍스트에 Port 자체가 없다(공통 수용 기준 2). 아래 Port 는
 * 전부 조회이고, 구현(`KisClient`)은 조회 TR 허용 목록 밖을 부를 수 없다.
 *
 * 시세는 `MarketAsset` 이 아니라 `kr_stock_quotes` 에 둔다 — `MarketAsset` 을 읽는 코인 경로
 * (상폐 처리 · 1분 시세 · 시장표 · 등락 집계)가 자산군을 거르지 않는다.
 */

export type KrMarket = "KOSPI" | "KOSDAQ";

/** 종목 마스터 한 줄(KIS `.mst`). 금액은 원, 주식 수는 주 */
export interface KrStockListing {
  code: string;
  standardCode: string;
  name: string;
  market: KrMarket;
  /** ST 주권 · EF ETF · EN ETN · RT 리츠 … — 유니버스 시총 상위는 ST 만 */
  groupCode: string;
  sectorCode: string | null;
  /** 지수업종 중분류 — 없으면(0000) `null`. 업종 몫은 이것 먼저(`krSectorIndexCodeOf`) */
  sectorMidCode: string | null;
  basePrice: number | null;
  sharesOutstanding: bigint | null;
  /** 전일 시가총액(원) */
  marketCap: number | null;
  isHalted: boolean;
  /** 정리매매 — 상장폐지 직전 단일가 매매(FC-REQ-020 FR-9 상태 억제) */
  isLiquidation: boolean;
  isAdministrative: boolean;
  warnCode: string;
  overheatCode: string;
  isPreferred: boolean;
  listedAt: Date | null;
}

/** 현재가 조회 한 건 — KIS 필드 이름은 `KisClient` 에서 끝난다 */
export interface KrStockQuoteFact {
  code: string;
  price: number;
  change: number;
  changeRate: number;
  volume: bigint;
  tradeValue: number;
  /** 원(KIS 는 억 단위로 준다 — 어댑터가 바꾼다) */
  marketCap: number | null;
  basePrice: number | null;
  upperLimit: number | null;
  lowerLimit: number | null;
  statusCode: string | null;
  warnCode: string | null;
  isHalted: boolean;
  /**
   * 현재가 응답의 상태 칸 넓히기(F016 단계 A · `SRV-REQ-051` FR-6, 2026-11-06 실측 필드). `viCode` 는 `vi_cls_code` 원문(평소 `N`),
   * 나머지는 Y/N 플래그 — `invt_caful_yn` 투자유의 · `mang_issu_cls_code` 관리종목 · `sltr_yn` 정리매매 · `short_over_yn` 단기과열
   */
  viCode: string | null;
  cautionFlag: boolean;
  managedFlag: boolean;
  liquidationFlag: boolean;
  shortOverheatFlag: boolean;
  per: number | null;
  pbr: number | null;
  eps: number | null;
  bps: number | null;
  week52High: number | null;
  week52Low: number | null;
  foreignRate: number | null;
  /** 당일 시가 · 고가 · 저가(원) — 코인 표의 최고가 · 최저가 열과 같은 자리(F011 슬라이스 3). 장 전 · 휴장일은 KIS 가 전일 값 또는 0 을 준다 → 0 은 `null` */
  openPrice: number | null;
  highPrice: number | null;
  lowPrice: number | null;
}

export type KrQuoteFeed = "poll_1m" | "realtime";

export interface StoredKrStockQuote extends KrStockQuoteFact {
  name: string;
  market: KrMarket;
  /** 로고 판정(`ResolveKrStockLogos`) — 아직이면 `null` */
  homepage: string | null;
  logoSource: KrLogoSource | null;
  feed: KrQuoteFeed;
  priceUpdatedAt: Date;
  /** 유니버스에서 빠져 현재가를 더 받지 않는 종목 — 값이 마지막 일봉에서 왔다(`quoteFromDailyBar`). 일봉에 없는 거래대금은 화면에 비운다 */
  dailyOnly?: true;
  /**
   * 마지막 체결 시각(FR-6) — 실시간 체결은 그 체결 시각, 1분 폴링은 누적 거래량이 늘어난 회차 시각(오차 1분 안).
   * 정지 · 단일가 중에 "마지막 체결 HH:MM:SS" 로 보인다. 아직 못 봤으면 `null`
   */
  lastTradeAt: Date | null;
  /** 마지막으로 받은 시간외 단일가(FR-27) — 보일지는 `krAfterHoursVisible` 이 정한다 */
  afterHours: KrAfterHoursQuote | null;
}

/** 시간외 단일가 한 회차(16:00~18:00, 10분 단일가 · F011 FR-27). 정규장 현재가 · 등락과 섞지 않는다 */
export interface KrAfterHoursQuote {
  price: number;
  /** 정규장 종가 대비(원, 부호 포함) */
  change: number;
  changeRate: number;
  volume: bigint;
  /** 받은 회차 시각 */
  at: Date;
}

/**
 * 시간외 값은 **마지막 정규장 마감 뒤에 받은 것만** 보인다. 다음 정규장이 열리면(`lastCloseAt` = null) 숨는다 —
 * 어제 시간외가 오늘 장중 현재가 옆에 남지 않게. 장전(08:30~09:00)엔 어제 시간외가 아직 마지막 값이라 보인다
 */
export const krAfterHoursVisible = (q: KrAfterHoursQuote | null, session: KrSessionView): KrAfterHoursQuote | null =>
  q && session.lastCloseAt && q.at.getTime() >= session.lastCloseAt.getTime() ? q : null;

/**
 * 시간외 단일가 받을 분인가 — 체결이 16:10 부터 18:00 까지 10분마다라 그 1분 뒤(16:11 … 18:01). 오늘이 개장일이었는지는
 * 마지막 정규장 마감이 오늘인지로 본다(휴장일 · 주말이면 마감이 앞 거래일이다)
 */
export const isKrAfterHoursPollMinute = (at: Date, session: KrSessionView): boolean => {
  if (session.session !== "after_hours_single" && session.session !== "closed") return false;
  if (!session.lastCloseAt || kstDateOf(session.lastCloseAt) !== kstDateOf(at)) return false;
  const kst = new Date(at.getTime() + KST_OFFSET_MS);
  const minute = kst.getUTCHours() * 60 + kst.getUTCMinutes();
  return minute >= MIN(16, 11) && minute <= MIN(18, 1) && minute % 10 === 1;
};

/** 개장일 달력 하루(KIS 휴장일 조회 원문 플래그) */
export interface KrMarketDay {
  /** KST 날짜 `YYYY-MM-DD` */
  date: string;
  isOpen: boolean;
  isTradingDay: boolean;
  isBusinessDay: boolean;
  isSettlementDay: boolean;
}

// ==================== Port ====================

/** KIS 조회. **트랜잭션 밖에서 부른다** — 페이서 대기와 네트워크가 수 초 걸린다 */
export interface KrStockQuotePort {
  quote(code: string): Promise<KrStockQuoteFact>;
  /**
   * 수정주가 일봉 `[from, to]`(KST 날짜), 한 번에 최대 100건. 봉 시각은 거래일 00:00 KST.
   * `backfill` — 큰 백필은 백필 우선순위로. 일봉 우선순위(시세 다음)에 두면 저녁 보조 수집(투자자 동향 · 시간외)보다 앞선다
   * (2026-11-16 투자자 동향 0행). 페이서가 나이를 들이므로(2026-11-18) 굶기지는 않지만 순서는 여전히 이 값이 정한다
   */
  dailyCandles(code: string, from: string, to: string, opts?: { backfill?: boolean }): Promise<Candle[]>;
  /**
   * 그날(KST) `hhmmss` 이전 1분봉 최대 120개(최신이 앞).
   * `history` — 지난 날 채우기면 백필 줄(`backfill` 새 종목 · `bulk` 유니버스 1년). 오늘 값만 분봉 줄 — 2026-11-17 지난 날 1년 백필이
   * 분봉 줄에서 전 종목 일봉 · 시황 제목을 굶겼다(`SRV-REQ-057` FR-9).
   * `afterStatus` — 오늘 값이지만 같은 분의 현재가 · 지수 · VI 뒤에 선다(장중 10분 5분봉, `SRV-REQ-265`)
   */
  dayMinuteCandles(code: string, date: string, hhmmss: string, opts?: { history?: "backfill" | "bulk"; afterStatus?: boolean }): Promise<Candle[]>;
  /** `baseDate`(KST) 부터 앞으로의 달력 한 페이지 */
  marketDays(baseDate: string): Promise<KrMarketDay[]>;
}

export interface KrStockMasterSource {
  /** KOSPI + KOSDAQ 전 종목. 둘 중 하나라도 실패하면 던진다 — 반쪽 마스터로 상폐 처리하지 않는다 */
  listings(): Promise<KrStockListing[]>;
}

/**
 * 누군가 보유한 국내 주식 코드(사용자 구분 없음) — 유니버스의 첫 순위(FR-11 · 12). 보유는 `portfolio` 의 사실이라
 * 우리 테이블이 아니다. 조립 지점이 `portfolio` 공개 API 로 채운다(F011 슬라이스 3b)
 */
export interface KrHeldCodesSource {
  heldCodes(): Promise<string[]>;
}

export interface KrStockStore {
  upsertListings(listings: KrStockListing[], syncedAt: Date): Promise<void>;
  /** 마스터에서 사라진 종목 — 지우지 않고 `delistedAt`(원장이 참조할 수 있다) */
  markDelistedExcept(codes: string[], at: Date): Promise<number>;
  /** 주권(ST) 시총 상위 n — 상폐 · 우선주 제외 */
  topByMarketCap(n: number): Promise<string[]>;
  /** 누군가의 관심 목록에 있는 국내 주식 코드(사용자 구분 없음) */
  watchedCodes(): Promise<string[]>;
  /** 한 회차의 현재가를 한 문장으로. 빈 배열이면 아무것도 안 한다 */
  upsertQuotes(facts: KrStockQuoteFact[], feed: KrQuoteFeed, at: Date): Promise<void>;
  quotes(query: { codes?: string[]; limit: number; offset: number }): Promise<StoredKrStockQuote[]>;
  quote(code: string): Promise<StoredKrStockQuote | null>;
  search(q: string, limit: number): Promise<Array<Pick<KrStockListing, "code" | "name" | "market">>>;
  upsertDailyCandles(code: string, candles: Candle[]): Promise<void>;
  /** 전 종목 일봉 대상(FR-40) — 주권(ST) · 우선주 제외 · 상폐 제외. 상장일은 백필 하한 */
  commonStockListings(): Promise<Array<{ code: string; listedAt: Date | null }>>;
  /** 종목별 첫 · 마지막 일봉 시각(봉이 없는 종목은 빠진다) — 전 종목 백필이 앞뒤로 어디서 이을지 정한다 */
  dailyCandleRange(codes: string[]): Promise<Map<string, { earliest: Date; latest: Date }>>;
  /**
   * 종목별 자기 마지막(`latest`) 또는 첫(`earliest`) 봉에서 `days` 달력일 안의 저장 종가(시각 오름차순) — 수정주가
   * 재작성 판정의 겹치는 구간(FR-42). 한 문장
   */
  edgeDailyCloses(
    codes: string[],
    edge: "earliest" | "latest",
    days: number
  ): Promise<Map<string, Array<{ timestamp: Date; close: number }>>>;
  /** 한 종목 일봉 전부를 새 이력으로 바꾼다(한 트랜잭션) — 옛 기준 봉이 섞여 남지 않게(FR-42) */
  replaceDailyCandles(code: string, candles: Candle[]): Promise<void>;
  candles(code: string, timeframe: "1d" | "5m", count: number): Promise<Candle[]>;
  /**
   * 종목마다 **마지막 5분봉이 있는 KST 날짜**의 5분봉 종가(시간순) — 요약 띠 스파크라인(`SRV-REQ-042` FR-3). 봉이 없는 종목은
   * 빠진다. 쿼리 한 번
   */
  latestSessionCloses(codes: string[]): Promise<Map<string, KrIntradayPoint[]>>;
  /** 로고 판정 대상 — `checkedBefore` 전에 판정했거나 판정한 적 없는 종목(상폐 제외) */
  logoTargets(codes: string[], checkedBefore: Date): Promise<Array<KrLogoTarget & { homepageCheckedAt: Date | null }>>;
  /** 판정 결과 — 홈페이지(새로 알게 됐으면) · 출처 · 판정 시각 */
  saveLogo(code: string, result: { homepage?: string | null; logoSource: KrLogoSource; checkedAt: Date }): Promise<void>;
  /** 마스터 한 줄(상폐 제외) — 관심 종목 추가가 이름을 여기서 가져온다 */
  findListing(code: string): Promise<Pick<KrStockListing, "code" | "name" | "market"> | null>;
  /**
   * 코드들의 이름 · 로고 판정 재료 — 마스터 전체(시세 유니버스 밖 종목 포함, 상폐 포함). 코치 사례의 종목 이름(F011 슬라이스 7b).
   * 없는 코드는 빠진다
   */
  labels(codes: string[]): Promise<Array<KrLogoTarget & { name: string; logoSource: KrLogoSource | null }>>;
  /**
   * 종목별 기준 종가 — 그 종목 시세 날짜(KST) **이전** 일봉 중 `tradingDaysBack` 번째(1 = 직전 거래일) 종가.
   * 봉이 모자라면 그 종목은 빠진다(기간 변동률 `null`)
   */
  baselineCloses(codes: string[], tradingDaysBack: number): Promise<Map<string, number>>;
  /** 실시간 체결의 최신 값만 — 상하한 · PER 같은 나머지는 폴링 값을 남긴다(슬라이스 1) */
  applyTicks(ticks: KrTick[], at: Date): Promise<void>;
  /** 5분봉 upsert(종목 여럿 한 문장) */
  upsertMinuteCandles(bars: Array<{ code: string; candle: Candle }>): Promise<void>;
  /** 실시간 값이 `since` 이후인 종목 — 폴링이 건너뛴다 */
  realtimeFreshCodes(since: Date): Promise<string[]>;
  /**
   * 종목 · KST 날짜별 5분봉 수와 마지막 버킷 시작(KST 분) — 보정 · 백필이 빈 날을 고른다. 종가 봉이 있는지는 부르는 쪽이 그날 장 시간으로
   * 가른다(평상일 15:25 · 수능일 16:25 — `krRegularHoursOn`). 고정 15:25 로 보던 때 수능일은 종가 봉이 있어도 "있다"로 읽을 수 없었다
   */
  minuteBarCoverage(codes: string[], from: string): Promise<Map<string, Map<string, { count: number; lastMinute: number }>>>;
  /** KIS 분봉에서 만든 5분봉으로 **덮어쓴다**(실시간 집계보다 원천이 정확하다) */
  replaceMinuteCandles(code: string, candles: Candle[]): Promise<void>;
  /**
   * 그 KST 날짜의 장 시간 밖 5분봉을 지운다(`[open, close)` 밖 — KST 분). 보정이 원천 분봉을 받은 날만 부른다 —
   * 수능일 09:30 · 09:35 처럼 동시호가 중 실시간 집계가 만든 봉(체결 아닌 예상가)이 남지 않게
   */
  pruneMinuteCandlesOutside(code: string, date: string, hours: { open: number; close: number }): Promise<void>;
  /** 종목 · KST 날짜별 받음 표(`SRV-REQ-073` — `policy/krMinuteRefetch.ts`). `from` 이후만 */
  minuteDayMarks(codes: string[], from: string): Promise<Map<string, Map<string, KrMinuteDayMark>>>;
  /** 이번 회차가 받은 날의 받음 표를 한 문장으로 덮어쓰고 `before` 앞 날은 지운다 */
  saveMinuteDayMarks(marks: Array<{ code: string; date: string } & KrMinuteDayMark>, before: string): Promise<void>;
}

/**
 * 달력 출처. `kis` 휴장일 조회가 1순위인데, 2026-10-07 실측에서 이 앱 키로는 `EGW02004`(실전 도메인 · 모의
 * 앱 키)로 거부됐다 — 현재가 · 일봉은 같은 키로 된다. 그래서 둘을 더 둔다: `candles` = 저장된 일봉으로 지난
 * 개장일 역산(평일인데 어느 종목에도 봉이 없으면 휴장) · `probe` = 오늘 09:10 이후 당일 봉 유무.
 * 둘 다 지난날 · 오늘뿐이라 미래는 `krx_notice` = KRX 연간 휴장일 공시 표(`KRX_NOTICE_CLOSURES`)로 채운다(FR-14, 2026-10-30).
 *
 * 우선순위 `kis` > `candles` · `probe`(실제 체결) > `krx_notice`(공시) — 낮은 출처는 높은 출처 행을 덮지 않는다
 */
export type KrCalendarSource = "kis" | "candles" | "probe" | "krx_notice";

export interface KrMarketCalendarStore {
  /** 같은 날 행은 출처 우선순위(위)가 같거나 높을 때만 덮는다 */
  upsertDays(days: KrMarketDay[], at: Date, source: KrCalendarSource): Promise<void>;
  /** `[from, to]` 평일 중 국내 주식 일봉이 하나라도 있는 날 = 개장. 마지막 저장 봉 날짜 뒤는 내지 않는다 */
  daysFromDailyCandles(from: string, to: string): Promise<KrMarketDay[]>;
  /** `[from, to]` KST 날짜 */
  days(from: string, to: string): Promise<KrMarketDay[]>;
}

// ==================== 오류 ====================

/** 키가 없어 기능이 꺼져 있다(FR-6) — 503 */
export class KrStockDisabledError extends DomainError {
  constructor() {
    super("KR_STOCK_DISABLED", ErrorKind.Unavailable, "kr_stock_disabled");
  }
}

/**
 * 없는 종목 · 시세 없는 종목(404). ~~소유자가 아닌 사람도 같은 답~~ — 2026-11-10 소유자 판정을 걷었다(`ADR-011`)
 */
export class KrStockNotAvailableError extends DomainError {
  constructor() {
    super("KR_STOCK_NOT_AVAILABLE", ErrorKind.NotFound, "Kr stock not available");
  }
}

/** 기사 본문 원천이 꺼짐(`SRV-REQ-054`) — 503. 화면은 "본문은 제공처에서" 그대로 */
export class KrArticleBodyUnavailableError extends DomainError {
  constructor() {
    super("NEWS_BODY_UNAVAILABLE", ErrorKind.Unavailable, "Article body source is not configured");
  }
}

// ==================== 장 상태 (FR-26) ====================

export type KrSession =
  | "pre_open"
  | "regular"
  | "closing_auction"
  | "after_hours_close"
  | "after_hours_single"
  | "closed"
  | "holiday";

export interface KrSessionView {
  session: KrSession;
  /** 마지막 정규장 마감(평상일 15:30 KST — 그날 장 시간 `krRegularHoursOn`) — 정규장 중이면 `null` */
  lastCloseAt: Date | null;
  /** 다음 정규장 시작(평상일 09:00 KST — 그날 장 시간 `krRegularHoursOn`) — 정규장 중이면 `null` */
  nextOpenAt: Date | null;
  /**
   * 오늘 날짜가 달력에 없으면 `false` — 평일 = 개장으로 **추정**했다는 뜻이다. 휴장일 조회가 아직
   * 안 돌았거나 실패한 경우이고, 화면이 그 사실을 숨기지 않게 응답에 싣는다
   */
  calendarKnown: boolean;
  /**
   * 평일 휴장의 사유(FR-41) — KRX 공시 표 이름. 휴장이 아니거나 주말이거나 표에 없는 휴장(공시 뒤 임시공휴일 —
   * 09:10 관측이 찾은 날)이면 `null`. 이름을 지어내지 않는다
   */
  holidayName: string | null;
  /**
   * 오늘(KST) 정규장 시작 · 마감 — KST 분(`krRegularHoursOn`). 평상일 540 · 930, 수능일 600 · 990, 새해 첫날 600 · 930.
   * 체결 · 1분봉을 5분봉 칸에 넣는 쪽(`krFiveMinuteBucket`)이 이 값으로 그날 칸을 가른다. 응답에는 싣지 않는다(내부용)
   */
  regularHours: { open: number; close: number };
}

const KST_OFFSET_MS = 9 * 3_600_000;
const DAY_MS = 86_400_000;

/**
 * 평상일 장 시간(KST 분) — KRX 정규장 기준. 근거 등급 [약](F011 §KIS 사실) — 슬라이스 1 전 원문 확인.
 * **날마다 다를 수 있다** — 새해 첫 개장일 · 수능일은 `krSessionBoundsOn` 이 바꾼 표를 준다. 이 표를 직접 읽지 않는다
 */
const MIN = (h: number, m: number) => h * 60 + m;
const SESSION_BOUNDS: Array<{ from: number; to: number; session: KrSession }> = [
  { from: MIN(8, 30), to: MIN(9, 0), session: "pre_open" },
  { from: MIN(9, 0), to: MIN(15, 20), session: "regular" },
  { from: MIN(15, 20), to: MIN(15, 30), session: "closing_auction" },
  { from: MIN(15, 40), to: MIN(16, 0), session: "after_hours_close" },
  { from: MIN(16, 0), to: MIN(18, 0), session: "after_hours_single" },
];

/** UTC 시각 → KST 날짜 문자열 */
export const kstDateOf = (at: Date): string =>
  new Date(at.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);

/** KST 날짜의 `HH:mm` → UTC 시각 */
export const kstAt = (date: string, hour: number, minute = 0): Date =>
  new Date(Date.parse(`${date}T00:00:00Z`) - KST_OFFSET_MS + (hour * 60 + minute) * 60_000);

export const addKstDays = (date: string, days: number): string =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

const isWeekend = (date: string) => {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  return dow === 0 || dow === 6;
};

/**
 * KRX 평일 휴장일 공시(FR-14) — KIS 휴장일 조회가 이 키로 막혀(`EGW02004`) **미래 휴장을 아는 유일한 출처**다.
 * 거래소가 매년 12월에 다음 해 휴장일을 공시한다 — 그때 다음 해 줄을 더하고 `KRX_NOTICE_COVERED_THROUGH` 를 옮긴다
 * (끝나기 31일 전부터 달력 동기화가 경고를 남긴다). 주말은 적지 않는다.
 *
 * 2026-01-01~10-29 줄은 저장 일봉 역산(`candles`)과 날짜까지 같다(2026-10-30 대조 — 제헌절 7-17 · 지방선거 6-3 포함).
 * 2027-01-01 은 다음 해 공시 전이지만 법정 공휴일(신정)이라 연말 연휴 다음 개장일 계산을 위해 넣었다.
 * 공시 뒤 정해진 임시공휴일은 이 표가 모른다 — 그날 09:10 관측(`probe`)이 덮는다
 */
export const KRX_NOTICE_CLOSURES: ReadonlyArray<{ date: string; name: string }> = [
  { date: "2026-01-01", name: "신정" },
  { date: "2026-02-16", name: "설날 연휴" },
  { date: "2026-02-17", name: "설날" },
  { date: "2026-02-18", name: "설날 연휴" },
  { date: "2026-03-02", name: "삼일절 대체공휴일" },
  { date: "2026-05-01", name: "근로자의 날" },
  { date: "2026-05-05", name: "어린이날" },
  { date: "2026-05-25", name: "부처님오신날 대체공휴일" },
  { date: "2026-06-03", name: "전국동시지방선거" },
  { date: "2026-07-17", name: "제헌절" },
  { date: "2026-08-17", name: "광복절 대체공휴일" },
  { date: "2026-09-24", name: "추석 연휴" },
  { date: "2026-09-25", name: "추석" },
  { date: "2026-10-05", name: "개천절 대체공휴일" },
  { date: "2026-10-09", name: "한글날" },
  { date: "2026-12-25", name: "성탄절" },
  { date: "2026-12-31", name: "연말 휴장일" },
  { date: "2027-01-01", name: "신정" },
];

/** 공시 표가 덮는 첫날 · 마지막 날 — 끝 뒤는 모른다(평일 = 개장 추정 · `calendarKnown = false`) */
export const KRX_NOTICE_COVERED_FROM = "2026-01-01";
export const KRX_NOTICE_COVERED_THROUGH = "2027-01-01";

/** 그 날의 공시 휴장 이름 — 표에 없으면 `null`(FR-41) */
export const krxHolidayName = (date: string): string | null =>
  KRX_NOTICE_CLOSURES.find((c) => c.date === date)?.name ?? null;

/**
 * `[from, to]` 중 공시 표가 덮는 평일 — 표에 있으면 휴장, 없으면 개장. 표 범위 밖은 내지 않는다(모르는 날을
 * 개장으로 적으면 `calendarKnown` 이 거짓이 된다)
 */
export const krxNoticeDays = (from: string, to: string): KrMarketDay[] => {
  const closed = new Set(KRX_NOTICE_CLOSURES.map((c) => c.date));
  const start = from > KRX_NOTICE_COVERED_FROM ? from : KRX_NOTICE_COVERED_FROM;
  const end = to < KRX_NOTICE_COVERED_THROUGH ? to : KRX_NOTICE_COVERED_THROUGH;
  const days: KrMarketDay[] = [];
  for (let d = start; d <= end; d = addKstDays(d, 1)) {
    if (isWeekend(d)) continue;
    const isOpen = !closed.has(d);
    days.push({ date: d, isOpen, isTradingDay: isOpen, isBusinessDay: isOpen, isSettlementDay: isOpen });
  }
  return days;
};

/**
 * 그 날 장이 열리나. 달력에 있으면 달력이 진실이고, 없으면 평일 = 개장으로 추정한다.
 * 추정은 `calendarKnown = false` 로 드러난다(위)
 */
const opensOn = (date: string, calendar: ReadonlyMap<string, boolean>): boolean =>
  calendar.get(date) ?? !isWeekend(date);

/** 달력이 다 비어도 무한 루프를 돌지 않는 상한 — 연휴 최장(추석 + 주말)보다 넉넉히 */
const MAX_SCAN_DAYS = 20;

// ==================== 날마다 다른 장 시간 ====================

/**
 * 장 시간이 통째로 늦춰지는 날 — 대학수학능력시험일은 KRX 가 정규장 · 동시호가 · 시간외를 모두 1시간 늦춘다(개장 10:00 · 마감 16:30).
 * 교육부가 해마다 정해 발표하므로 **휴장 공시 표(`KRX_NOTICE_CLOSURES`)처럼 해마다 한 줄 더한다**(공시 · 발표 뒤).
 *
 * 2026-11-21: 이 표가 없어 09:00~15:30 고정으로 받던 수능일(2026-11-19) 5분봉이 15:30~16:30(종가 단일가 포함)을 영영 놓쳤다 —
 * 5분봉 합 거래량이 일봉의 75% · 마지막 봉 194,500 ≠ 종가 196,900, 보정 회차는 매번 "미완"으로 다시 받고도 못 채웠다.
 * 1년 5분봉 백필 창(`MINUTE_BACKFILL_DAYS`) 안의 날은 전부 적는다
 */
export const KRX_DELAYED_SESSIONS: ReadonlyArray<{ date: string; name: string; shiftMinutes: number }> = [
  { date: "2025-11-13", name: "대학수학능력시험", shiftMinutes: 60 },
  { date: "2026-11-19", name: "대학수학능력시험", shiftMinutes: 60 },
];

/** 새해 첫 개장일 — KRX 개장식으로 정규장이 10:00 에 열린다(마감 15:30 그대로). 1월 1일은 늘 휴장이라 1월 2일부터 센다 */
const isFirstOpenDayOfYear = (date: string, calendar: ReadonlyMap<string, boolean>): boolean => {
  if (date.slice(5, 7) !== "01" || !opensOn(date, calendar)) return false;
  for (let d = `${date.slice(0, 4)}-01-02`; d < date; d = addKstDays(d, 1)) {
    if (opensOn(d, calendar)) return false;
  }
  return true;
};

/**
 * 그 날의 장 구간 표(KST 분). **불변식: 장 시간을 쓰는 곳(장 상태 · 시세 창 · 5분봉 보정)은 모두 이 함수로 그날 값을 읽는다** —
 * 평상일은 `SESSION_BOUNDS` 그대로, 수능일은 전부 늦춘 표, 새해 첫 개장일은 장전이 10:00 까지 · 정규장이 10:00 부터
 */
export const krSessionBoundsOn = (
  date: string,
  calendar: ReadonlyMap<string, boolean>
): ReadonlyArray<{ from: number; to: number; session: KrSession }> => {
  const delayed = KRX_DELAYED_SESSIONS.find((d) => d.date === date);
  if (delayed) return SESSION_BOUNDS.map((b) => ({ ...b, from: b.from + delayed.shiftMinutes, to: b.to + delayed.shiftMinutes }));
  if (isFirstOpenDayOfYear(date, calendar)) {
    return SESSION_BOUNDS.map((b) =>
      b.session === "pre_open" ? { ...b, to: MIN(10, 0) } : b.session === "regular" ? { ...b, from: MIN(10, 0) } : b
    );
  }
  return SESSION_BOUNDS;
};

/** 그 날 정규장(동시호가 포함) 시작 · 마감 — KST 분. 평상일 09:00 · 15:30 */
export const krRegularHoursOn = (date: string, calendar: ReadonlyMap<string, boolean>): { open: number; close: number } => {
  const bounds = krSessionBoundsOn(date, calendar);
  const open = bounds.find((b) => b.session === "regular")?.from ?? MIN(9, 0);
  const close = bounds.find((b) => b.session === "closing_auction")?.to ?? MIN(15, 30);
  return { open, close };
};

/**
 * 그날 정규장이 열리기 전에 받은 **그날** 일봉을 뺀다(`SRV-REQ-253`). KIS 일봉 차트는 장 전에도 오늘 날짜 행을 준다 —
 * 시가 = 고가 = 저가 = 종가 = 전일 종가 · 거래량 0. 봉이 아닌데 저장되면 장 마감 뒤 확정 회차가 덮을 때까지 하루 종일 남고,
 * 지표가 그 행으로 오늘 d1 을 만든다(2026-12-07 05:39 ~ 08:31 153종목 · 오늘 d1 3종목). 장이 열린 뒤 받은 그날 봉(미확정)은 그대로 — 확정 회차가 덮는다
 */
export const dropUnopenedKrDay = (candles: Candle[], now: Date, calendar: ReadonlyMap<string, boolean> = new Map()): Candle[] => {
  const today = kstDateOf(now);
  const minutes = Math.floor(((now.getTime() + KST_OFFSET_MS) % DAY_MS) / 60_000);
  if (minutes >= krRegularHoursOn(today, calendar).open) return candles;
  return candles.filter((c) => kstDateOf(c.timestamp) !== today);
};

/** 그 날 5분봉 칸 수 — 평상일 78(09:00~15:25) · 새해 첫날 66 · 수능일 78(10:00~16:25) */
export const krFiveMinuteBucketsOn = (date: string, calendar: ReadonlyMap<string, boolean>): number => {
  const { open, close } = krRegularHoursOn(date, calendar);
  return (close - open) / 5;
};

/** 시세 창 끝(KST 분) — 장후 시간외 종가가 끝나는 때. 평상일 16:00 · 수능일 17:00 */
const quoteWindowEndOn = (date: string, calendar: ReadonlyMap<string, boolean>): number =>
  krSessionBoundsOn(date, calendar).find((b) => b.session === "after_hours_close")?.to ?? QUOTE_WINDOW.to;

export const krMarketSession = (
  now: Date,
  calendar: ReadonlyMap<string, boolean>
): KrSessionView => {
  const today = kstDateOf(now);
  const minutes = Math.floor(((now.getTime() + KST_OFFSET_MS) % DAY_MS) / 60_000);
  const openToday = opensOn(today, calendar);

  const prevOpenDay = (from: string): string => {
    let d = from;
    for (let i = 0; i < MAX_SCAN_DAYS; i++) {
      d = addKstDays(d, -1);
      if (opensOn(d, calendar)) return d;
    }
    return d;
  };
  const nextOpenDay = (from: string): string => {
    let d = from;
    for (let i = 0; i < MAX_SCAN_DAYS; i++) {
      d = addKstDays(d, 1);
      if (opensOn(d, calendar)) return d;
    }
    return d;
  };

  const calendarKnown = calendar.has(today);
  // 마감 · 개장 시각은 그 날의 장 시간으로(수능일 16:30 · 새해 첫날 10:00)
  const closeAt = (date: string) => kstAt(date, 0, krRegularHoursOn(date, calendar).close);
  const openAt = (date: string) => kstAt(date, 0, krRegularHoursOn(date, calendar).open);

  if (!openToday) {
    return {
      // 주말은 휴장일이 아니다 — 화면이 "휴장" 이 아니라 "정규장 아님" 으로 읽게
      session: isWeekend(today) ? "closed" : "holiday",
      lastCloseAt: closeAt(prevOpenDay(today)),
      nextOpenAt: openAt(nextOpenDay(today)),
      calendarKnown,
      holidayName: isWeekend(today) ? null : krxHolidayName(today),
      regularHours: krRegularHoursOn(today, calendar),
    };
  }

  const bound = krSessionBoundsOn(today, calendar).find((b) => minutes >= b.from && minutes < b.to);
  const session = bound?.session ?? "closed";
  const inRegular = session === "regular" || session === "closing_auction";
  const beforeOpen = minutes < krRegularHoursOn(today, calendar).open;

  return {
    session,
    lastCloseAt: inRegular ? null : closeAt(beforeOpen ? prevOpenDay(today) : today),
    nextOpenAt: inRegular ? null : openAt(beforeOpen ? today : nextOpenDay(today)),
    calendarKnown,
    holidayName: null,
    regularHours: krRegularHoursOn(today, calendar),
  };
};

/** 백필이 비켜야 하는 시세 창(KST 분) — 실시간 WS · 현재가 폴링이 한도를 쓰는 08:30~16:00 */
const QUOTE_WINDOW = { from: MIN(8, 30), to: MIN(16, 0) };

export type KrBackfillWindow = { open: true; stopAt: Date } | { open: false; reopensAt: Date };

/**
 * KIS 큰 백필(전 종목 일봉 5년 · 5분봉 1년)이 지금 KIS 를 불러도 되나, 되면 언제 멈추나(`SRV-REQ-040` FR-40 · FR-21, 2026-11-16).
 *
 * **불변식: 개장일 08:30~16:00 KST 엔 부르지 않는다. 그 밖이면 다음 개장일 08:30 까지 부르고, 깨거나 다시 불리면 이어 받는다.**
 *
 * 예전엔 "밤에만(18:00 · 22:00 시작 → 07:20 멈춤)"이었다. 서버인 맥이 평일 업무 시간에만 켜져 밤 회차가 다시 돌지 않게 되자
 * (사용자 2026-11-16) 시각이 아니라 **시세 창 밖이냐**로 바꿨다. 07:20 은 07:30 마스터 동기화 몫이었는데 마스터는 KIS 한도를
 * 쓰지 않는 공개 파일(`KisMasterFile`)이라 08:30 까지 써도 된다. 휴장 평일 · 주말은 하루 종일 열린다(달력 없는 평일 = 개장 추정)
 */
export const krBackfillWindow = (now: Date, calendar: ReadonlyMap<string, boolean>): KrBackfillWindow => {
  const today = kstDateOf(now);
  const minutes = Math.floor(((now.getTime() + KST_OFFSET_MS) % DAY_MS) / 60_000);
  const openToday = opensOn(today, calendar);
  const nextOpenStart = () => {
    let d = today;
    for (let i = 0; i < MAX_SCAN_DAYS; i++) {
      d = addKstDays(d, 1);
      if (opensOn(d, calendar)) break;
    }
    return kstAt(d, 8, 30);
  };
  // 창 끝은 그 날의 장후 시간외 종가 끝(평상일 16:00 · 수능일 17:00)
  const windowEnd = quoteWindowEndOn(today, calendar);
  if (openToday && minutes >= QUOTE_WINDOW.from && minutes < windowEnd) {
    return { open: false, reopensAt: kstAt(today, 0, windowEnd) };
  }
  return { open: true, stopAt: openToday && minutes < QUOTE_WINDOW.from ? kstAt(today, 8, 30) : nextOpenStart() };
};

/**
 * 일봉이 끝까지 만들어진 마지막 거래일(SRV-REQ-266) — 오늘은 시세 창(정규장 · 시간외 종가)이 끝난 뒤에만. 자정 뒤 · 휴장일엔
 * 아직 없는 "오늘" 대신 지난 거래일이다. 달력에 없는 날은 `opensOn` 이 평일로 친다
 */
export const lastClosedKrDay = (now: Date, calendar: ReadonlyMap<string, boolean>): string => {
  const today = kstDateOf(now);
  const minutes = Math.floor(((now.getTime() + KST_OFFSET_MS) % DAY_MS) / 60_000);
  if (opensOn(today, calendar) && minutes >= quoteWindowEndOn(today, calendar)) return today;
  let d = today;
  for (let i = 0; i < MAX_SCAN_DAYS; i++) {
    d = addKstDays(d, -1);
    if (opensOn(d, calendar)) break;
  }
  return d;
};

/**
 * 시세를 받을 시간대인가 — 장전 동시호가 ~ 장후 시간외 종가(08:30~16:00).
 *
 * **시간외 단일가(16:00~18:00)는 뺀다.** 그 시간 실시간 체결(`H0STCNT0`)과 현재가 조회가 시간외 체결값을 준다
 * (2026-10-07 실측: 삼성전자 15:30 종가 체결 268,500 · 16:3x 현재가 조회 270,500 · 16:2x 당일 일봉 270,000 —
 * 지난 날은 일봉 = 15:30 체결). 받으면 정규장 종가 · 등락률이 시간외 값으로 덮인다(FR-27 은 섞지 않는다 — 시간외는
 * 별도 필드, 슬라이스 6). 기획 FR-25 의 18:00 은 그 슬라이스에서 별도 필드와 함께 연다
 */
export const isKrQuoteWindow = (view: KrSessionView): boolean =>
  view.session === "pre_open" ||
  view.session === "regular" ||
  view.session === "closing_auction" ||
  view.session === "after_hours_close";

// ==================== 호가 단위 (FR-42) ====================

/**
 * 호가 단위(원) — 2023-01-25 개편 KRX 규정. 근거 등급 [약](F011 §KIS 사실), 화면 안내용이고 입력을
 * 막지 않는다(수동 입력 원칙). 금액 판단이라 서버가 정한다(§6-3)
 */
const TICK_TABLE: Array<{ below: number; tick: number }> = [
  { below: 2_000, tick: 1 },
  { below: 5_000, tick: 5 },
  { below: 20_000, tick: 10 },
  { below: 50_000, tick: 50 },
  { below: 200_000, tick: 100 },
  { below: 500_000, tick: 500 },
];

export const krTickSize = (price: number): number =>
  TICK_TABLE.find((row) => price < row.below)?.tick ?? 1_000;

/** 6자리 숫자 코드(우선주 · 신주인수권 일부는 영문 섞임 — 마스터가 주는 그대로 받는다) */
export const isKrStockCode = (value: string): boolean => /^[0-9A-Z]{6}$/.test(value);

// ==================== 표시 판정 (FR-43 · 44 · 45) — 프론트는 그리기만 한다 ====================

export type KrStatusBadge =
  | "halted"
  | "paused"
  | "vi"
  | "administrative"
  | "caution"
  | "warning"
  | "danger"
  | "attention"
  | "liquidation"
  | "overheat";

/**
 * 종목 상태 배지. `iscd_stat_cls_code`(51 관리 · 52 투자위험 · 53 투자경고 · 54 투자주의 · 58 거래정지 ·
 * 59 단기과열) 와 `mrkt_warn_cls_code`(01 주의 · 02 경고 · 03 위험) 를 합친다 — 코드 의미 근거 등급 [약].
 *
 * F016 단계 A(2026-11-06)에서 넓혔다: **거래정지(58)와 임시정지(`temp_stop_yn` — 상태 코드는 그대로)를 가른다** · VI 발동 중
 * (`vi_cls_code` 또는 아직 안 풀린 VI 사건) · 투자유의 · 정리매매 · 관리종목 플래그 · 단기과열 플래그
 */
export const krStatusBadges = (
  q: Pick<
    KrStockQuoteFact,
    "statusCode" | "warnCode" | "isHalted" | "viCode" | "cautionFlag" | "managedFlag" | "liquidationFlag" | "shortOverheatFlag"
  >,
  viActive = false
): KrStatusBadge[] => {
  const badges = new Set<KrStatusBadge>();
  if (q.statusCode === "58") badges.add("halted");
  else if (q.isHalted) badges.add("paused");
  if (viActive || isKrViCodeActive(q.viCode)) badges.add("vi");
  if (q.statusCode === "51" || q.managedFlag) badges.add("administrative");
  if (q.statusCode === "52" || q.warnCode === "03") badges.add("danger");
  if (q.statusCode === "53" || q.warnCode === "02") badges.add("warning");
  if (q.statusCode === "54" || q.warnCode === "01") badges.add("caution");
  if (q.cautionFlag) badges.add("attention");
  if (q.liquidationFlag) badges.add("liquidation");
  if (q.statusCode === "59" || q.shortOverheatFlag) badges.add("overheat");
  return [...badges];
};

/** 현재가 상태 칸 `vi_cls_code` — `N` · 빈 값이 아니면 발동 중(2026-11-06 실측: 평소 `N`, VI 현황의 발동 중 행 `Y`) */
export const isKrViCodeActive = (code: string | null | undefined): boolean =>
  code !== null && code !== undefined && code !== "" && code !== "N" && code !== "0";

/**
 * 마지막 체결 시각을 보일 때 — 값이 멈춰 있는 이유가 있을 때만(정지 · 임시정지 · VI 단일가 · 시장 조치). 평소엔 `null` —
 * 매 행에 시각을 붙이면 "멈춘 값"이라는 신호가 묻힌다
 */
export const krVisibleLastTrade = (
  lastTradeAt: Date | null,
  badges: readonly KrStatusBadge[],
  marketHalted: boolean
): Date | null =>
  lastTradeAt && (marketHalted || badges.some((b) => b === "halted" || b === "paused" || b === "vi")) ? lastTradeAt : null;

/** 상한가 · 하한가 도달 — 값이 없으면 판단하지 않는다 */
export const krLimitState = (
  q: Pick<KrStockQuoteFact, "price" | "upperLimit" | "lowerLimit">
): "upper" | "lower" | null => {
  if (q.upperLimit !== null && q.upperLimit > 0 && q.price >= q.upperLimit) return "upper";
  if (q.lowerLimit !== null && q.lowerLimit > 0 && q.price <= q.lowerLimit) return "lower";
  return null;
};

/**
 * 저장된 현재가보다 새 일봉이 있으면 그 종가로(SRV-REQ-272). 시세 행은 한 번 받은 종목이 다 남아, 시총 상위 · 관심에서 빠진 종목이
 * 검색 · 상세에 몇 주 전 가격으로 나왔다(2026-12-21 S-Oil 103,100원 = 11-17 값, 12-18 종가 93,200원). 전 종목 일봉은 매일 받는다.
 *
 * `bars` = 마지막 일봉 둘(시각 오름차순). 시세를 받은 날과 같거나 앞선 일봉이면 그대로 — 받고 있는 종목은 바뀌지 않는다.
 * 일봉으로 알 수 없는 것(상하한 · 52주 · 외국인 · 마지막 체결)은 지난 값을 두지 않고 비운다
 */
export const quoteFromDailyBar = (q: StoredKrStockQuote, bars: readonly Candle[]): StoredKrStockQuote => {
  const last = bars.at(-1);
  if (!last || kstDateOf(last.timestamp) <= kstDateOf(q.priceUpdatedAt)) return q;
  const prev = bars.at(-2)?.close ?? null;
  const change = prev ? last.close - prev : 0;
  return {
    ...q,
    price: last.close,
    change,
    changeRate: prev ? Math.round((change / prev) * 10_000) / 100 : 0,
    volume: BigInt(Math.round(last.volume ?? 0)),
    openPrice: last.open,
    highPrice: last.high,
    lowPrice: last.low,
    marketCap: q.marketCap !== null && q.price > 0 ? (q.marketCap / q.price) * last.close : null,
    per: q.eps !== null && q.eps > 0 ? Math.round((last.close / q.eps) * 100) / 100 : null,
    pbr: q.bps !== null && q.bps > 0 ? Math.round((last.close / q.bps) * 100) / 100 : null,
    basePrice: prev,
    upperLimit: null,
    lowerLimit: null,
    week52High: null,
    week52Low: null,
    foreignRate: null,
    lastTradeAt: null,
    // 그날 정규장 마감 15:30 KST
    priceUpdatedAt: new Date(Date.parse(`${kstDateOf(last.timestamp)}T15:30:00+09:00`)),
    dailyOnly: true,
  };
};

/** 시세를 받는 시간대에 이보다 오래된 값은 지연이다 — 1분 폴링 두 번을 놓친 셈 */
export const KR_QUOTE_STALE_MS = 3 * 60_000;

/** `daily_close` — 받지 않는 종목, 값은 마지막 거래일 종가(SRV-REQ-272). 화면이 며칠 종가인지 말한다 */
export type KrFeedState = KrQuoteFeed | "stale" | "daily_close";

export const krFeedState = (
  q: Pick<StoredKrStockQuote, "feed" | "priceUpdatedAt" | "dailyOnly">,
  now: Date,
  session: KrSessionView
): KrFeedState =>
  q.dailyOnly ? "daily_close" : isKrQuoteWindow(session) && now.getTime() - q.priceUpdatedAt.getTime() > KR_QUOTE_STALE_MS ? "stale" : q.feed;

// ==================== 시세 표 정렬 · 기간 변동률 (F011 슬라이스 3 — 코인 표와 같은 필터) ====================

/**
 * 정렬 · 기간 값은 **코인 시세 표와 같은 문자열**이다(`MarketOverviewSort` · `MarketOverviewPeriod`) — 화면이 같은 필터를
 * 그대로 보낸다. 코인과 다른 것 하나: 기본(`all`)이 거래대금이 아니라 **시가총액** 순이다(국내 주식 표의 원래 순서)
 */
export type KrListSort = "all" | "trade_value" | "change" | "price" | "name";
export type KrListPeriod = "realtime" | "1d" | "7d" | "1m" | "3m" | "6m" | "1y";

/** 기간 → 몇 거래일 전 종가와 비교하는가. 코인은 달력 일수(24시간 열림), 주식은 거래일이라 셈이 다르다 */
export const KR_PERIOD_TRADING_DAYS: Record<Exclude<KrListPeriod, "realtime">, number> = {
  "1d": 1,
  "7d": 5,
  "1m": 21,
  "3m": 63,
  "6m": 126,
  "1y": 250,
};

/** 기준 종가 대비 변동률(%). 기준이 없으면 `null` — 전일 대비로 대신 채우지 않는다(코인 `periodChange` 와 같은 규칙) */
export const krPeriodChange = (price: number, baseClose: number | undefined): number | null =>
  baseClose === undefined || !(baseClose > 0) || !(price > 0) ? null : ((price - baseClose) / baseClose) * 100;

type KrRankable = Pick<StoredKrStockQuote, "code" | "name" | "price" | "changeRate" | "tradeValue" | "marketCap"> & {
  periodChange: number | null;
};

/**
 * 정렬. 값이 없는 종목(시총 · 기간 변동률 `null`)은 방향과 무관하게 뒤로 — 오름차순 첫 화면이 "—" 로 채워지지 않게.
 * 같은 값은 시가총액 순(국내 표 기본), 그다음 코드 — 순서가 매번 같아야 페이지가 겹치지 않는다
 */
export const rankKrQuotes = <T extends KrRankable>(items: T[], sort: KrListSort, order: "asc" | "desc"): T[] => {
  const sign = order === "asc" ? 1 : -1;
  const key = (q: T): number | string | null => {
    switch (sort) {
      case "all":
        return q.marketCap;
      case "trade_value":
        return q.tradeValue;
      case "change":
        return q.periodChange;
      case "price":
        return q.price;
      case "name":
        return q.name;
    }
  };
  const tie = (a: T, b: T) => (b.marketCap ?? -1) - (a.marketCap ?? -1) || a.code.localeCompare(b.code);
  return [...items].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka === null || kb === null) return ka === kb ? tie(a, b) : ka === null ? 1 : -1;
    const cmp = typeof ka === "string" ? ka.localeCompare(kb as string, "ko") : ka - (kb as number);
    return cmp !== 0 ? sign * cmp : tie(a, b);
  });
};

// ==================== 실시간 (F011 슬라이스 1 · FR-24 · 25) ====================

/** 체결 한 건(`H0STCNT0`) — KIS 필드 이름은 `KisRealtimeClient` 에서 끝난다 */
export interface KrTick {
  code: string;
  price: number;
  change: number;
  changeRate: number;
  /** 이 체결의 수량 — 5분봉 거래량은 이것의 합 */
  tradeVolume: number;
  accVolume: bigint;
  accTradeValue: number;
  isHalted: boolean;
  /** 당일 시가 · 고가 · 저가 — 체결 프레임이 같이 준다(`STCK_OPRC` · `STCK_HGPR` · `STCK_LWPR`). 0 · 형식 오류는 `null` */
  openPrice: number | null;
  highPrice: number | null;
  lowPrice: number | null;
  /** 체결 시각(KST 영업일 + HHMMSS → UTC) */
  at: Date;
}

export type KrRealtimeState = "idle" | "connecting" | "open" | "backoff" | "degraded";

/**
 * WS 실시간 체결. 세션은 앱 키당 하나(근거 [약]) — 이 Port 의 구현은 프로세스에 하나다.
 * `subscribe` 는 **원하는 전체 집합**을 받는다: 빠진 것은 해제하고 새것만 등록한다
 */
export interface KrRealtimePort {
  connect(onTick: (ticks: KrTick[]) => void): Promise<void>;
  subscribe(codes: string[]): Promise<void>;
  disconnect(): Promise<void>;
  state(): KrRealtimeState;
  subscribed(): string[];
}

/** 세션당 등록 상한 — 체결 + 호가 합산 41(근거 [약], 이번 슬라이스 실측 대상). 호가는 아직 안 쓴다 */
export const KR_REALTIME_SLOTS = 41;

const FIVE_MINUTES_MS = 5 * 60_000;

/** 평상일 정규장(동시호가 포함) — KST 분. 날마다 다를 수 있다(`krRegularHoursOn`) */
export const KR_NORMAL_REGULAR_HOURS: Readonly<{ open: number; close: number }> = { open: MIN(9, 0), close: MIN(15, 30) };

/**
 * 정규장 5분 버킷 시작(UTC ms) — 밖이면 `null`. `hours` 는 그날 장 시간(`krRegularHoursOn` · `KrSessionView.regularHours`) —
 * 수능일엔 10:00~16:30 이다. 고정 09:00~15:30 이던 때 수능일 15:30~16:30 체결 · 분봉을 버리고, 09:30~10:00 동시호가
 * 예상가를 봉으로 만들었다(2026-11-19 실측).
 *
 * **마감 시각(평상일 15:30)은 마지막 버킷(15:25)에 넣는다.** 15:20~15:30 은 장 마감 동시호가라 체결이 없고, 15:30 에 종가 단일가 체결이 한 번
 * 찍힌다(2026-10-07 실측: 10/6 삼성전자 15:30 1분봉 거래량 142만 · 종가 272,000 = 일봉 종가). 그것을 버리면 그날
 * 마지막 5분봉의 종가가 일봉 종가와 달라진다 — 첫 판이 그랬다
 */
export const krFiveMinuteBucket = (
  at: Date,
  hours: { open: number; close: number } = KR_NORMAL_REGULAR_HOURS
): number | null => {
  const kstMinutes = Math.floor(((at.getTime() + KST_OFFSET_MS) % DAY_MS) / 60_000);
  if (kstMinutes < hours.open || kstMinutes > hours.close) return null;
  const minutes = kstMinutes === hours.close ? hours.close - 5 : kstMinutes;
  const dayStart = at.getTime() - (((at.getTime() + KST_OFFSET_MS) % DAY_MS));
  return dayStart + Math.floor(minutes / 5) * 5 * 60_000;
};

/** 1분봉 → 5분봉(장 마감 보정 · 백필). `hours` 는 그 분봉 날의 장 시간. 시각 오름차순으로 낸다 */
export const krMinutesToFiveMinute = (
  minutes: Candle[],
  hours: { open: number; close: number } = KR_NORMAL_REGULAR_HOURS
): Candle[] => {
  const buckets = new Map<number, Candle>();
  for (const m of [...minutes].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())) {
    const start = krFiveMinuteBucket(m.timestamp, hours);
    if (start === null) continue;
    const bar = buckets.get(start);
    if (!bar) {
      buckets.set(start, { ...m, timestamp: new Date(start) });
    } else {
      bar.high = Math.max(bar.high, m.high);
      bar.low = Math.min(bar.low, m.low);
      bar.close = m.close;
      bar.volume = (bar.volume ?? 0) + (m.volume ?? 0);
    }
  }
  return [...buckets.values()];
};

/** 정규장 5분 버킷 수 — 09:00~15:25(15:20 은 동시호가라 비고 15:25 에 종가가 들어간다) */
export const KR_FIVE_MINUTE_BUCKETS_PER_DAY = 78;

/**
 * 체결 → 5분봉 집계(FR-21). KIS 분봉 TR 은 당일 · 30건뿐이라 우리가 쌓는다.
 *
 * 봉 시각은 버킷 **시작**(UTC 저장, 경계는 5분이라 KST 와 같다). 같은 버킷에 늦게 온 체결도 그 버킷에 더한다
 * — 순서가 섞여 와도 시가는 가장 이른 체결, 종가는 가장 늦은 체결이다. 정규장 밖 체결은 받지 않는다
 * (시간외는 지표에 넣지 않는다 — FR-60)
 */
export class KrMinuteBarBuilder {
  private readonly bars = new Map<string, Candle & { firstAt: number; lastAt: number }>();
  private readonly touched = new Set<string>();

  /** `hours` 는 그 체결 날의 장 시간(`KrSessionView.regularHours`) — 수능일 10:00~16:30 */
  add(tick: KrTick, hours: { open: number; close: number } = KR_NORMAL_REGULAR_HOURS) {
    const start = krFiveMinuteBucket(tick.at, hours);
    if (start === null) return;
    const key = `${tick.code}|${start}`;
    const t = tick.at.getTime();
    const bar = this.bars.get(key);
    if (!bar) {
      this.bars.set(key, {
        open: tick.price, high: tick.price, low: tick.price, close: tick.price,
        volume: tick.tradeVolume, timestamp: new Date(start), firstAt: t, lastAt: t,
      });
    } else {
      bar.high = Math.max(bar.high, tick.price);
      bar.low = Math.min(bar.low, tick.price);
      bar.volume = (bar.volume ?? 0) + tick.tradeVolume;
      if (t < bar.firstAt) { bar.open = tick.price; bar.firstAt = t; }
      if (t >= bar.lastAt) { bar.close = tick.price; bar.lastAt = t; }
    }
    this.touched.add(key);
  }

  /**
   * 지난 저장 뒤 바뀐 봉(진행 중 포함)을 내고, `now` 기준 10분 넘게 지난 봉은 메모리에서 버린다 —
   * 진행 중 봉을 매번 덮어 써서 차트가 장중에도 끝 봉을 본다
   */
  drain(now: Date): Array<{ code: string; candle: Candle }> {
    const out = [...this.touched].map((key) => {
      const bar = this.bars.get(key)!;
      const { firstAt: _f, lastAt: _l, ...candle } = bar;
      return { code: key.split("|")[0], candle };
    });
    this.touched.clear();
    for (const [key, bar] of this.bars) {
      if (now.getTime() - bar.timestamp.getTime() > 2 * FIVE_MINUTES_MS) this.bars.delete(key);
    }
    return out;
  }
}

// ==================== 제공자 상태 · 지표 (FR-92 · 94) ====================

export type KrProviderStatus = "ok" | "degraded";

/** KIS REST 건강 상태 — 호출 결과에서 센다(따로 핑하지 않는다) */
export interface KrProviderSnapshot {
  status: KrProviderStatus;
  /** 지금 상태가 시작된 시각 */
  since: Date | null;
  lastSuccessAt: Date | null;
  consecutiveFailures: number;
}

export interface KrProviderHealthPort {
  snapshot(): KrProviderSnapshot;
  /** 지난 호출 이후 TR 별 호출 · 실패 · 초과 수와 오늘 토큰 발급 수를 내고 비운다(관측 로그용) */
  drainMetrics(): {
    byTr: Record<string, { calls: number; failures: number; rateLimited: number }>;
    tokensIssuedToday: number;
    /** 지금 출발 간격(ms) — 적응 간격이 설정값에서 얼마나 물러났나(`SRV-REQ-071`). 모르면 없음 */
    pacingIntervalMs?: number;
  };
}

/** 연속 실패가 이만큼이면 degraded(FR-90 서킷과 같은 수) */
export const KR_PROVIDER_DEGRADED_AFTER = 5;
/** 토큰 발급이 하루 이만큼을 넘으면 캐시가 깨진 것이다(FR-94) */
export const KR_TOKEN_ISSUE_WARN_PER_DAY = 3;

/**
 * 종목 로고(F011 FR-47) — KIS 는 로고를 주지 않는다. **logo.dev** 만 쓴다(2026-10-08 조사: 사용 조건이 가장 분명 · 저장 허용 ·
 * 퍼블리셔블 키). FMP 는 뺐다 — 엉뚱한 이미지(LS ELECTRIC 에 건물 사진)가 나와 기본값으로 위험하다. 국내 증권 · 포털 앱 이미지
 * 서버는 쓰지 않는다(허락 없는 자산).
 *
 * logo.dev 원본이 작은 종목이 있다(티커 조회가 16~32px 원본을 키운 것 — LG전자 · 삼성전기 · LS ELECTRIC). 그래서
 * **어디서 받을지를 종목마다 판정해 저장한다**(`ResolveKrStockLogos`): 회사 도메인 조회(DART 홈페이지) → 티커 조회 → 둘 다
 * 흐리면 `none`(화면이 이니셜). 저장하는 것은 출처뿐이고 주소는 읽을 때 지금 키로 만든다 — 키가 바뀌어도 DB 를 고치지 않는다
 */
export type KrLogoSource = "domain" | "ticker" | "none";

/** 로고 크기 — 화면 최대 48px 의 2배(레티나)를 덮는다. 64px 이면 40px 미리보기 아이콘이 레티나에서 흐렸다(2026-10-08) */
const KR_LOGO_SIZE_PX = 128;
const LOGO_DEV = "https://img.logo.dev";

const logoDevQuery = (token: string) =>
  `token=${encodeURIComponent(token)}&size=${KR_LOGO_SIZE_PX}&format=png&fallback=404`;

export interface KrLogoTarget {
  code: string;
  market: KrMarket;
  /** 회사 홈페이지 도메인(`lg.com`) — DART 기업개황. 모르면 `null` */
  homepage: string | null;
}

/** 판정 후보 — 도메인이 먼저다(티커 원본이 작은 종목이 도메인으로는 선명하다: LG전자 `lg.com`) */
export const krLogoCandidates = (target: KrLogoTarget, token: string): Array<{ source: "domain" | "ticker"; url: string }> => {
  const suffix = target.market === "KOSDAQ" ? "KQ" : "KS";
  return [
    ...(target.homepage ? [{ source: "domain" as const, url: `${LOGO_DEV}/${target.homepage}?${logoDevQuery(token)}` }] : []),
    { source: "ticker" as const, url: `${LOGO_DEV}/ticker/${target.code}.${suffix}?${logoDevQuery(token)}` },
  ];
};

/**
 * 화면에 내보낼 로고 주소. 키가 없거나 판정이 `none` 이면 `null`(화면이 이니셜). **아직 판정 전이면 티커 주소** — 대부분 선명하고,
 * 없으면 404 라 화면이 이니셜로 넘어간다
 */
export const krStockLogoUrl = (
  target: KrLogoTarget & { logoSource: KrLogoSource | null },
  logoDevToken?: string,
): string | null => {
  if (!logoDevToken || target.logoSource === "none") return null;
  const candidates = krLogoCandidates(target, logoDevToken);
  const pick = target.logoSource === "domain" ? candidates.find((c) => c.source === "domain") : undefined;
  return (pick ?? candidates[candidates.length - 1]!).url;
};

/** DART `hm_url`(`www.lg.com` · `http://www.lgcorp.com/`) → 도메인(`lg.com`). 주소가 아니면 `null` */
export const normalizeHomepageDomain = (raw: string | null | undefined): string | null => {
  const text = raw?.trim();
  if (!text) return null;
  try {
    const host = new URL(/^https?:\/\//i.test(text) ? text : `http://${text}`).hostname.toLowerCase();
    const domain = host.replace(/^www\d*\./, "");
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain) ? domain : null;
  } catch {
    return null;
  }
};

/**
 * 로고 선명도 — 경계에서 색이 **한 픽셀 안에서** 바뀌는 정도(0~1). 4픽셀 폭에 걸친 밝기 차가 큰 자리(경계)마다, 그 안의 가장 큰
 * 1픽셀 차가 차지하는 몫의 중앙값이다. 선명한 로고는 1픽셀에서 거의 다 바뀌고(≈0.7~0.95) 작은 원본을 키운 로고는 여러 픽셀에
 * 번진다(≈0.27~0.44). 2026-10-08 유니버스 51종목 실측에서 두 무리 사이가 비어 있었다(0.44 ↔ 0.70).
 *
 * 단순 축소 · 복원 오차는 쓰지 않는다 — 흰 바탕이 넓은 단순한 로고(효성중공업 "H")를 흐리다고 잘못 봤다
 */
export const krLogoSharpness = (luminance: Uint8Array, width: number, height: number): number | null => {
  const ratios: number[] = [];
  const at = (x: number, y: number) => luminance[y * width + x]!;
  const EDGE = 80;
  for (let y = 0; y < height; y++) {
    for (let x = 2; x < width - 3; x++) {
      const span = Math.abs(at(x + 2, y) - at(x - 2, y));
      if (span < EDGE) continue;
      let step = 0;
      for (let i = -2; i < 2; i++) step = Math.max(step, Math.abs(at(x + i + 1, y) - at(x + i, y)));
      ratios.push(step / span);
    }
  }
  for (let x = 0; x < width; x++) {
    for (let y = 2; y < height - 3; y++) {
      const span = Math.abs(at(x, y + 2) - at(x, y - 2));
      if (span < EDGE) continue;
      let step = 0;
      for (let i = -2; i < 2; i++) step = Math.max(step, Math.abs(at(x, y + i + 1) - at(x, y + i)));
      ratios.push(step / span);
    }
  }
  if (ratios.length === 0) return null;
  ratios.sort((a, b) => a - b);
  return ratios[Math.floor(ratios.length / 2)]!;
};

/** 선명도 하한 — 실측 무리 사이(0.44 ↔ 0.70)의 가운데쯤 */
export const KR_LOGO_MIN_SHARPNESS = 0.6;

/** RGBA → 흰 바탕에 합성한 밝기. 투명 로고의 경계가 흰 화면에서 보이는 모습 그대로 잰다 */
export const toLuminanceOverWhite = (rgba: Uint8Array): Uint8Array => {
  const out = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < out.length; i++) {
    const a = rgba[i * 4 + 3]! / 255;
    const r = rgba[i * 4]! * a + 255 * (1 - a);
    const g = rgba[i * 4 + 1]! * a + 255 * (1 - a);
    const b = rgba[i * 4 + 2]! * a + 255 * (1 - a);
    out[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  }
  return out;
};

/** 로고 이미지 받기(트랜잭션 밖). 없으면(404) `null` */
export interface KrLogoImageProbe {
  fetchRgba(url: string): Promise<{ width: number; height: number; rgba: Uint8Array } | null>;
}

/** 회사 홈페이지(DART 기업개황 `hm_url`) — 종목 코드 → 도메인. 모르면 그 코드는 빠진다 */
export interface KrCompanyHomepageSource {
  homepages(codes: string[]): Promise<Map<string, string | null>>;
}

/**
 * 수정주가 재작성 판정 기준(FR-42) — 저장 종가와 새로 받은 종가가 이만큼 넘게 다르면 다시 쓰인 것.
 * 같은 날 확정 종가는 원 단위로 똑같이 온다. 수정주가 반올림 차이(1원)는 무시한다
 */
const REWRITE_TOLERANCE = 0.001;

export type KrDailyRewrite = { timestamp: Date; stored: number; fresh: number };

/**
 * 겹치는 날의 저장 종가와 새 종가가 어긋나면 **KIS 가 수정주가 이력을 다시 쓴 것**이다(분할 · 병합 · 증자 · 감자
 * 뒤 과거 쪽 전체가 새 기준으로 바뀐다, `FC-REQ-020` FR-10). 저장된 가장 최근 날은 비교하지 않는다 — 장중에 받은
 * 미확정 봉일 수 있다. 어긋난 첫 날을 돌려준다(없으면 `null`).
 */
export const findDailyRewrite = (
  stored: ReadonlyArray<{ timestamp: Date; close: number }>,
  fresh: ReadonlyArray<Candle>,
  newestStored: Date
): KrDailyRewrite | null => {
  const freshByTime = new Map(fresh.map((c) => [c.timestamp.getTime(), c.close]));
  for (const s of stored) {
    if (s.timestamp.getTime() >= newestStored.getTime()) continue;
    const f = freshByTime.get(s.timestamp.getTime());
    if (f === undefined || s.close <= 0) continue;
    if (Math.abs(f - s.close) > Math.max(1, s.close * REWRITE_TOLERANCE)) {
      return { timestamp: s.timestamp, stored: s.close, fresh: f };
    }
  }
  return null;
};
