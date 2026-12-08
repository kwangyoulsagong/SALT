import type { IndicatorSet } from "./Indicators";
import type { UpcomingEventRow } from "./KrMarketSchedule";
import type {
  MarketAssetView,
  MarketOverviewQuery,
  PeriodBaseline,
  SortDirection,
} from "./MarketOverview";
import type { MarketBreadth } from "./MarketSummary";
import type { SentimentLabel } from "./Sentiment";

/**
 * `market` 이 밖에 요구하는 것. Port 선언은 `domain` 이 하고 `infrastructure` 가 구현한다.
 *
 * ## 자산군 타입을 `shared` 의 것으로 쓰지 않는다
 *
 * Shared Kernel 의 `AssetType` 은 `crypto` · `kr_stock` · `us_stock` 인데 **DB enum 은
 * `crypto` · `stock` · `kr_stock` 이다**(`stock` = 미국 주식). 커널 타입을 여기 쓰면 DB 가
 * 거부하는 값(`us_stock`)을 컴파일이 통과시킨다 — 이 컨텍스트는 **DB 가 실제로 아는 값**만 쓴다.
 * `kr_stock` 은 F011 슬라이스 0(`DB-REQ-033`)에서 더했다. 입력 DTO 는 아직 받지 않는다(슬라이스 3).
 */
export type MarketAssetType = "crypto" | "stock" | "kr_stock";

/** 거래소 시세 한 건. 거래소 응답 필드 이름은 여기까지 오지 않는다. */
export interface Quote {
  symbol: string;
  market: string;
  currentPrice: number;
  change24h: number;
  high24h: number;
  low24h: number;
  /** 24시간 체결 **수량** (`acc_trade_volume_24h`). */
  volume24h: number;
  /** 24시간 체결 **대금** (`acc_trade_price_24h`). 심리 점수가 쓰는 것은 이쪽이다. */
  tradeValue24h: number;
  timestamp: Date;
}

/** 차트 응답. 거래소 필드 이름을 프론트 계약으로 옮긴 모양이고 **그대로 내려간다**. */
export interface DailyCandleView {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MinuteCandleView extends Omit<DailyCandleView, "date"> {
  timestamp: string;
}

export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
  timestamp: Date;
}

export type PriceTimeframe = "5m" | "15m" | "1h" | "1d";

export interface MarketListing {
  market: string;
  symbol: string;
  koreanName: string;
  englishName: string;
}

/** 대량 체결 한 건. 금액 기준 필터는 이 Port 의 구현이 아니라 유스케이스가 정한다. */
export interface Trade {
  side: "buy" | "sell";
  price: number;
  volume: number;
  /** 발생 — 거래소 체결 시각(F010 슬라이스 1). */
  tradedAt: Date;
  /** 거래소 체결 id. 같은 체결을 두 번 저장하지 않는 키다. */
  sequentialId: number;
}

/**
 * 체결 이력 페이지 조회 — 대형 체결 수집 전용(F010 슬라이스 1 · `SRV-REQ-024` FR-177).
 *
 * `recentTrades` 는 최근 N건 한 번이라 거래가 많은 종목은 몇 분치만 본다. 이건 `since` 까지 거꾸로
 * 페이지를 넘긴다. `maxPages` 에서 멈추면 `truncated` — 그 사이 체결은 빠진다(수집 간격을 줄일 신호).
 */
export interface TradeHistoryPort {
  tradesSince(
    symbol: string,
    since: Date,
    maxPages: number
  ): Promise<{ trades: Trade[]; truncated: boolean }>;
}

export interface OrderbookPressure {
  bids: number;
  asks: number;
}

/**
 * 거래소 조회 Port.
 *
 * **주문·출금 메서드를 선언하지 않는다.** 선언이 없으면 구현도 호출도 생길 수 없다 —
 * 전 영역 공통 수용 기준("주문을 실행하는 코드 경로가 없다")을 타입으로 못 박는다.
 *
 * > 전부 **트랜잭션 밖에서** 호출한다 (`ddd-application.md` §3).
 */
export interface ExchangeQuotePort {
  currentPrice(symbol: string): Promise<Quote>;
  currentPrices(symbols: string[]): Promise<Quote[]>;
  /**
   * 일봉 · 주봉 · 분봉 셋은 **화면이 기다리는 차트용**이다 — 거래소 한도 줄에서 수집보다 먼저 나간다(`SRV-REQ-256`).
   * 워커 · 수집 · 백필은 `candlesByTimeframe` 을 쓴다(호출처를 시험이 본다).
   */
  dailyCandles(symbol: string, count: number): Promise<DailyCandleView[]>;
  /** 주봉. 모양은 일봉과 같다 — `date` 는 그 주 첫날(KST) */
  weeklyCandles(symbol: string, count: number): Promise<DailyCandleView[]>;
  minuteCandles(
    symbol: string,
    unit: number,
    count: number
  ): Promise<MinuteCandleView[]>;
  /**
   * 최근 `count` 일의 **일별 체결 대금**. 심리 점수의 평균 거래량 분모다.
   *
   * `dailyCandles` 로 대신하지 않는 이유: 차트용 매핑에는 체결 대금 필드가 없고,
   * 있게 만들면 차트 응답 모양이 바뀐다.
   */
  dailyTradeValues(symbol: string, count: number): Promise<number[]>;
  /**
   * 저장용 캔들. `before` 를 주면 **그 시각 이전** 캔들만 — 거래소가 한 번에 200개까지
   * 주므로 더 먼 과거는 이 값을 옮겨 가며 받는다(백필).
   */
  candlesByTimeframe(
    symbol: string,
    timeframe: PriceTimeframe,
    count: number,
    before?: Date
  ): Promise<Candle[]>;
  krwMarkets(): Promise<MarketListing[]>;
  recentTrades(symbol: string, count: number): Promise<Trade[]>;
  orderbookPressure(symbol: string): Promise<OrderbookPressure>;
}

/** Fear & Greed 지수. 실패하면 `null` 이고 심리 점수는 그것 없이 계산된다. */
export interface FearGreedPort {
  current(): Promise<{ value: number; classification: string } | null>;
}

/** 종목 뉴스 — `news` 컨텍스트를 우리 언어로 번역하는 ACL 의 Port. */
export interface SymbolNewsPort {
  recent(symbol: string, limit: number): Promise<SymbolNewsItem[]>;
  /** 제목에 검색어가 든 코인 기사(`since` 뒤 · 최신순) — 검색 모달 뉴스 묶음(`SRV-REQ-055`) */
  searchTitles(q: string, since: Date, limit: number): Promise<TaggedNewsItem[]>;
  /** 한 코인이 붙은 기사들의 태그 목록 — 함께 태그된 코인(곁 칸, `SRV-REQ-055`) */
  tagLists(symbol: string, since: Date, limit: number): Promise<string[][]>;
}

/** 검색 결과 기사 — 태그 · 이미지까지(모달이 그린다) */
export interface TaggedNewsItem extends SymbolNewsItem {
  imageUrl: string | null;
  symbols: string[];
}

export interface SymbolNewsItem {
  id: string;
  title: string;
  summary: string | null;
  url: string;
  source: string;
  sentiment?: string | null;
  publishedAt: Date;
  /** 대표 이미지(목록 카드) — 없으면 null */
  imageUrl?: string | null;
  /** 원천 심볼 태그(측정 태그가 묶음 기사를 거를 때 센다 — F017 단계 6) */
  symbols?: string[];
}

/** 자산 한 줄의 시세. 코치·주문 전 계산이 현재가와 신선도를 본다. */
export interface AssetQuote {
  symbol: string;
  /** 코치의 관찰 구간이 자산군으로 갈린다 — 미보유 주식은 구간을 만들지 않는다(D12). */
  assetType: MarketAssetType;
  /** 해설이 종목을 부르는 이름(C01 — 서버가 해설 사실을 조립한다) */
  koreanName: string;
  currentPrice: number | null;
  change24h: number | null;
  /** 24시간 거래대금(원). 해설 사실의 하나 */
  tradeValue24h: number | null;
  priceUpdatedAt: Date | null;
  /** 오늘 시가 — 국내 주식만(코치 점검 K3 시가 갭, F017 v2 단계 2). 코인은 없다(24시간 시장) */
  openPrice?: number | null;
}

/**
 * 사용자의 보유 종목(수량 > 0) — 보유는 `portfolio` 의 사실이다. `market` 이 `PortfolioHolding` 을 직접 읽지 않고 이 Port 로
 * 받는다(`SRV-REQ-008` FR-83). 구현은 `portfolio` 공개 API 를 감싸는 어댑터
 */
export interface HoldingProbe {
  heldAssets(userId: string): Promise<Array<{ assetType: MarketAssetType; symbol: string }>>;
}

/** 저장된 코인 시세 중 심리 계산 칸(`SRV-REQ-069`) — 단위는 거래소 시세(`Quote`)와 같다 */
export interface SentimentQuote {
  symbol: string;
  currentPrice: number | null;
  change24h: number | null;
  high24h: number | null;
  low24h: number | null;
  tradeValue24h: number | null;
  priceUpdatedAt: Date | null;
}

export interface MarketAssetRepository {
  /** 저장된 시세. 거래소를 부르지 않는다 — 판단용 조회는 DB 값을 쓴다. */
  findQuotes(symbols: string[]): Promise<AssetQuote[]>;
  /** 활성 종목의 24시간 오름 · 내림 · 그대로 수. 시세가 없는 종목은 세지 않는다. */
  breadth(): Promise<MarketBreadth>;
  /** 정해진 심볼의 저장 시세 · 이름 · 로고. 순서는 보장하지 않는다 — 부르는 쪽이 맞춘다. */
  findViews(symbols: string[]): Promise<MarketAssetView[]>;
  findPage(
    query: MarketOverviewQuery
  ): Promise<{ items: MarketAssetView[]; total: number }>;
  /**
   * 조건에 맞는 활성 종목 **전부**. 기간 변동률로 정렬할 때만 쓴다 — 그 값은 DB 컬럼이
   * 아니라서 DB 가 정렬·페이징할 수 없다. 활성 종목이 300개 안쪽이라 가능한 선택이다.
   */
  findAllActive(
    query: Pick<MarketOverviewQuery, "sort" | "order" | "search">
  ): Promise<MarketAssetView[]>;
  /** 활성 심볼. `assetType` 을 주면 그 자산군만. */
  activeSymbols(assetType?: MarketAssetType): Promise<string[]>;
  /** 24시간 거래대금 상위 n 활성 심볼(저장된 값). 대형 체결 수집 범위다. */
  topByTradeValue(assetType: MarketAssetType, n: number): Promise<string[]>;
  /** 활성 종목의 이름(심볼 · 한글명 · 영문명). 시세 열을 읽지 않는다 — 기사 종목 태그 사전(`SRV-REQ-072`) */
  activeNames(assetType: MarketAssetType): Promise<Array<{ symbol: string; koreanName: string; englishName: string }>>;
  /**
   * 심리 계산에 쓰는 저장 시세(`SRV-REQ-069`) — 매분 시세 갱신(`market-price-update`)이 거래소 시세 그대로 쓴 값이라 거래소를
   * 다시 부르지 않는다. 값이 없는 칸은 `null`
   */
  findSentimentQuotes(symbols: string[]): Promise<SentimentQuote[]>;
  /** 가격이 `staleBefore` 보다 오래됐거나 없는 심볼만. 배경 갱신 대상을 좁힌다. */
  symbolsWithStalePrice(
    symbols: string[],
    staleBefore: Date
  ): Promise<string[]>;
  upsertListings(listings: MarketListing[]): Promise<void>;
  markDelistedExcept(symbols: string[]): Promise<void>;
  applyQuotes(quotes: Quote[]): Promise<void>;
}

export interface WatchlistItem {
  id: string;
  userId: string;
  assetType: MarketAssetType;
  symbol: string;
  name: string;
  /**
   * 행에 적힌 시세. **`unknown` 이었다** — Prisma `Decimal` 을 그대로 흘려보내서
   * JSON 에서 `"158000000"` (문자열)로 나갔고, 화면이 숫자로 쓰면 그 자리에서 깨진다.
   * 변환은 어댑터가 한다 (`ddd-infrastructure.md` — DB 모양은 경계에서 끝난다).
   *
   * **없으면 `null` 이다. 0 으로 떨어뜨리지 않는다** — 0 은 "가격이 0원"으로 읽힌다.
   */
  currentPrice: number | null;
  priceChange24h: number | null;
  lastUpdated: Date | null;
  addedAt: Date;
}

/**
 * 관심 목록 한 줄의 화면 계약 (`SRV-REQ-008` FR-33).
 *
 * 행에 적힌 시세와 `market_assets` 의 저장 시세 **둘 중 더 최근 것**을 담는다. 두 값이
 * 따로 갱신되기 때문이다 — 행은 BFF 가 실시간 캐시를 밀어 넣을 때(크립토만), 자산 표는
 * `market` 워커가 주기적으로. 어느 쪽이 최신인지는 호출 시점마다 다르다.
 *
 * `priceUpdatedAt` 을 함께 주는 이유는 **신선도 판정을 부르는 쪽이 하기 때문**이다.
 * BFF 가 실시간 캐시와 대조해 `priceStale` 을 붙인다 (`BFF-REQ-007` FR-42).
 */
export interface WatchlistItemView {
  id: string;
  assetType: MarketAssetType;
  symbol: string;
  name: string;
  currentPrice: number | null;
  priceChange24h: number | null;
  priceUpdatedAt: Date | null;
  /**
   * 크립토만 있다. **주식은 `null`이다** — 로고 URL 은 업비트 CDN 규칙이라
   * `logos/AAPL.png` 는 404 고, 화면에 깨진 이미지가 그대로 나갔다(2026-09-18 실측).
   * 없는 것을 없다고 말하고 **플레이스홀더를 만들지 않는다** — 무엇을 그릴지는 화면이 정한다.
   */
  logoUrl: string | null;
  addedAt: Date;
  /**
   * 보유 종목(수량 > 0) — 늘 추적되므로 화면이 ★ 해제를 막는다(`FE-REQ-011` FR-7). 추적 상한이 꺼진 조립(테스트)에서는 없다
   */
  isHeld?: boolean;
}

export interface WatchlistRepository {
  exists(
    userId: string,
    assetType: MarketAssetType,
    symbol: string
  ): Promise<boolean>;
  /** 이미 있으면(동시 추가로 먼저 들어간 행 포함) 넣지 않고 `null` — 확인과 넣기가 한 문장이다(`SRV-REQ-249`) */
  add(input: {
    userId: string;
    assetType: MarketAssetType;
    symbol: string;
    name: string;
    currentPrice: number | null;
    priceChange24h: number | null;
  }): Promise<WatchlistItem | null>;
  findPage(
    userId: string,
    assetType: MarketAssetType | undefined,
    page: number,
    limit: number,
    /** 이 자산군 행은 빼고 센다 — 국내 키가 꺼져 있을 때 */
    excludeAssetTypes?: MarketAssetType[]
  ): Promise<{ items: WatchlistItem[]; total: number }>;
  /**
   * 한 사용자의 관심 목록 전부(추가 순 최신 먼저). 추적 상한 판정 · 검색의 `isTracked` 가 요청당 **한 번** 읽는다(FR-84).
   * 상한이 10 이라 한 사용자 행이 수십을 넘지 않는다 — 넘으면 그것 자체가 조사할 일이다
   */
  listAll(userId: string): Promise<WatchlistItem[]>;
  /** 남의 항목이면 지우지 않고 `false`. 소유 검사를 왕복 한 번에 끝낸다. */
  removeOwned(userId: string, watchlistId: string): Promise<boolean>;
  distinctSymbols(assetType: MarketAssetType): Promise<string[]>;
  applyPrices(
    prices: Array<{
      symbol: string;
      currentPrice: number;
      priceChange24h: number;
    }>
  ): Promise<number>;
}

export interface SentimentRecord {
  symbol: string;
  sentimentScore: number;
  fearGreedIndex?: number;
  volatility: number;
  volume24h: number;
  priceChange24h: number;
  sentimentLabel: SentimentLabel;
}

export interface StoredSentiment extends SentimentRecord {
  id: string;
  calculatedAt: Date;
}

export interface SentimentForwardReturnQuery {
  /** 심리 점수 구간 폭. 0~100 을 이 폭으로 자르고 마지막 구간이 100 을 포함한다. */
  bucketWidth: number;
  horizonDays: number;
  /** 이 시각 이후의 심리만 표본이다. */
  since: Date;
}

/**
 * 심리 점수 구간 하나의 "그 구간에 있던 날 → `horizonDays` 뒤 수익률" 분포.
 * 수익률은 비율(0.12 = 12%)이다. **과거 분포**다.
 */
export interface SentimentForwardReturn {
  symbol: string;
  /** `floor(score / bucketWidth)`, 100 은 마지막 구간. */
  bucketIndex: number;
  sample: number;
  p25: number;
  median: number;
  p75: number;
  positiveRate: number;
  /** 표본 심리의 첫 · 마지막 시각. */
  windowFrom: Date;
  windowTo: Date;
}

export interface SentimentRepository {
  save(record: SentimentRecord): Promise<StoredSentiment>;
  /** 정기 계산 한 회차를 **한 문장**으로(`SRV-REQ-069`) — 행마다 쓰기를 흩지 않는다. 쓴 행 수 */
  saveMany(records: SentimentRecord[]): Promise<number>;
  findLatest(symbol: string): Promise<StoredSentiment | null>;
  /**
   * 여러 심볼의 최신 심리를 한 번에 — `since` 이후 계산만(`SRV-REQ-069` 신선도). 심볼당 최신 한 행을 인덱스로 집는다
   * (`(symbol, calculated_at)` · `LATERAL … LIMIT 1`) — 이력을 Node 로 옮기지 않는다
   */
  findLatestMany(symbols: string[], since: Date): Promise<StoredSentiment[]>;
  findHistorySince(
    symbol: string,
    since: Date
  ): Promise<
    Array<{ sentimentScore: number; sentimentLabel: string; calculatedAt: Date }>
  >;
  /**
   * 심리 구간별 사후 수익률 분포. **DB 가 집계한다** — 심볼 × 날 표본을 옮겨 오지 않는다.
   * 뒤 종가가 아직 없는 날(최근 `horizonDays`)은 표본이 아니다.
   */
  forwardReturnsByBucket(
    query: SentimentForwardReturnQuery
  ): Promise<SentimentForwardReturn[]>;
}

export interface WhaleTransactionRecord {
  symbol: string;
  transactionType: "buy" | "sell";
  amount: number;
  amountKRW: number;
  exchange: string;
  /** 발생 시각 · 체결 id. 2026-09-29 전 행에는 없다. */
  tradedAt?: Date;
  sequentialId?: number;
}

export interface StoredWhaleTransaction extends WhaleTransactionRecord {
  id: string;
  /** 도착 — 우리가 저장한 시각. */
  detectedAt: Date;
}

export interface WhaleTransactionRepository {
  /** 같은 `(symbol, sequentialId)` 는 건너뛴다. 반환: 새로 쓴 행 수. */
  saveMany(records: WhaleTransactionRecord[]): Promise<number>;
  /** 심볼별 마지막 체결 시각(발생). 없는 심볼은 맵에 없다 — 수집 재시작 지점. */
  latestTradedAt(symbols: string[]): Promise<Map<string, Date>>;
  findRecent(symbol: string, limit: number): Promise<StoredWhaleTransaction[]>;
  /** 여러 심볼의 최근 대량 체결 — `since` 이후 체결(체결 시각이 없으면 감지 시각)만. 합산은 부르는 쪽이 한다. */
  findRecentForSymbols(
    symbols: string[],
    limit: number,
    since: Date
  ): Promise<StoredWhaleTransaction[]>;
}

export interface ClosePoint {
  symbol: string;
  close: number;
  timestamp: Date;
}

export interface ClosePercentiles {
  sample: number;
  /** `fractions` 와 같은 순서. */
  values: number[] | null;
}

/**
 * 밤사이 갭(그날 시가 ÷ 전 봉 종가 − 1)의 분포. `bounds` 밖 비율은 **원천 끊김**(미수정 병합 · 분할)으로 보고
 * 세지 않는다 — 수는 `excluded` 에 남긴다
 */
export interface OvernightGapStats {
  sample: number;
  excluded: number;
  /** 요청한 분위의 갭률. 표본이 없으면 `null` */
  quantile: number | null;
  /** 표본 안 가장 나쁜 갭률 */
  worst: number | null;
}

/** 국내 주식 한 종목의 구간 일간 수익률 요약 — 복권형 판정 재료(F011 `SRV-REQ-040` FR-47) */
export interface DailyReturnProfile {
  symbol: string;
  /** 구간 마지막 종가 */
  lastClose: number;
  /** 센 일간 수익률 수(`bounds` 밖 비율 제외) */
  returns: number;
  /** 일간 로그 수익률 표준편차(표본) */
  volatility: number | null;
  /** 일간 로그 수익률 왜도(모집단 모멘트) */
  skewness: number | null;
}

/**
 * 5분봉 채운 위치(`DB-REQ-044` FR-2) — "이 시각 전의 봉은 거래소에 물어봤다". 규칙은 `policy/priceCatchUp.ts`
 */
export interface PriceFillMarkStore {
  marks(assetType: MarketAssetType, timeframe: PriceTimeframe, symbols: string[]): Promise<Map<string, Date>>;
  /** 앞으로만 옮긴다(뒤로 가는 값은 무시) — 한 문장 */
  advance(
    assetType: MarketAssetType,
    timeframe: PriceTimeframe,
    marks: Array<{ symbol: string; filledThrough: Date }>,
    at: Date
  ): Promise<void>;
}

/** 추적 목록 일별 스냅샷(`DB-REQ-044` FR-1) — 불변 · 하루 한 번. 재실행은 그대로 둔다 */
export interface UniverseSnapshotRow {
  symbol: string;
  assetType: MarketAssetType;
  source: "active_market" | "top_market_cap" | "holding" | "watch";
  rank: number | null;
}
export interface UniverseSnapshotStore {
  /** 새로 쓴 행 수(이미 있던 행은 0) */
  capture(asOfDate: string, rows: UniverseSnapshotRow[], capturedAt: Date): Promise<number>;
  /** `asOfDate` 앞 가장 최근 날의 그 자산군 종목 — 없으면 `null`(유니버스 합류 감지, `SRV-REQ-057` FR-4) */
  latestBefore(assetType: MarketAssetType, asOfDate: string): Promise<string[] | null>;
}

export interface PriceHistoryRepository {
  upsertCandles(
    symbol: string,
    assetType: MarketAssetType,
    timeframe: PriceTimeframe,
    candles: Candle[]
  ): Promise<void>;
  /** 여러 심볼의 종가를 한 번에. 화면·성과 계산이 N+1 을 만들지 않게 하는 자리다. */
  closesSince(symbols: string[], since: Date): Promise<ClosePoint[]>;
  /**
   * 일봉(`1d`) 종가만 — 종목 · 자산군 쌍으로(F006 G절 평가금 흐름). `(symbol, timeframe, timestamp)` 유니크 인덱스를 탄다.
   * `closesSince` 는 주기를 거르지 않아 분봉까지 읽는다 — 1년 구간에 쓰면 봉 표를 훑는다
   */
  dailyClosesSince(
    items: Array<{ symbol: string; assetType: MarketAssetType }>,
    since: Date
  ): Promise<Array<ClosePoint & { assetType: MarketAssetType }>>;
  /**
   * `since` 이후 5분봉 **최고 종가**를 심볼별로.
   *
   * 행을 옮겨 와서 `Math.max` 하지 않는다 — 48시간이면 심볼당 576행이다
   * (`ddd-infrastructure.md` §3).
   */
  highestCloseSince(
    symbols: string[],
    since: Date
  ): Promise<Array<{ symbol: string; close: number }>>;
  /**
   * `at` **이후 첫** 종가 — **주기를 반드시 받는다**(F010 슬라이스 0). 없으면 `null`.
   * 주기 없이 고르면 5분봉과 일봉이 섞이고, 5분봉은 30일 뒤 지워져 같은 표본의 기준가가 나중에 일봉 값으로 바뀐다.
   */
  closeAtOrAfter(symbol: string, at: Date, timeframe: PriceTimeframe): Promise<number | null>;
  /**
   * `at` **이전(같은 시각 포함) 마지막** 종가와 그 봉 시각, `notBefore` 보다 오래된 봉은 없는 것으로 친다.
   * 국내 주식 채점(F011 FR-64) — 만기일이 휴장이면 직전 거래일 종가
   */
  closeAtOrBefore(
    symbol: string,
    at: Date,
    timeframe: PriceTimeframe,
    notBefore: Date
  ): Promise<{ close: number; timestamp: Date } | null>;
  /** 심볼별 봉 수(주기 하나). 국내 주식 코치 해제 조건 — 일봉 120 거래일(F011 FR-62) */
  candleCounts(symbols: string[], timeframe: PriceTimeframe): Promise<Map<string, number>>;
  /** `[from, to]` 5분봉 최고 종가. 구간에 봉이 없으면 `null` — `coach` 결과 태그의 추격 판정(F009 FR-18) */
  highestCloseBetween(symbol: string, from: Date, to: Date): Promise<number | null>;
  /** 심볼별 마지막 종가. */
  latestCloses(symbols: string[]): Promise<ClosePoint[]>;
  /**
   * 한 자산군 · 한 주기 종가를 `since` 부터 시간순으로 — 주기를 반드시 받는다(`closesSince` 는 분봉 · 일봉을 섞는다).
   * `(symbol, timeframe, timestamp)` 유니크 인덱스를 탄다. 시장 요약 스파크라인을 저장 봉으로 그릴 때(`SRV-REQ-256` FR-5)
   */
  timeframeClosesSince(
    symbols: string[],
    assetType: MarketAssetType,
    timeframe: PriceTimeframe,
    since: Date
  ): Promise<ClosePoint[]>;
  /**
   * `since` 이후 한 심볼 · 한 주기 종가의 백분위. **DB 가 계산한다** — 1년 일봉이면
   * 365행, 24시간 5분봉이면 288행을 옮겨 오지 않는다. 행이 없으면 `values` 가 `null`.
   */
  closePercentiles(
    symbol: string,
    timeframe: PriceTimeframe,
    since: Date,
    fractions: number[]
  ): Promise<ClosePercentiles>;
  /** `since` 이후 한 심볼 밤사이 갭 분포 — **DB 가 계산한다**(5년 일봉 약 1,200행을 옮기지 않는다) */
  overnightGapStats(
    symbol: string,
    timeframe: PriceTimeframe,
    since: Date,
    fraction: number,
    bounds: { min: number; max: number }
  ): Promise<OvernightGapStats>;
  /**
   * `[from, to)` 국내 주식 **전 종목** 일봉 수익률 요약 — **DB 가 계산한다**(한 구간 약 30만 행을 옮기지 않는다).
   * 종가 ÷ 전일 종가가 `bounds` 밖이면 원천 끊김이라 세지 않는다. 수익률이 `minReturns` 미만인 종목은 빠진다
   */
  krDailyReturnProfiles(
    from: Date,
    to: Date,
    minReturns: number,
    bounds: { min: number; max: number }
  ): Promise<DailyReturnProfile[]>;
  /**
   * 기간 변동률의 **기준 종가**를 심볼별로. 구간 안에 캔들이 없는 심볼은 결과에 없다.
   * 구간의 **가장 최근** 캔들을 쓴다.
   */
  baselineCloses(
    symbols: string[],
    baseline: PeriodBaseline
  ): Promise<Map<string, number>>;
  /** 심볼별 가장 오래된 캔들 시작 시각. 백필이 어디서부터 이어 받을지 정한다. */
  earliestCandleStarts(timeframe: PriceTimeframe): Promise<Map<string, Date>>;
  /** 지표 계산용 최근 캔들. 최신이 앞이다. */
  recentCandles(
    symbol: string,
    timeframe: string,
    take: number
  ): Promise<Array<Candle & { assetType: MarketAssetType }>>;
  /** `exceptAssetType` 자산군은 그 규칙에서 지우지 않는다 — 국내 주식 일봉은 전망 학습 창이라 2년에 자르지 않는다(SRV-REQ-040 FR-40) */
  purgeOlderThan(retention: Array<{ timeframe: string; interval: string; exceptAssetType?: MarketAssetType }>): Promise<void>;
}

/**
 * 저장된 지표.
 *
 * **`IndicatorSet` 을 상속하지 않는다.** 계산 결과는 항상 숫자지만 DB 컬럼은 nullable
 * 이고, 값이 없는 지표를 0 으로 채우면 "RSI 0"(극단적 과매도)이라는 거짓이 된다.
 * 소비처가 판단할 수 있게 `null` 을 그대로 드러낸다.
 */
export interface StoredIndicator {
  symbol: string;
  timeframe: string;
  timestamp: Date;
  rsi14: number | null;
  ma20: number | null;
  ma50: number | null;
  volumeAvg20: number | null;
}

export interface IndicatorRepository {
  upsert(input: {
    symbol: string;
    assetType: MarketAssetType;
    timeframe: string;
    timestamp: Date;
    indicators: IndicatorSet;
  }): Promise<void>;
  findLatest(symbol: string): Promise<StoredIndicator | null>;
  /**
   * 여러 심볼의 최신 지표. `timeframe` 을 주면 그 주기만 본다.
   *
   * 지표는 `m5` 와 `h1` 두 주기로 저장된다. 주기를 섞어 "최신"을 고르면 같은 심볼이
   * 호출마다 다른 주기의 RSI 를 준다 — 부르는 쪽이 주기를 정하게 열어 둔다.
   */
  findLatestMany(
    symbols: string[],
    timeframe?: string
  ): Promise<StoredIndicator[]>;
}

/**
 * 다가오는 일정 — `forecast.v_upcoming_event`(앞으로 35일 · 지난 하루 포함, `DB-REQ-034` FR-7). 쓰기는 salt-forecast 만.
 * 읽을 수 없으면(예측 스키마 없음) `MarketScheduleUnavailableError`
 */
export interface MarketScheduleReader {
  upcoming(): Promise<UpcomingEventRow[]>;
}

export type { SortDirection };
