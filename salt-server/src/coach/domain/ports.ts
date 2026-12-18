import type Decimal from "decimal.js";

import type {
  BaseRateRow,
  BaseRateTriggerRow,
  TradeCheckMarket,
  TradeCheckSide,
  TradeCheckStatus,
} from "./policy/tradeCheck";
import type { CauseSnapshotRecord } from "./policy/causeSnapshot";
import type { EarningsWindowRow } from "./policy/earningsOutlook";
import type { JudgmentTierRow } from "./policy/judgmentTier";
import type {
  AgentDocumentRow,
  AgentForecastCardRow,
  AgentNeighborRow,
  AgentReactionRow,
  AgentRecentEvent,
  AgentToolFact,
} from "./policy/agentTools";
import type { ScenarioMarket, ShortHorizonCellRow, ShortHorizonPredictionRow } from "./policy/shortHorizon";
import type { MoveAsset, MoveCard, MoveSummaryPromptFact, StoredMoveSummary } from "./policy/moveSummary";

import type {
  BehaviorFinding,
  CloseDistribution,
  CoachGenerationEntry,
  CoachGenerationSource,
  EventCardRow,
  PositioningRow,
  ReactionStatsRow,
  SignalReactionRow,
  GaugeKind,
  GaugeTrackStats,
  JudgmentCase,
  JudgmentGroupStats,
  JudgmentOutcome,
  JudgmentStance,
  JudgmentTrackStats,
  ModeDecisionAction,
  TradePlan,
  TradePlanDraft,
  TradePlanPatch,
  ZoneTimeframe,
  IndicatorTimeframe,
  RecommendationCase,
  AdherenceLabel,
  DailyBar,
  DecisionOutcome,
  DecisionOutcomeDraft,
  MonthlyReview,
  JudgmentLedgerDraft,
  TargetWeightLiveRecord,
  LlmUsage,
  ExplainProvider,
  ExplanationSentence,
  ExplanationLineSection,
} from "./policy";
import type {
  CoachAction,
  CoachArticle,
  CoachAssetType,
  CoachHolding,
  CoachIndicator,
  CoachInsight,
  CoachLedgerEntry,
  CoachMode,
  CoachProfile,
  CoachQuote,
  CoachSymbolArticle,
  CoachSentiment,
  CoachTrade,
  CoachWhaleTransaction,
} from "./model";

/**
 * `coach` 가 밖에 요구하는 것. 선언은 `domain` 이 하고 `infrastructure` 가 구현한다.
 *
 * ## 세 Probe 가 곧 이 컨텍스트의 경계다
 *
 * 원문의 `ai-coach-feature.extractor` · `trade-preflight` · `profit-plan` ·
 * `behavior-analysis` · `signal-performance` 는 **각자 `prisma` 로 남의 테이블
 * (`portfolioHolding` · `technicalIndicator` · `marketAsset` · `priceHistory` ·
 * `newsArticle`)을 직접 뒤졌다.** 그 조회가 여기 Port 세 개(`MarketProbe` ·
 * `PortfolioProbe` · `NewsProbe`)로 모였고, 구현은 `infrastructure` 의 ACL 이
 * 남의 **공개 API** 를 우리 말로 옮긴 것이다 (`ddd-infrastructure.md` §5).
 *
 * `InvestmentInsight` · `UserInvestmentProfile` 두 테이블만 Prisma 로 직접 읽고 쓴다(알림은 S2c 에 이벤트로 — `CoachNotifier`) — 그 셋의 이관 상태는 `infrastructure` 의 각 구현 주석에 있다.
 */

/** 코치 설정 저장. 원문의 `userInvestmentProfile` 이다. */
export interface CoachProfileStore {
  findByUser(userId: string): Promise<CoachProfile | null>;
  /** 없으면 만들고 있으면 준 값만 덮는다. 원문이 `upsert` 였다. */
  upsert(
    userId: string,
    patch: Partial<Omit<CoachProfile, "userId">>
  ): Promise<CoachProfile>;
}

/**
 * 피드백 행의 `dedupeKey` 접두사. 추천 · 점수 재료 조회는 이 접두사의 행을 읽지 않는다 —
 * 피드백도 같은 `ai_coach` 타입에 쌓이기 때문이다(`PrismaCoachInsightStore` `EXCLUDE_FEEDBACK`).
 */
export const FEEDBACK_KEY_PREFIX = "feedback:";

export interface CoachInsightDraft {
  userId: string;
  symbol?: string | null;
  title: string;
  summary: string;
  severity: number;
  confidence: number | null;
  dedupeKey: string;
  payload: Record<string, unknown>;
  /** 이 시각 이후로는 읽지 않는다. `null` 이면 만료가 없다. */
  expiresAt: Date | null;
}

/**
 * 행동 판정(과매매 · 패닉 · 추격) — `AnalyzeTradingBehavior` 가 이 모양이다.
 * **저장하지 않고** 요청 때 센다(FEATURE-009 FR-21 — 알림이 아니라 측정).
 */
export interface BehaviorAnalyzer {
  execute(userId: string, now?: Date): Promise<BehaviorFinding[]>;
}

/**
 * 인사이트 저장·조회.
 *
 * **읽는 것과 쓰는 것의 주인이 다르다.** `ai_coach` · `behavior_analysis` 는 코치가
 * 쓰고, `smart_buy_zone` · `risk_alert` 는 아직 `modules/investment-insight` 의
 * 워커가 쓴다. 그래서 읽기 메서드는 타입을 인자로 받지 않고 **용도별로 이름이 있다** —
 * 무엇을 읽는지가 호출부가 아니라 이 표에 남는다.
 */
export interface CoachInsightStore {
  /** 점수 계산 재료. 사용자 것과 `global` 을 함께, 만료되지 않은 것만. */
  findActiveForScoring(userId: string, limit: number): Promise<CoachInsight[]>;
  /** 가장 최근 코치 판단 1건. */
  findLatestRecommendation(userId: string): Promise<CoachInsight | null>;
  /** `dedupeKey` 로 직전 판단 1건. 판단이 바뀌었는지 비교에 쓴다. */
  findRecommendationByKey(
    userId: string,
    dedupeKey: string
  ): Promise<CoachInsight | null>;
  saveRecommendation(draft: CoachInsightDraft): Promise<CoachInsight>;
  saveFeedback(draft: CoachInsightDraft): Promise<CoachInsight>;
  /** 성적표가 보는 과거 판단. 최신이 앞이다. */
  findRecommendationHistory(
    userId: string,
    symbol: string | undefined,
    limit: number
  ): Promise<CoachInsight[]>;
}

export interface DecisionChangeNotice {
  userId: string;
  symbol: string;
  mode: CoachMode;
  previousAction: string;
  nextAction: string;
}

/**
 * 판단 변화 통보 — **이벤트 하나**(`coach.DecisionChanged`)를 낸다(`SRV-REQ-048` FR-5, 서버 S2c).
 *
 * 알림은 Kotlin notification 서비스가 주인이다. 구현(`OutboxDecisionChangeNotifier`)은 `coach.outbox` 에 행을 쓰고
 * 플랫폼 릴레이가 보낸다. 2시간 억제 · 도메인 설정(기본 꺼짐) · 금액 관문은 **받는 쪽(notification)** 이 건다 —
 * 그래서 이 포트에 "최근에 보냈나" 조회가 없다(남의 표를 읽지 않는다).
 */
export interface CoachNotifier {
  publishDecisionChange(notice: DecisionChangeNotice): Promise<void>;
}

/**
 * `market` 조회 — ACL Port.
 *
 * 전부 **여러 심볼을 한 번에** 받는다. 원문은 심볼마다 조회를 돌리거나(`N+1`)
 * 컨텍스트 밖에서 `prisma.findMany({ distinct })` 를 직접 불렀다.
 */
export interface MarketProbe {
  /** 여러 심볼의 최신 지표 — **주기 필수**(`COACH_INDICATOR_TIMEFRAME`). 주기 없는 "최신"은 호출마다 다른 봉의 RSI 를 준다. */
  latestIndicators(
    symbols: string[],
    timeframe: IndicatorTimeframe
  ): Promise<Map<string, CoachIndicator>>;
  latestSentiments(symbols: string[]): Promise<Map<string, CoachSentiment>>;
  quotes(symbols: string[]): Promise<Map<string, CoachQuote>>;
  recentWhales(
    symbols: string[],
    limit: number
  ): Promise<CoachWhaleTransaction[]>;
  /**
   * `[from, to]` 5분봉 최고 종가 — 결과 태그의 추격 판정(F009 FR-18). 5분봉은 30일만 남는다 —
   * 그보다 오래됐으면 `null`(모름)이다. 0 이 아니다
   */
  highestCloseBetween(symbol: string, from: Date, to: Date): Promise<number | null>;
  /** `since` 이후 5분봉 최고 종가. 추격 매수 판정의 기준선이다. */
  highestCloseSince(
    symbols: string[],
    since: Date
  ): Promise<Map<string, number>>;
  /** `at` 시각 **이후 첫** 종가 — **주기 필수**(`JUDGMENT_PRICE_TIMEFRAME`). 성적표의 기준가다. 없으면 `null`. */
  closeAtOrAfter(symbol: string, at: Date, timeframe: ZoneTimeframe): Promise<number | null>;
  /**
   * `at` **이전(포함) 마지막** 종가와 그 봉 시각. `notBefore` 보다 오래된 봉은 없는 것 — 국내 주식 채점(F011 FR-64,
   * 만기일이 휴장이면 직전 거래일 종가). 없으면 `null`
   */
  closeAtOrBefore(
    symbol: string,
    at: Date,
    timeframe: ZoneTimeframe,
    notBefore: Date
  ): Promise<{ close: number; timestamp: Date } | null>;
  /** 심볼별 일봉 수 — 국내 주식 판단 해제 조건(일봉 120 거래일, F011 FR-62). 없는 심볼은 빠진다 */
  dailyBarCounts(symbols: string[]): Promise<Map<string, number>>;
  latestCloses(symbols: string[]): Promise<Map<string, number>>;
  /**
   * 심리 구간별 30일 뒤 수익률 분포 — 게이지 적중률(B9)의 재료. `market` 이 집계한다.
   * `bucketIndex` 는 `floor(score / bucketWidth)` 이고 코드로 바꾸는 것은 우리 몫이다.
   */
  sentimentForwardReturns(query: {
    bucketWidth: number;
    horizonDays: number;
    since: Date;
  }): Promise<GaugeForwardReturn[]>;
  /** `since` 이후 종가 백분위 — 관찰 구간(D2)의 재료. DB 가 계산한다. */
  closePercentiles(
    symbol: string,
    timeframe: ZoneTimeframe,
    since: Date,
    fractions: number[]
  ): Promise<CloseDistribution>;
  /**
   * `since` 이후 일봉 밤사이 갭(시가 ÷ 전일 종가 − 1) 분포 — 국내 주식 사이즈 계산의 과거 최악 갭(F011 FR-45).
   * `bounds` 밖 비율은 원천 끊김이라 세지 않는다. 표본이 없으면 `quantile` · `worst` 가 `null`
   */
  overnightGapStats(
    symbol: string,
    since: Date,
    fraction: number,
    bounds: { min: number; max: number }
  ): Promise<{ sample: number; excluded: number; quantile: number | null; worst: number | null }>;
  /** 심볼들의 이름 · 로고 — 판단 사례의 종목 표시(F011 슬라이스 7b). 모르는 심볼은 빠진다 */
  assetLabels(symbols: string[]): Promise<Array<{ symbol: string; name: string; logoUrl: string | null }>>;
  /**
   * `[from, to)` 국내 주식 전 종목 일간 수익률 요약 — 복권형 단면(F011 FR-47). `bounds` 밖 비율은 원천 끊김이라 세지
   * 않고, 수익률이 `minReturns` 미만인 종목은 빠진다. 지난 구간은 바뀌지 않아 구현이 캐시해도 된다
   */
  krDailyReturnProfiles(
    from: Date,
    to: Date,
    minReturns: number,
    bounds: { min: number; max: number }
  ): Promise<KrReturnProfile[]>;
}

/** 국내 주식 한 종목의 구간 일간 수익률 요약 */
export interface KrReturnProfile {
  symbol: string;
  lastClose: number;
  returns: number;
  volatility: number | null;
  skewness: number | null;
}

/** `portfolio` 조회 — ACL Port. */
export interface PortfolioProbe {
  /**
   * 보유 전체. `assetType` 을 주면 그 자산군만.
   *
   * **주문 전 계산과 익절 계획은 `crypto` 만 본다** — 원문이 그랬고, 비중 한도와
   * 손절 가격이 다른 자산군과 섞이면 계산의 뜻이 달라진다. 점수·집중도는 반대로
   * 전부 본다(포트폴리오 전체의 쏠림을 보는 것이 목적이다).
   */
  listHoldings(
    userId: string,
    assetType?: CoachAssetType
  ): Promise<CoachHolding[]>;
  /** 한 종목 보유. 자산군을 안 주면 코인 — 국내 주식 종목 판단은 `kr_stock` 을 준다(F011 슬라이스 4) */
  getHolding(userId: string, symbol: string, assetType?: CoachAssetType): Promise<CoachHolding | null>;
  /** `since` 이후 거래. 행동 분석이 본다. */
  listTradesSince(
    userId: string,
    since: Date,
    limit: number
  ): Promise<CoachTrade[]>;
  /**
   * 거래 건수.
   *
   * 행동 코치의 최소 표본(3건) 판정에만 쓴다. 원문은 거래 행 전체를 읽어 세었다
   * (`ddd-infrastructure.md` §3 — 목록으로 집계하지 않는다).
   */
  countTrades(userId: string): Promise<number>;
  /**
   * `since` 이후 거래 — 금액 계산용(월 손익 · 회전율). 기본은 코인만, 리스크 예산 · 사이즈는 코인 + 국내 주식
   * (`assetTypes`, F011 슬라이스 4 — 둘 다 원화라 한 예산에 합친다).
   * `truncated` 가 참이면 `limit` 에 걸려 다 읽지 못했다 — 합을 만들면 거짓이 된다
   */
  listLedgerSince(
    userId: string,
    since: Date,
    limit: number,
    assetTypes?: readonly CoachAssetType[]
  ): Promise<{ entries: CoachLedgerEntry[]; truncated: boolean }>;
  /** 거래 한 건(코인 · 국내 주식). 남의 것이면 `null` — 계획 연결 검사용 */
  findLedgerEntry(userId: string, transactionId: string): Promise<CoachLedgerEntry | null>;
}

export interface CoachArticleQuery {
  symbol: string;
  /** 제목·요약에서 함께 찾을 말. 종목 사전은 `coach` 의 것이다. */
  keywords: string[];
  since: Date;
  limit: number;
}

/** `news` 조회 — ACL Port. */
export interface NewsProbe {
  findArticlesForSentiment(query: CoachArticleQuery): Promise<CoachArticle[]>;
  /** 종목 최신 뉴스 — 해설 사실(C01). 화면의 종목 뉴스와 같은 조회다 */
  recentForSymbol(symbol: string, limit: number): Promise<CoachSymbolArticle[]>;
}

export interface CoachExplanationInput {
  symbol: string;
  koreanName: string;
  mode: CoachMode;
  currentPrice: number;
  change24h: number;
  tradeValue24h: number;
  evidence: Array<{ label: string; value: string }>;
  /**
   * 판단 방향 — 해설 검증기가 문장 극성을 대조한다(F010 슬라이스 6 · `SRV-REQ-025` FR-61).
   * 프롬프트에는 싣지 않는다 — 모델은 "판단" 근거 문장을 이미 본다. 없으면 극성 대조를 건너뛴다
   */
  stance?: JudgmentStance;
  /**
   * 원인 → 근거 → 결과(F017 v4 1f · `SRV-REQ-053` FR-16) — 생성할 때만 싣는다(읽기 · 지문엔 없다: 원인은 소식이 바뀌면 같이 바뀌고
   * 소식 제목은 이미 지문에 있다). 단계 · 문장은 market 의 규칙(`MoveCause.ts`) 그대로 — 모델은 옮겨 말하기만 한다
   */
  cause?: {
    strength: "likely" | "possible" | "none";
    headline: string;
    note: string;
    evidence: Array<{ value: string; compare: string | null; source: string }>;
    result: string;
  };
  /**
   * 회사 사정(F017 v4 2b+ · `SRV-REQ-053` FR-16) — 패널 회사 사정 칸과 같은 조립(`assembleCompanyBrief`)의 앞 몇 줄. 생성할 때만(원인과 같다).
   * 숫자 · 단위는 원문 그대로 — 문장이 인용하면 출처 이름으로 단다. 걸리는 점은 늘 같이 간다(좋은 점만 싣지 않는다)
   */
  company?: { lines: Array<{ text: string; source: string; concern: boolean }> };
  /**
   * 에이전트 도구 사실(O3 · `SRV-REQ-059` · `FC-REQ-023`) — 에이전트가 고른 도구의 결과 줄. 숫자 · 출처 · 시각이 같이 다닌다.
   * 있으면 검증기의 허용 숫자 · 인용 사실표가 된다(제목 줄 `news: true` 의 숫자는 뉴스 칸에서만). 전망 카드 줄은 소유자 전용 숫자다 —
   * 이 칸이 있는 해설은 소유자에게만(`ADR-003`). 생성할 때만(원인 · 회사 사정과 같다)
   */
  tools?: { facts: AgentToolFact[] };
  news?: Array<{
    title: string;
    summary?: string;
    source?: string;
    sentiment?: string;
    /**
     * 인용 출처(FEATURE-008 FR-44) — `http(s)` 주소만 · ISO 시각. **프롬프트에 싣지 않는다**(`explanationPrompt.ts` 가
     * 필드를 골라 쓴다) · 사실 지문(`explanationFactsHash`)에도 넣지 않는다 — 문장이 쓰는 사실이 아니라 화면 링크다
     */
    url?: string;
    publishedAt?: string;
  }>;
}

/**
 * 해설 결과.
 *
 * ## `expectedReturn` 을 뺐다 (2026-09-18)
 *
 * 원문은 모델에게 **예상 수익률 범위**(`lowPercent`·`highPercent`)를 받아 응답에 실었다.
 * 전 영역 공통 수용 기준 4 는 "확신 표현과 목표주가·수익률 예측이 **0건**"이고, 범위로
 * 적어도 예측은 예측이다. 타협 대상이 아니라 타입에서 없앴다 —
 * **필드가 없으면 프롬프트도 소비처도 생길 수 없다.**
 *
 * 대신 `timeframe` 을 남긴다. "언제까지 보는 관점인가"는 예측이 아니라 판단의 전제다.
 */
export interface CoachExplanation {
  modeReasoning: string;
  /** 이 해설이 전제한 관찰 기간. 수익률이 아니라 기간만 말한다. */
  timeframe: string;
  keyDrivers: string[];
  risks: string[];
  newsSummary: string[];
  disclaimer: string;
  generatedAt: string;
  cached: boolean;
  /** 누가 썼나(`SRV-REQ-050` FR-10). 없으면 옛 구현 — 소비처는 `gemini` 로 읽지 않고 모른다로 둔다 */
  provider?: ExplainProvider;
  /** 이 문장을 낸 원장 행(`LlmCallRecord.id`). 캐시 적중이면 `null` — 버린 문장 수를 그 행에 단다(FR-8) */
  callId?: string | null;
}

/**
 * 해설 요청자(`SRV-REQ-050` FR-3). `email` · `client` 로 공급자를 고르고, `geminiAllowed: false` 면
 * Gemini 토큰 상한에 닿았다는 뜻이다 — 로컬 CLI 는 구독이라 토큰 상한을 세지 않는다(FR-9)
 */
export interface ExplainCaller {
  /**
   * **늘 `null` — LLM 으로 가는 사람 기록 0**(서버 S3d 2026-11-12, `SRV-REQ-048` FR-6). LLM 을 부르는 것은 종목마다 도는 배치(해설 스냅샷 ·
   * 오늘 등락 한 줄)뿐이고 입력은 시장 사실이다. 타입을 `null` 로 좁혀 사람 id 를 실으려는 코드가 컴파일에서 깨진다 — 바꾸려면
   * 설정 화면 "AI 로 가는 내 기록" 공개(`FE-REQ-055` FR-7)부터 고친다
   */
  userId: null;
  /** `false` 면 Gemini 토큰 상한에 닿았다 — 로컬 CLI 만(구독이라 토큰을 세지 않는다, FR-9) */
  geminiAllowed?: boolean;
}

/** 저장된 해설 한 벌(`explanation_snapshot`, `DB-REQ-043` FR-1) — 시장 층, 사용자 0 */
export interface ExplanationSnapshotRecord {
  symbol: string;
  mode: CoachMode;
  fingerprint: string;
  action: string;
  source: "llm" | "llm_checked";
  provider: ExplainProvider;
  sentences: ExplanationSentence[];
  verifier: {
    sentences: number;
    dropped: number;
    promptVersion: string;
    verifierVersion: string;
  };
  factsHash: string;
  generatedAt: Date;
}

/**
 * 해설 스냅샷 저장소. 요청 경로는 `find` 만 — 그 지문이 있으면 그것, 없으면 가장 최근 것(이전 단).
 * 행은 불변이다(새 지문 = 새 행, DB 트리거가 UPDATE 를 막는다)
 */
export interface ExplanationSnapshotStore {
  find(symbol: string, mode: CoachMode, fingerprint: string): Promise<ExplanationSnapshotRecord | null>;
  /** 같은 (종목, 모드, 지문)이 이미 있으면 아무것도 하지 않는다 — 두 회차가 겹쳐도 오류 0(ON CONFLICT DO NOTHING) */
  save(record: ExplanationSnapshotRecord): Promise<boolean>;
  /**
   * 종목 · 모드마다 최근 `keep` 벌 + 최근 `historyDays` 일은 KST 날마다 마지막 한 벌을 남기고 지운다(`SRV-REQ-063` FR-3).
   * 한 문장(행마다 지우지 않는다)
   */
  prune(symbol: string, mode: CoachMode, keep: number, historyDays: number): Promise<number>;
  /**
   * 지난 날 해설 — `since` 뒤 KST 날마다 마지막 한 벌, 최신 날 먼저 `limit` 개(`SRV-REQ-063` FR-4). `before` 날(KST, 그날 포함 안 함)
   * 이전만 — 오늘 것은 패널이 이미 보인다. 저장 원문 그대로(다시 만들지 않는다 — 사후 지식이 섞인다)
   */
  listDaily(symbol: string, mode: CoachMode, opts: { since: Date; before: Date; limit: number }): Promise<ExplanationSnapshotRecord[]>;
}

/**
 * 문장 생성 Port (LLM).
 *
 * **숫자는 우리가 주입하고 문장만 받는다** (`ddd-infrastructure.md` §6).
 * 호출이 수 초~수십 초라 **트랜잭션 밖에서만** 부른다 (`ddd-application.md` §3).
 */
/**
 * 해설 스트림 훅(`SRV-REQ-050` FR-13). 문장을 다 만들고 나서가 아니라 **쓰는 동안** 알린다 —
 * 줄 원문은 검사 전이다. 받는 쪽(유스케이스)이 한 줄씩 검사해 통과한 것만 화면으로 보낸다
 */
export interface ExplainHooks {
  /** 공급자가 정해졌다. 로컬 CLI 가 실패해 Gemini 로 내려가면 다시 온다. `streaming` 이면 `onLine` 이 온다 */
  onProvider?(provider: ExplainProvider, streaming: boolean): void;
  /** 한 줄(한 문장) 완성 */
  onLine?(line: { section: ExplanationLineSection; text: string }): void;
}

/**
 * 에이전트 도구가 읽는 예측 계약(`FC-REQ-023` FR-1 · `DB-REQ-045`) — `forecast.v_forecast_card` · `f_agent_neighbors` ·
 * `v_agent_event_reactions` · `f_agent_documents`. 모두 `available_at <= asOf` 행만 · 채점 통과 행만. 사용자 열 0
 */
export interface AgentToolReader {
  forecastCards(symbol: string, asset: "kr" | "crypto", asOf: Date): Promise<AgentForecastCardRow[]>;
  neighbors(entity: string, depth: number, asOf: Date): Promise<AgentNeighborRow[]>;
  /** 이 종목(범위 symbol) · 이 시장(범위 market)에 반응 통계가 있는 사건 종류 */
  eventKinds(symbol: string, asset: "kr" | "crypto"): Promise<string[]>;
  /** 그 종목에 since ~ asOf 사이 실제로 닿은 사건(일정 · 신호) — 반응 도구 메뉴의 문턱(`agentEventMenu`) */
  recentEvents(entity: string, since: Date, asOf: Date): Promise<AgentRecentEvent[]>;
  eventReactions(eventKind: string, symbol: string, asset: "kr" | "crypto"): Promise<AgentReactionRow[]>;
  documents(entity: string, since: Date, asOf: Date, limit: number): Promise<AgentDocumentRow[]>;
}

/** 고르기 한 번에 모델에게 주는 것 — 종목 · 관점 · 지금까지 사실 · 고를 수 있는 대상 · 사건 종류. 개인 금액 필드 0(FR-4) */
export interface AgentPlanRequest {
  koreanName: string;
  entity: string;
  mode: CoachMode;
  /** 판단 · 근거 줄(해설 입력의 근거 그대로 — 시장 층) */
  evidence: Array<{ label: string; value: string }>;
  /** 고를 수 있는 대상 — 이 종목 + 앞 결과의 이웃 종목(id · 이름) */
  entities: Array<{ id: string; name: string }>;
  /** 최근 이 종목에 일어난 사건 종류만(날짜 포함) — 없으면 반응 도구를 고를 수 없다 */
  eventKinds: Array<{ kind: string; label: string }>;
  /** 앞 왕복에서 얻은 사실 줄 */
  found: string[];
  remainingCalls: number;
}

/**
 * 고르기 모델(로컬 CLI → Gemini) — 답은 JSON 원문(`{"calls":[…]}`), 검사는 도메인(`parseAgentPlan` · `acceptAgentCalls`).
 * **트랜잭션 밖에서 호출**(수 초~수십 초). 시도마다 사용량 원장에 `purpose: agent_plan`
 */
export interface AgentPlanner {
  plan(request: AgentPlanRequest, options: { geminiAllowed: boolean }): Promise<string>;
}

export interface CoachExplainer {
  /**
   * `signal` — 요청한 화면이 떠나면 끊는다. 안 끊으면 아무도 안 읽을 LLM 호출이
   * 20초 × 재시도까지 끝까지 돈다(`streaming-sse.md` §4 와 같은 이유).
   *
   * `caller` — 누구의 요청인가. 구현은 **시도마다** `LlmUsageStore` 에 남긴다(재시도도 과금된다).
   */
  explain(
    input: CoachExplanationInput,
    signal?: AbortSignal,
    caller?: ExplainCaller,
    hooks?: ExplainHooks
  ): Promise<CoachExplanation>;
}

/** LLM 시도 한 건 — 프롬프트 · 응답 원문은 담지 않는다(`ddd-infrastructure.md` §6). */
export interface LlmCallRecord {
  /** 없으면 저장소가 만든다. 문장 검사 뒤 버린 수를 이 행에 단다(`markDropped`) */
  id?: string;
  userId: string | null;
  /** 어느 공급자의 시도인가(`SRV-REQ-050` FR-9). 토큰 상한은 `gemini` 만 센다 */
  provider: ExplainProvider;
  /** 어느 기능의 호출인가 — 해설(`coach_explain`) · 오늘 등락 한 줄(`move_summary`, F016 단계 D) · 사실 추출(`fact_extract`, F017 v4 2c) · 에이전트 고르기(`agent_plan`, O3 `SRV-REQ-059`) */
  purpose: "coach_explain" | "move_summary" | "fact_extract" | "agent_plan";
  model: string;
  requestedAt: Date;
  durationMs: number;
  ok: boolean;
  /** 실패 분류(`timeout` · `http_429` · `schema_mismatch` …). 오류 본문이 아니다 */
  errorCode: string | null;
  promptTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
}

/**
 * LLM 사용량 원장(F010 슬라이스 7) — 비용 상한(`llmBudgetVerdict`)의 근거.
 * 캐시 적중은 호출이 아니라 남기지 않는다.
 */
export interface LlmUsageStore {
  record(entry: LlmCallRecord): Promise<void>;
  /** 검사기가 버린 문장 수를 그 시도에 단다(`SRV-REQ-050` FR-8 — 공급자 비교의 근거) */
  markDropped(callId: string, droppedSentences: number): Promise<void>;
  /** `since` 뒤 시도 수(전 공급자) · 토큰 합(`gemini` 만, FR-9) — 전체와 사용자 한 명 */
  /** 지난 창의 서버 전체 시도 수(전 공급자) · Gemini 토큰 — 사용자별 상한은 없다(요청 경로 해설이 사라짐, 2026-11-11) */
  usageSince(since: Date): Promise<LlmUsage>;
}

export interface JudgmentSnapshotDraft {
  symbol: string;
  mode: CoachMode;
  action: ModeDecisionAction;
  signalType: string;
  score: number;
  reasons: string[];
  entryPrice: number;
  judgedAt: Date;
  /** 판단을 낸 규칙(`MODE_DECISION_RULE_VERSION`). 성적표는 현재 버전만 센다. */
  ruleVersion: string;
}

export interface PendingJudgment {
  id: string;
  symbol: string;
  /** 그룹 키 — 자산군 접두로 채점 방식이 갈린다(F011 FR-64) */
  signalType: string;
  mode: CoachMode;
  action: ModeDecisionAction;
  entryPrice: number;
  judgedAt: Date;
}

export interface JudgmentEvaluation {
  id: string;
  exitPrice: number;
  returnRate: number;
  outcome: JudgmentOutcome;
  evaluatedAt: Date;
}

export interface RecommendationSnapshotDraft {
  userId: string;
  symbol: string;
  action: CoachAction;
  signalType: string;
  score: number;
  reasons: string[];
  entryPrice: number;
  judgedAt: Date;
}

export interface PendingRecommendation {
  id: string;
  symbol: string;
  action: CoachAction;
  entryPrice: number;
  judgedAt: Date;
}

/** 성적을 자르는 조건. 둘 다 없으면 이 사용자의 추천 전체다. */
export interface RecommendationFilter {
  signalType?: string;
  symbol?: string;
}

/**
 * 저장 추천 스냅샷 (F010 슬라이스 0). 종목 판단 스냅샷과 같은 모양이고 **사용자 것**이라는 점만 다르다.
 * 성적은 저장소가 SQL 로 모아 준다 — 실측은 `live` 만 센다(`SampleOrigin`).
 */
export interface RecommendationSnapshotStore {
  /** 사용자의 종목 · 행동별 마지막 추천 시각. 키는 `${symbol}:${action}`. */
  lastJudgedAt(userId: string): Promise<Map<string, Date>>;
  /** 같은 `(userId, symbol, action, judgedAt)` 가 있으면 건너뛴다. 썼으면 `true`. */
  saveSnapshot(draft: RecommendationSnapshotDraft): Promise<boolean>;
  /** 관찰 기간이 끝났고 아직 판정이 없는 것. 오래된 것이 앞이다. 사용자 무관(배치). */
  listPending(judgedBefore: Date, limit: number): Promise<PendingRecommendation[]>;
  saveEvaluations(evaluations: JudgmentEvaluation[]): Promise<void>;
  summarize(userId: string, filter: RecommendationFilter): Promise<JudgmentTrackStats>;
  /** 판정이 끝난 최근 사례. `outcome` 을 주면 그 결과만. 최신이 앞이다. */
  recentCases(
    userId: string,
    filter: RecommendationFilter,
    outcome: JudgmentOutcome | null,
    limit: number
  ): Promise<RecommendationCase[]>;
}

/**
 * 예측 원장 (F010 슬라이스 1 · `DB-REQ-017` FR-62). 매일 · 불변 — 쓰기만 있다. 읽는 쪽은 `salt-forecast` 다.
 */
export interface JudgmentLedgerStore {
  /** 그날 이미 발행한 `symbol:mode`. 같은 날 두 번째 회차가 재료를 다시 모으지 않게 한다. */
  publishedOn(asOfDate: Date): Promise<Set<string>>;
  /** 같은 `(symbol, mode, asOfDate)` 는 건너뛴다. 반환: 새로 쓴 행 수. */
  saveEntries(drafts: JudgmentLedgerDraft[]): Promise<number>;
}

/**
 * 종목 판단 스냅샷 (F004 · D11).
 *
 * 성적은 **저장소가 SQL 로 모아 준다**(`summarize`). 표본 행을 전부 읽어 세지 않는다 —
 * 단타는 종목당 하루 1행씩 쌓인다(`ddd-infrastructure.md` §3).
 */
export interface SymbolJudgmentStore {
  /** 종목 · 모드별 마지막 판단 시각. 없는 조합은 맵에 없다. */
  lastJudgedAt(symbols: string[]): Promise<Map<string, Date>>;
  /** 같은 `(symbol, mode, judgedAt)` 가 있으면 건너뛴다 — 워커가 겹쳐 돌아도 한 벌이다. */
  saveSnapshots(drafts: JudgmentSnapshotDraft[]): Promise<number>;
  /**
   * 관찰 기간이 끝났고 아직 판정이 없는 것. 오래된 것이 앞이다.
   * `judgedBefore` 는 모드별이다 — 만기가 안 된 장기 스냅샷이 배치 자리를 차지하지 않게.
   */
  listPending(
    judgedBefore: Record<CoachMode, Date>,
    limit: number
  ): Promise<PendingJudgment[]>;
  saveEvaluations(evaluations: JudgmentEvaluation[]): Promise<void>;
  summarize(signalType: string): Promise<JudgmentTrackStats>;
  /** 최근 사례. 적중과 실패를 **같은 함수 · 같은 상한**으로 뽑는다(B2). */
  recentCases(
    signalType: string,
    outcome: JudgmentOutcome,
    limit: number
  ): Promise<JudgmentCase[]>;
  /**
   * 성적표 — **판정이 끝난 표본 전체를 신호 유형별로** 모은다(`SRV-REQ-024` FR-30 · FR-160).
   *
   * 구간별 표본 수와 사분위수까지 저장소가 센다. 그룹 수가 최대 8개(모드 2 × 판단 4)라
   * 행을 읽어 세도 되겠지만, 표본은 종목 × 기간으로 계속 늘어난다 — 집계를 여기 두면
   * 응답 시간이 표본 수와 무관해진다(`SRV-REQ-027` FR-5).
   */
  scoreboard(): Promise<JudgmentGroupStats[]>;
  /**
   * 그룹마다 최근 적중 · 실패 사례. **한 번에 다 받는다** — 그룹별로 `recentCases` 를
   * 두 번씩 부르면 쿼리가 그룹 수 × 2 가 된다(FR-36).
   */
  recentCasesByGroup(
    limit: number
  ): Promise<Map<string, Record<JudgmentOutcome, JudgmentCase[]>>>;
}

/**
 * 추적 자산 — 관심 종목 ∪ 보유 (감사 문서 D8 · B25).
 *
 * 사용자 구분 없이 **심볼만** 돌려준다. 판단이 사용자와 무관해서 스냅샷도 종목당 한 벌이다.
 */
export interface TrackedAssetProbe {
  listTrackedSymbols(): Promise<string[]>;
}

/**
 * 코치가 사람마다 도는 배치의 대상(서버 S3b 2026-11-12) — 거래가 있는 사람 ∪ 거래 계획 · 결정 결과가 남은 사람.
 * 옛것은 `users` 전체였다. 그 표가 identity 로 가 읽을 수 없고(`DB-REQ-036` 부록 B5), 이 셋 밖의 사람은 세 배치 모두 쓰는 것이 0 이다
 * (월간 복기 `no_ledger` · 리밸런스 보유 0 · 준수 판정 계획 · 결과 0). 계획 · 결과를 더하는 이유: 거래를 다 지운 사람의 남은 결과를 지워야 한다
 */
export interface CoachedUsersReader {
  userIds(): Promise<string[]>;
}

export interface GaugeForwardReturn {
  symbol: string;
  bucketIndex: number;
  sample: number;
  p25: number;
  median: number;
  p75: number;
  positiveRate: number;
  windowFrom: Date;
  windowTo: Date;
}

/**
 * 게이지 적중률 사전 집계 (`GaugeTrackRecord` · `DB-REQ-017` FR-55).
 *
 * 화면은 `find` 한 번만 한다. 분포 계산은 일 1회 워커가 `replace` 로 통째로 다시 쓴다.
 */
export interface GaugeTrackStore {
  /**
   * 한 게이지의 집계를 이 회차 것으로 바꾼다. **이번에 없는 줄은 지운다** — 구간 폭을
   * 바꾸거나 표본이 기간 밖으로 밀려나면 옛 줄이 남지 않게(FR-57).
   */
  replace(
    gauge: GaugeKind,
    records: Omit<GaugeTrackStats, "gauge">[],
    computedAt: Date
  ): Promise<void>;
  find(
    symbol: string,
    gauge: GaugeKind,
    bucketCode: string,
    horizonDays: number
  ): Promise<GaugeTrackStats | null>;
  /**
   * 같은 종목 · 기간의 **모든 구간**을 합친 오른 비율(표본 수 가중). 구간과 무관한 기준이다 —
   * 성적 문구의 "기준 대비"(F009 FR-33). 줄이 없으면 `null`.
   */
  baselinePositiveRate(symbol: string, gauge: GaugeKind, horizonDays: number): Promise<number | null>;
}

/** 지금 시각. 테스트가 시계를 고정할 수 있게 Port 로 둔다. */
/**
 * 코치 추천 생성 기록 (`DB-REQ-017` FR-13 · 14). 쿨다운 판정과 생성 성공률 관측의 근거다.
 *
 * 생성은 비동기라 기록이 둘로 나뉜다 — 받는 순간 `start`(진행 중), 끝나면 `finish`.
 * 받는 순간 남겨야 다음 요청의 쿨다운 판정이 진행 중인 생성을 본다.
 */
export interface CoachGenerationLogStore {
  start(
    userId: string,
    source: CoachGenerationSource,
    requestedAt: Date
  ): Promise<string>;
  finish(
    id: string,
    result: {
      status: "succeeded" | "failed";
      llmSource: "llm" | "rule" | null;
      durationMs: number;
      errorCode: string | null;
    }
  ): Promise<void>;
  recordRejected(userId: string, requestedAt: Date): Promise<void>;
  /** `requestedAt` 이 이 시각보다 앞인 기록을 지운다(보존 — `SRV-REQ-027` FR-24 · `DB-REQ-020` FR-41). 지운 행 수 */
  pruneBefore(before: Date): Promise<number>;
  /** 받아들인(거부 아닌) 마지막 **수동** 요청 시각 */
  lastAcceptedManualAt(userId: string): Promise<Date | null>;
  /** 최신순 */
  recent(userId: string, limit: number): Promise<CoachGenerationEntry[]>;
}

export type Clock = () => Date;

/**
 * 전망 계약 뷰 읽기 — `forecast.v_*` 뷰만(F008 · `salt-forecast/.claude/rules/db-contract.md` §4). `v_forecast_card` 는 2026-11-12 부터 안 읽는다.
 * 쓰기 주인은 `salt-forecast`(Python)이다. 심볼은 코치 모양(`BTC`)이고 번역은 구현이 한다.
 */
export interface ForecastReader {
  /** 앞으로 35일 거시 일정 × 기간별 최신 반응 통계 — `forecast.v_event_card` (FC-REQ-005) */
  eventCards(symbol: string): Promise<EventCardRow[]>;
  /**
   * 국내 종목 다음 실적 공시 — 예상 창 · 확정 일정 한 행(`forecast.v_kr_earnings_window`)과 실적 공시 뒤 반응 기간별 최신
   * (`forecast.v_kr_earnings_reaction`), F008 슬라이스 24 2단계. 코인 · 행 없음이면 `window: null`
   */
  earningsOutlook(symbol: string): Promise<{ window: EarningsWindowRow | null; reactions: ReactionStatsRow[] }>;
  /**
   * 쏠림 신호 — 종목 최신 상태 한 행(`forecast.v_market_signal`)과 신호 뒤 반응 통계(`forecast.v_signal_reaction`),
   * `FC-REQ-007`. 상태가 없으면 `row: null`
   */
  positioning(symbol: string): Promise<{ row: PositioningRow | null; reactions: SignalReactionRow[] }>;
  /**
   * 종목 실현 변동성(연율) — 사이즈 계산의 변동성 타깃(FEATURE-009 FR-5).
   * 원천은 `forecast.v_realized_vol`(`FC-REQ-006`). 막혔거나 오래됐으면 `null` — 0 이 아니다
   */
  realizedVolatility(symbol: string): Promise<RealizedVolatility | null>;
  /**
   * 여러 종목의 실현 변동성 · BTC 베타 — `forecast.v_realized_vol` 한 쿼리(F010 슬라이스 2 · `FC-REQ-010`).
   * 3일 넘게 갱신 안 된 종목은 맵에서 빠진다. 막힌 변동성 · 이력 부족 베타는 `null` — 0 이 아니다
   */
  symbolRisk(symbols: string[]): Promise<Map<string, SymbolRisk>>;
  /**
   * 실현 변동성 원천의 마지막 산출 시각(전 종목 최대 `as_of`, 나이 무관) — 행이 없으면 `null`(F010 슬라이스 7).
   * `symbolRisk` 가 비었을 때 "아직 계산 안 됨"과 "배치가 멈춤"을 가르는 데만 쓴다
   */
  volatilityAsOf(): Promise<Date | null>;
  /**
   * 시장 국면 한 행 — `forecast.v_market_regime`(BTC, `FC-REQ-010`). 없거나 3일 넘었으면 `null`.
   * 게이트 · 이벤트 축소는 salt-forecast 가 사전등록 판정대로 채운 값이다 — 서버는 다시 계산하지 않는다
   */
  marketRegime(): Promise<MarketRegimeState | null>;
  /**
   * 닫힌 일봉 종가(`openTime` ≥ `from`, 시간순) — 준수 판정 · 처분효과 · 보유 대비(F009 슬라이스 4).
   * 원천은 `forecast.v_daily_close`(업비트 일봉, UTC 00:00 = KST 09:00 경계). 여러 종목을 쿼리 한 번에
   */
  dailyCloses(symbols: string[], from: Date, to?: Date): Promise<Map<string, DailyBar[]>>;
  /**
   * core 모델 포트폴리오 라이브 성적 — `forecast.v_target_weight_live`(사전등록 `target-weight@2` [live], `FC-REQ-013`).
   * 등록 목표 하나의 최신 요약 한 행. 첫 리밸런스(2026-10-05) 전이면 `null`
   */
  targetWeightLive(target: number): Promise<TargetWeightLiveRecord | null>;
  /**
   * 업비트 거래 유의 · 주의 표시 — `forecast.v_market_warning`(F010 슬라이스 6 · `FC-REQ-014`). 종목별 최신 스냅샷 한 행.
   * 원천이 "지금 상태"만 주는 공식 API 라 salt-forecast 가 매일 스냅샷을 쌓는다. 3일 넘은 스냅샷은 맵에서 빠진다
   */
  marketWarnings(symbols: string[]): Promise<Map<string, MarketWarningState>>;
}

/**
 * 거래소 표시 한 종목. `warning` = 투자유의(판정 · 추천을 내지 않는다), `cautions` = 켜진 투자주의 종류 코드
 * (`PRICE_FLUCTUATIONS` · `TRADING_VOLUME_SOARING` · `DEPOSIT_AMOUNT_SOARING` · `GLOBAL_PRICE_DIFFERENCES` ·
 * `CONCENTRATION_OF_SMALL_ACCOUNTS`). 문구는 소비처가 코드로 고른다
 */
export interface MarketWarningState {
  warning: boolean;
  cautions: string[];
  fetchedAt: Date;
}

export interface SymbolRisk {
  /** 연율 변동성(0.52 = 52%). 막혔으면 `null` */
  annualized: number | null;
  /**
   * EWMA(λ 0.94) 연율 σ 그 자체 — QLIKE 채점 게이트(`no_skill_vs_baseline`)를 보지 않는다. 이력 부족 · 시세 끊김이면 `null`.
   * 목표 비중 안내(사전등록 `target-weight@1` [protocol] sigma)가 이 값을 쓴다 — 백테스트가 게이트 없이 EWMA 로 돌았다
   */
  ewma: number | null;
  /** 90일 일 로그수익 OLS 기울기(BTC 대비). 표본 60일 미만이면 `null` */
  btcBeta: number | null;
  asOf: Date;
}

export interface MarketRegimeState {
  asOf: Date;
  close: number;
  sma200d: number | null;
  /** BTC 종가 > 200일 이동평균. 이동평균이 없으면 `true`(게이트 없음) */
  trendOpen: boolean;
  /** 2상태 HMM 고변동 상태 확률(forward 필터 — 그날까지 관측만). 적합 전이면 `null` */
  highVolProbability: number | null;
  /** 365일 최고 종가 대비(음수 · 0) */
  drawdown365d: number | null;
  /** 채택 게이트. `null` = 사전등록 판정이 게이트를 채택하지 않았다(`regime-gate@1`) */
  gateKey: string | null;
  gateOpen: boolean;
  /** 다음 24시간 안 이벤트일에 곱할 계수. 1 = 축소 없음 */
  eventFactor: number;
  nextEventKind: string | null;
  nextEventAt: Date | null;
  preregKey: string;
}

export interface RealizedVolatility {
  /** 연율 변동성(0.52 = 52%) */
  annualized: Decimal;
  asOf: Date;
}

/**
 * 거래 계획 저장 — `trade_plans` (FEATURE-009 FR-9 · `DB-REQ-031`).
 * 모든 조회 · 수정이 `userId` 로 좁혀진다 — 남의 계획은 "없다"와 구분되지 않는다.
 */
export interface TradePlanStore {
  create(draft: TradePlanDraft): Promise<TradePlan>;
  findOwned(userId: string, planId: string): Promise<TradePlan | null>;
  /** 최신이 앞. `symbol` 이 없으면 전 종목 */
  listOwned(userId: string, query: { symbol?: string; limit: number }): Promise<TradePlan[]>;
  /**
   * `requireUnlinked` 면 거래 미연결을 **쓰기 조건**으로 건다(검사 · 쓰기 사이 경합 차단).
   * 소유 · 조건에 걸리면 `null`
   */
  update(
    userId: string,
    planId: string,
    patch: TradePlanPatch,
    guard: { requireUnlinked: boolean }
  ): Promise<TradePlan | null>;
  /** "오를 확률"을 적은 계획 전부(Brier 채점, FR-13). 오래된 것이 앞 */
  listForecasted(userId: string, limit: number): Promise<TradePlan[]>;
  /** 거래에 연결된 계획 전부(판정 배치 · 미러). 오래된 것이 앞 */
  listLinked(userId: string, limit: number): Promise<TradePlan[]>;
  /** 배치의 원본 판정을 쓴다. 사용자 수정(`userAdherenceLabel`)은 건드리지 않는다 */
  saveAdherence(
    userId: string,
    judgements: Array<{ planId: string; label: AdherenceLabel | null }>,
    evaluatedAt: Date
  ): Promise<void>;
}

/**
 * 결정 결과 저장 — `decision_outcomes` (FEATURE-009 FR-14 · FR-18 · `DB-REQ-031`).
 * 모든 조회 · 수정이 `userId` 로 좁혀진다.
 */
/**
 * 결과를 가르는 자산군 — 청산 거래(`portfolio_transactions.asset_type`)의 것. 코인 · 국내 주식은 배치 · 미러가 따로 돈다
 * (F011 FR-47). 기본은 코인 — 국내가 생기기 전 소비처(코인 미러 · 월간 복기)의 뜻이 그대로다
 */
export type OutcomeAssetType = "crypto" | "kr_stock";

export interface DecisionOutcomeStore {
  /**
   * 사용자 결과를 이 회차 것으로 맞춘다 — 매도 id 로 덮어쓰고, 이번에 없는 행(지운 매도 · 원가 모르는 매도)은 지운다.
   * **사용자 태그(`userTags` · `userTagsConfirmedAt`)는 덮지 않는다.** 같은 회차를 두 번 돌려도 같은 결과다.
   * 지우는 범위는 `assetType` 청산뿐이다 — 코인 회차가 국내 결과를 지우지 않는다
   */
  replaceForUser(
    userId: string,
    drafts: DecisionOutcomeDraft[],
    computedAt: Date,
    assetType?: OutcomeAssetType
  ): Promise<{ written: number; removed: number }>;
  /** 최신 청산이 앞. `assetType` 청산만(기본 코인) */
  listOwned(userId: string, limit: number, assetType?: OutcomeAssetType): Promise<DecisionOutcome[]>;
  /** 사용자 태그 확정. 남의 것이면 `null` */
  confirmTags(
    userId: string,
    outcomeId: string,
    tags: string[],
    confirmedAt: Date
  ): Promise<DecisionOutcome | null>;
}

/**
 * 월간 복기 저장 — `monthly_reviews` (FEATURE-009 FR-28 · `DB-REQ-031`).
 *
 * 한 사용자 · 한 달에 한 행이고 **만든 뒤 고치지 않는다**(W06). 저장 모양은 JSON 이고 숫자는 문자열이다 —
 * 읽는 쪽이 `StoredMonthlyReview.payload` 를 응답으로 옮긴다. 모든 조회가 `userId` 로 좁혀진다.
 */
export interface MonthlyReviewStore {
  /** `assetType` 이 없으면 코인 — 자산군마다 한 벌이다(F011 FR-48) */
  find(userId: string, month: string, assetType?: OutcomeAssetType): Promise<StoredMonthlyReview | null>;
  /** 저장된 달(최신이 앞) */
  listMonths(userId: string, limit: number, assetType?: OutcomeAssetType): Promise<string[]>;
  /** 이미 있으면 **덮지 않고** 있는 것을 돌려준다 — 배치 · 요청이 겹쳐도 한 벌 */
  saveIfAbsent(
    userId: string,
    review: MonthlyReview,
    generatedAt: Date,
    assetType?: OutcomeAssetType
  ): Promise<StoredMonthlyReview>;
}

/** Decimal → 문자열, Date → ISO 문자열로 굳힌 모양 */
export type Jsonified<T> = T extends Decimal
  ? string
  : T extends Date
    ? string
    : T extends Array<infer U>
      ? Array<Jsonified<U>>
      : T extends object
        ? { [K in keyof T]: Jsonified<T[K]> }
        : T;

export interface StoredMonthlyReview {
  month: string;
  payload: Jsonified<MonthlyReview>;
  generatedAt: Date;
}

/**
 * 조건부 기저율(F017 v2 단계 2 · `SRV-REQ-053` FR-4) — 예측 뷰 `forecast.v_base_rate` · `v_base_rate_trigger` 읽기.
 * 뷰가 없는 DB 면 던진다 — 유스케이스가 `no_condition`(not_covered)으로 받는다
 */
export interface BaseRateReader {
  /**
   * 시장의 조건 · 지평 행 전부(평소 ALL 포함) — 시장마다 20행 안쪽.
   * `key` 기본 `base-rate@1`(하루). 장중은 `INTRADAY_BASE_RATE_KEY`(시간 — 행마다 `horizonUnit`)
   */
  stats(market: TradeCheckMarket, key?: string): Promise<BaseRateRow[]>;
  /** 한 종목의 최신 실행 문턱. 코치 심볼(`BTC` · `005930`)로 묻는다 */
  triggers(symbol: string, market: TradeCheckMarket, key?: string): Promise<BaseRateTriggerRow[]>;
}

/**
 * 판단 라벨 등급(F017 v2 단계 4 · `SRV-REQ-053` FR-7) — 예측 뷰 `forecast.v_judgment_tier` 읽기. 칸(시장 × 모드) 4행.
 * 뷰가 없거나 실패하면 던진다 — 유스케이스가 참고로 받는다(판단은 그대로)
 */
export interface JudgmentTierReader {
  latest(): Promise<JudgmentTierRow[]>;
}

/**
 * 단타 방향 확률(F017 v2 단계 5 · `SRV-REQ-053` FR-5) — 예측 뷰 `forecast.v_short_horizon_cell` · `v_short_horizon_card` 읽기.
 * 요청 경로는 저장값만 — 시험 · 예측 계산 0. 뷰가 없거나 실패하면 던진다 — 유스케이스가 `not_tested` 로 받는다
 */
export interface ShortHorizonReader {
  /** 시장의 칸(지평 셋) 최신 시험 */
  cells(market: ScenarioMarket): Promise<ShortHorizonCellRow[]>;
  /** 한 종목의 지평별 최신 예측. 코치 심볼(`BTC` · `005930`)로 묻는다 */
  predictions(symbol: string, market: ScenarioMarket): Promise<ShortHorizonPredictionRow[]>;
}

/** 점검 원장 한 줄 — 사용자 열 0(종목 · 조건 · 기준 봉 단위). 같은 줄이면 처음 것만 남는다(나중 채점은 첫 점검 가격 기준) */
export interface TradeCheckRecord {
  symbol: string;
  market: TradeCheckMarket;
  side: TradeCheckSide;
  /** 조건 없음은 'NONE' — 유일 키에 NULL 을 넣으면 중복이 막히지 않는다 */
  conditionId: string;
  horizon: number;
  refAt: Date;
  preregKey: string;
  status: TradeCheckStatus;
  upRate: number | null;
  sampleEff: number | null;
  priceAtCheck: number | null;
  checkedAt: Date;
}

export interface TradeCheckLedger {
  /** `ON CONFLICT DO NOTHING` — 요청 경로의 쓰기 한 문장 */
  record(entry: TradeCheckRecord): Promise<void>;
}

// ==================== 오늘 등락 한 줄(③ — F016 단계 D · `SRV-REQ-052`) ====================

/** market 의 "오늘 왜 움직였나" 카드(① · ②)를 coach 말로 — ACL(`MoveCardAdapter`). 없는 종목 · 꺼진 국내면 `null` */
export interface MoveCardReader {
  card(asset: MoveAsset, symbol: string): Promise<MoveCard | null>;
}

/**
 * 한 장 패널의 원인 칸(F017 v4 1d · `SRV-REQ-053` FR-11 · 13) — market 의 원인 → 근거 → 결과를 coach 말로(ACL `MoveCauseAdapter`).
 * 저장값만 읽는다(외부 호출 · LLM 0). 없는 종목 · 꺼진 국내면 `null`
 */
export interface MoveCauseReader {
  cause(asset: MoveAsset, symbol: string): Promise<PanelMoveCause | null>;
}

/** 패널 칸 채움 실측 한 행(OPS-004) — 종목 × 칸 × 단 */
export interface PanelCellCheckRow {
  market: "crypto" | "kr";
  symbol: string;
  cellKey: string;
  /** `none` = 회사 사정 칸의 원천 없음(결함 아님, `SRV-REQ-261`) */
  tier: "now" | "usual" | "longer" | "defect" | "none";
  stale: boolean;
  newSymbol: boolean;
}

/**
 * 패널 칸 채움 실측의 대상(OPS-004 FR-3) — 사람이 패널을 열 수 있는 종목: 화면 시세 목록(코인 거래대금 상위 100) ∪ 관심 · 보유 ∪
 * 국내 유니버스. 배치들이 쓰는 추적 종목(`TrackedAssetProbe` — 관심 · 보유 · 국내)보다 넓다
 */
export interface PanelUniverseProbe {
  symbols(): Promise<string[]>;
}

/** 패널 칸 채움 실측 저장소(`panel_cell_check`) — 시장 층 · 사용자 열 0 */
export interface PanelCellCheckStore {
  /** 마지막 회차의 종목 — 새 종목(지난 회차에 없던) 판정 */
  latestRunSymbols(): Promise<Set<string>>;
  /** 한 회차를 한 문장으로(행마다 쓰지 않는다 — `noParallelRowWrites`) */
  saveRun(runAt: Date, rows: readonly PanelCellCheckRow[]): Promise<number>;
  /** 보관 기간 밖 회차를 지운다 */
  pruneBefore(before: Date): Promise<number>;
}

/** 원인 스냅샷 재료 — 원인 칸과 같은 유스케이스(`whyMovedCard` `cause: true`)에 분해까지. 없는 종목 · 카드 없음은 null */
export interface CauseSnapshotReader {
  snapshot(asset: MoveAsset, symbol: string): Promise<{
    split: { market: number; sector: number | null; idio: number; method: string } | null;
    cause: PanelMoveCause;
  } | null>;
}

/** 원인 스냅샷 저장소(`cause_snapshot` — F017 v4 5a · `DB-REQ-043` FR-8). 덧붙이기만 — 같은 지문은 행이 늘지 않는다 */
export interface CauseSnapshotStore {
  /** 새로 들어간 행 수 */
  saveMany(rows: readonly CauseSnapshotRecord[]): Promise<number>;
}

/** 원인 칸 — 문장 · 단계는 market 이 정한 값 그대로. 단계 이름(가장 유력 · 가능성)은 화면이 붙인다 */
export interface PanelMoveCause {
  causes: Array<{
    kind: string;
    strength: "likely" | "possible" | "none";
    headline: string;
    note: string;
    factId: string | null;
    at: string | null;
    evidence: Array<{ kind: string; value: string; compare: string | null; gloss: string | null; source: string; at: string | null; supports: boolean }>;
  }>;
  result: { changeRate: number; text: string; past: string | null };
}

/** 시도 한 건 — 실패도 남긴다(같은 지문 LLM 1회 · 하루 상한 · 품질 감사). 원문 0 */
export interface MoveSummaryRecord extends StoredMoveSummary {
  asset: MoveAsset;
  symbol: string;
  date: string;
  factCount: number;
  rejections: string[];
  provider: ExplainProvider;
  model: string | null;
  promptVersion: string;
  verifierVersion: string;
}

export interface MoveSummaryStore {
  /** 지금 지문의 시도 · 그날 최근 성공본 · 그날 시도 수 — 한 번에(인덱스 하나) */
  day(asset: MoveAsset, symbol: string, date: string, fingerprint: string): Promise<{
    current: StoredMoveSummary | null;
    latestOk: StoredMoveSummary | null;
    attempts: number;
  }>;
  /** 같은 (자산, 종목, 거래일, 지문)이 있으면 아무것도 하지 않는다(ON CONFLICT DO NOTHING) */
  save(record: MoveSummaryRecord): Promise<boolean>;
}

/** LLM 에 넘기는 것 — 번호 붙은 사실과 분해 모양(숫자 0 — 문장에 분해 숫자를 넣지 않는다) */
export interface MoveSummaryPrompt {
  asset: MoveAsset;
  name: string;
  direction: "up" | "down";
  /** 몫 중 무엇이 큰가 — 숫자 대신 말로(문장이 숫자를 옮기지 않게) */
  dominant: "idio" | "market" | "sector";
  facts: MoveSummaryPromptFact[];
}

/**
 * 한 줄 생성 Port (LLM) — **트랜잭션 밖에서만**. 로컬 CLI → Gemini 라우팅은 구현이 한다(`SRV-REQ-050`).
 * 문장 원문만 돌려준다 — 검사는 유스케이스가 `verifyMoveSummary` 로
 */
export interface MoveSummaryWriter {
  write(prompt: MoveSummaryPrompt, options: { geminiAllowed: boolean }): Promise<{ text: string; provider: ExplainProvider; model: string | null }>;
}

// ── 사실 추출(F017 v4 2c · `SRV-REQ-053` FR-14 · `DB-REQ-043` FR-9) ────────────────────────────────

/** 추출할 본문 한 건 — `news` 공개 API 의 AI 경로 본문을 우리 모양으로(포털 본문은 이 길에 없다) */
export interface FactSourceBody {
  key: string;
  market: "kr" | "coin";
  title: string;
  publishedAt: Date;
  /** 우리가 본문을 받은 시각 = 사실의 `available_at` */
  fetchedAt: Date;
  symbols: string[];
  url: string;
  sourceName: string;
  paragraphs: string[];
  /** 원천 — 공시(`dart`)면 사실의 `source_kind = disclosure`. 프로젝트 공식 원천(`official`, `SRV-REQ-264`)은 기사와 같이 `article` */
  via: "rss_direct" | "dart" | "coin_rss" | "outlet_list" | "official";
}

export interface FactSourceReader {
  pending(limit: number): Promise<FactSourceBody[]>;
  mark(key: string, outcome: "done" | "failed", at: Date): Promise<void>;
  /** 제목 → 사건 종류(예측 사전) — 제목 순서 그대로 */
  kindsOf(market: "kr" | "coin", origin: "news" | "disclosure", items: ReadonlyArray<{ title: string; codes: number }>): Promise<string[]>;
}

/** 사실 추출 LLM — 원문을 읽고 JSON 배열 글자를 돌려준다(검사는 도메인 `checkExtractedFacts`). 트랜잭션 밖에서만 */
export interface FactExtractor {
  extract(input: { title: string; source: string }, options: { geminiAllowed: boolean }): Promise<{ output: string; provider: ExplainProvider; model: string }>;
}

export interface ExtractedFactRow {
  sourceKind: "article" | "disclosure";
  sourceKey: string;
  symbols: string[];
  who: string;
  what: string;
  amount: string | null;
  unit: string | null;
  comparedTo: string | null;
  whenText: string | null;
  eventKind: string;
  publishedAt: Date;
  availableAt: Date;
  sourceUrl: string;
  sourceName: string;
  extractorVersion: string;
}

export interface ExtractedFactStore {
  /** 같은 (원천, 원문 키, 무엇)은 한 행(upsert). 다시 추출한 원문 키는 이번에 안 나온 옛 사실을 지운다(2026-11-17 DART 다시 받기). 넣은 · 바꾼 수 */
  saveMany(rows: ExtractedFactRow[], at: Date): Promise<number>;
}

/** 회사 사정 재료(F017 v4 2d) — 한 종목의 추출 사실(`extracted_fact`), `since` 뒤 · 알게 된 시각 최신순 · `limit` 건 */
export interface CompanyFactReader {
  recent(symbol: string, since: Date, limit: number): Promise<import("./policy/companyBrief").CompanyFact[]>;
}

/** 회사 사정 재료 둘째(F017 v4 2b+) — DART 공시 목록 자체를 사실로(LLM 0). `news` 공개 API · 사건 종류는 `market` 공시 규칙 */
export interface CompanyFilingReader {
  recent(code: string, since: Date, limit: number): Promise<import("./policy/companyBrief").CompanyFact[]>;
}

/**
 * 회사 사정 원천 유무(`SRV-REQ-261`) — `since` 뒤 **쓸 수 있는 원천**(켜진 매체 제목 · DART 공시)이 하나라도 있는 종목. `news` 공개 API ·
 * 여러 종목을 한 번에(쿼리 수는 종목 수와 무관). 사실이 없을 때 결함(원천은 있는데 못 뽑음) · 소식 없음(원천 0)을 가른다
 */
export interface CompanySourceProbe {
  withAllowedSource(symbols: readonly string[], since: Date): Promise<Set<string>>;
}


// ─── 코치 대화(F006 C절 · `SRV-REQ-028` FR-1~10 · `DB-REQ-021` · `DB-REQ-022`) ───

export type CoachMessageRole = "user" | "assistant";
export type CoachMessageStatus = "streaming" | "complete" | "failed";

export interface CoachMessageRecord {
  id: string;
  conversationId: string;
  role: CoachMessageRole;
  content: string;
  /** 답 행에만 */
  intent: import("./policy/coachConversation").CoachQuestionIntent | null;
  status: CoachMessageStatus;
  explanationSource: "rule" | "llm" | null;
  links: import("./policy/coachConversation").CoachAnswer["links"];
  gaps: import("./policy/coachConversation").CoachAnswerGap[];
  errorCode: string | null;
  /**
   * 답에 붙은 저장 추천 카드 — 게이트를 지난 완성 객체의 사본(`DB-REQ-022` FR-10~14). 모양은 응용층의 카드 조립이 정하고
   * 도메인은 열어 보지 않는다(문장은 `RecommendationCardFacts` 로 고른다)
   */
  card: Record<string, unknown> | null;
  createdAt: Date;
}

export interface CoachConversationRecord {
  id: string;
  title: string | null;
  messageCount: number;
  lastMessageAt: Date;
  createdAt: Date;
}

export interface CoachConversationStore {
  /**
   * 질문 한 줄 + 답 자리(`streaming`) 한 줄을 한 번에 — 메시지 수 · 마지막 시각도 같은 쓰기(`DB-REQ-022` FR-30 · 31).
   * `conversationId` 가 있는데 이 사람 것이 아니면 `null`(없는 것과 같다 — 남의 대화 존재를 알리지 않는다)
   */
  ask(input: {
    userId: string;
    conversationId: string | null;
    title: string;
    question: string;
    at: Date;
  }): Promise<{ conversationId: string; questionId: string; answerId: string } | null>;
  /** 이 사람 메시지만 — 남의 것이면 `null` */
  findMessage(userId: string, messageId: string): Promise<CoachMessageRecord | null>;
  /** 그 답의 질문(같은 대화 · 바로 앞 사용자 줄) */
  findQuestionFor(answer: CoachMessageRecord): Promise<CoachMessageRecord | null>;
  /** `streaming` 일 때만 채운다 — 두 스트림이 겹치면 먼저 쓴 쪽 하나(`SRV-REQ-028` FR-3 · 4). 바뀌었으면 true */
  completeAnswer(
    messageId: string,
    answer: Pick<CoachMessageRecord, "content" | "intent" | "links" | "gaps" | "card"> & {
      explanationSource: "rule" | "llm";
      /** 카드가 복사해 온 추천 행(`DB-REQ-021` FR-5) — 카드가 없으면 `null` */
      insightId: string | null;
    }
  ): Promise<boolean>;
  /** `streaming` 일 때만 실패로 — 실패한 답도 대화에 남는다(`DB-REQ-022` FR-23 · 24) */
  failAnswer(messageId: string, errorCode: string): Promise<void>;
  /** 오래 `streaming` 인 답을 실패로(재기동 · 60초 — `SRV-REQ-028` FR-7 · 8). 바꾼 수 */
  failStale(olderThan: Date): Promise<number>;
  /** 최근 대화가 앞 — 커서는 앞 쪽 마지막 대화 id */
  listConversations(userId: string, limit: number, cursor: string | null): Promise<CoachConversationRecord[]>;
  /** 최신 메시지가 앞(역순 커서 — `SRV-REQ-029` FR-28). 남의 대화면 `null` */
  listMessages(userId: string, conversationId: string, limit: number, cursor: string | null): Promise<CoachMessageRecord[] | null>;
  /** 사용자가 지울 때만(`SRV-REQ-029` FR-29). 지웠으면 true */
  deleteConversation(userId: string, conversationId: string): Promise<boolean>;
  /** 이 사람의 질문 시각, 최신이 앞 · 최대 `limit` 개(보관 한도 경계 — `coachHistoryCutoff`) */
  recentQuestionTimes(userId: string, limit: number): Promise<Date[]>;
  /**
   * 보관 한도 — `before` 보다 앞인 이 사람 메시지를 지운다(`streaming` 은 남긴다). 메시지가 0 이 된 대화도 지우고 남은 대화의 메시지 수를
   * 다시 센다(`SRV-REQ-028` FR-30). 지운 메시지 수
   */
  deleteHistoryBefore(userId: string, before: Date): Promise<number>;
}
