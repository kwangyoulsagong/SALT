---
id: SRV-REQ-025
feature: F004
area: srv
kind: API
title: "코치 > F004 AI 코치 추천 API 정의 · 연동 — 기존 5경로 확장 · 렌더 게이트 필드"
priority: critical
labels: [API 정의, API 연동, 코치, api, rest, contract, coach, render-gate]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F004 AI 코치 추천의 REST 계약을 정의한다. 기존 경로를 유지하고 필드를 더하며, 새 경로 3개와 응답 계약(`CoachDetailResult` · `SymbolCoachResult` · `ExplainResult`)을 다룬다.

새 엔드포인트는 적다. 핵심은 저장 추천 응답의 렌더 게이트 필드(`renderable` · `blockedReason`)와 3종 세트(`signalTrackRecord` · `failureCases`), 그리고 종목 판단 응답의 꼬리표 `caveats[]` 다. 종목 판단은 숨기지 않는다. 판단 · 관측 · 성적 · 실패사례는 늘 나가고 막힘 대신 꼬리표가 붙는다(`FEATURE-017` v2 · `ADR-010` v2).

---

## API Specs

### 기존 경로 (필드 추가)

| Method | Path | 추가 필드 |
|---|---|---|
| GET | `/api/ai-coach` (`?symbol&mode&preview`) | `renderable` · `blockedReason` · `signalTrackRecord` · `failureCases` · `scoreNote` · `excluded[]` · `staleHours`. 종목 경로(`symbol` 있음)는 아래 `SymbolCoachResult` — 모드별 3종 · `caveats[]` · `zone` · `gaugeTrackRecords` · `validity`, `confidence` 제거 |
| POST | `/api/ai-coach/generate` | 쿨다운 429 + `retryAfterSeconds` |
| GET/PATCH | `/api/ai-coach/profile` | `defaultMode` · `notificationLevel` 실제 영속화(`unsupportedPersistedFields` 제거) |
| POST | `/api/ai-coach/feedback` | `reasonCode` 4종 |
| POST | `/api/ai-coach/explain` | 인증 + rate limit(`aiCoach.routes.ts` 에 `authMiddleware` + `rateLimit`, 2026-09-22). 3종 동봉 · `newsSummary` ≤ 5 · 예상 수익 없음. 판단과 무관하게 4단 대체로 늘 나간다(`FEATURE-017` v2) |
| GET | `/api/profit-plan` | `gapFromCurrent` · 3자산군 지원 |
| GET | `/api/signal-performance` | `?groupBy=signalType` · `lowSample` · `returnDistribution`(B17) |
| POST | `/api/trade-preflight` | 요청 `stopLossRate?` · 응답 `maxLossOfTotalRate` 추가(B1). 게이트 · 차단 · 주문 필드는 추가하지 않는다 |
| GET | `/api/behavior-coach` | `factCode` + `params` 추가(기존 필드 유지) |

### 신규 경로

| Method | Path | 용도 |
|---|---|---|
| GET | `/api/coach/detail` | 코치 상세 조립(추천 + 성적표 + 실패이력 + 익절 + 행동기록 + 후보) |
| GET | `/api/coach/scoreboard` | 신호 유형별 성적표 표 |
| GET | `/api/coach/generation-status` | 마지막 생성 시각 · 쿨다운 남은 시간 |

### GET /api/coach/detail

- 코치 상세 조립. 저장 추천 게이트 결과를 `renderable` · `blockedReason` 으로 항상 싣는다.

#### Response — 200

```ts
type CoachDetailResult = {
  generatedAt: string | null;
  staleHours: number | null;
  regime: string | null;                  // market.regime

  recommendation: {
    action: 'buy' | 'sell' | 'hold' | 'rebalance';
    symbol: string;
    assetType: 'crypto' | 'us_stock';     // kr_stock 은 제외된다
    score: number;                        // 0~100
    scoreNote: string;                    // "점수는 확률이 아닙니다"

    renderable: boolean;                  // 3종 세트 게이트 결과
    blockedReason: 'reasons_missing' | 'signal_track_record_missing' | 'failure_cases_missing' | null;

    reasons: Array<{ type: string; message: string; value?: number | string | null }>;
    topFactors: Array<{ key: string; score: number; message: string }>;

    signalTrackRecord: {
      signalType: string; sample: number; winRate: number | null;     // 표본 0 이면 null
      avgReturn: number | null; worstObservedReturn: number | null; lowSample: boolean;
    } | null;

    failureCases: Array<{ date: string; event: string; outcome: string }>;

    explanation: { text: string; source: 'llm' | 'rule' };
  } | null;

  risks: Array<{ type: string; symbol?: string; message: string; severity: number }>;
  candidates: Array<{ action: string; symbol: string; score: number; reasons: string[] }>;   // 상위 3

  exitPlans: Array<{
    symbol: string; assetType: string; currentPrice: number;
    stopLoss: { price: number; priceGap: number };
    firstTakeProfit: { price: number; priceGap: number };
    trendHold: { conditionCode: string };
  }>;

  behaviorFacts: Array<{ factCode: string; params: Record<string, string | number>; amountKrw: number | null }>;

  excluded: Array<{ assetType: 'kr_stock'; reasonCode: string }>;
  disclaimer: string;
};
```

| 필드 | 설명 |
|---|---|
| `signalTrackRecord` | 매핑 자체가 없으면 `null`. `winRate` · `avgReturn` · `worstObservedReturn` 은 nullable(표본 0 과 매핑 없음 구분) |
| `candidates[].reasons` | 저장되지 않아 `[]` |
| `excluded[].reasonCode` | `insufficient_history` · `symbol_judgment_only` + `progress`(`COACH_EXCLUDED` 상수 → `coachExclusions`) |
| `trendHold.conditionCode` | 코드. 문구는 프론트 |
| `behaviorFacts` | `factCode` + `params`. 완성된 문장을 주지 않는다 |

### GET /api/ai-coach (종목 경로)

- 쿼리 `?symbol&mode&preview`. `GetCoachRecommendation` 이 `symbol` 유무로 분기한다(기존 동작).
- BFF `/api/app/ai-coach/preview` · `/detail` 이 이 경로를 부른다.
- 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` D2 · D3 · B1 · B3 · B9 · B10 · B17 · B18.

#### Response — 200

```ts
type ModeJudgment = {
  action: 'review_short_opportunity' | 'review_accumulation' | 'wait' | 'avoid';
  label: string;                 // 서버 중립 라벨 (SRV-REQ-024 FR-101)
  score: number;                 // 0~100
  scoreNote: string;             // "점수는 확률이 아닙니다"
  validity: { code: 'scalp_24h' | 'long_term_30d' };   // 유효시간 — 서버 단일 표기 = 채점 기간(FR-56)
  riskLevel: 'medium' | 'high';
  headline: string;
  reasons: string[];
  risks: string[];
  // confidence — 없다 (D3)
};

type Zone =
  | { kind: 'held_rule'; notPrediction: true; currentPrice: number;
      stages: Array<{ key: 'protect_loss' | 'first_profit' | 'trend_hold'; price: number; priceGap: number; ratio: number }>;
      status: 'take_profit_review' | 'stop_loss_review' | 'raise_stop_review' | 'hold_plan' }
  | { kind: 'observation'; notPrediction: true; currentPrice: number;
      lower: number; mid: number; upper: number;
      priceGap: { lower: number; mid: number; upper: number };   // 호가 통화 금액 · % 없음 (D13)
      ruleCode: string; lookback: { timeframe: 'm5' | 'd1'; days: number }; sample: number }
  | { kind: 'unavailable'; reasonCode: 'out_of_scope' | 'excluded_asset' | 'insufficient_price_history' };

type ModeCoachView = {
  judgment: ModeJudgment;
  caveats: Array<{ reason: 'mode_not_open' | 'insufficient_history' | 'exchange_warning' | 'stale_inputs'
    | 'inputs_missing' | 'insufficient_sample' | 'failure_cases_missing' | 'track_record_unavailable'; /* ...사실 */ }>;
  // 판단 · 3종은 늘 실린다(비면 과거 검산으로 채움). 막힘 상태 없음 (FEATURE-017 v2 · ADR-010 v2)
  trackRecord: { signalType: string; sample: number; winRate: number | null; avgReturn: number | null;
                 worstObservedReturn: number | null; lowSample: boolean } | null;
  failureCases: Array<{ date: string; event: string; outcome: string }>;
  zone: Zone;
};

type SymbolCoachResult = {
  symbol: string;
  assetType: 'crypto' | 'us_stock' | 'kr_stock';
  mode: 'scalp' | 'long_term';            // 요청 모드 (없으면 profile.defaultMode → scalp)
  modes: { scalp: ModeCoachView; longTerm: ModeCoachView };
  gaugeTrackRecords: Array<{
    gauge: 'sentiment' | 'smart_money'; bucketCode: string; currentValue: number;
    horizonDays: 30; sample: number; p25: number | null; median: number | null; p75: number | null;
    positiveRate: number | null; lowSample: boolean;
  }>;
  riskGuard: { hasHolding: boolean; holdingWeightLimit: number; currentValue: number; unrealizedProfitRate: number | null };
  evidence: { /* 기존 그대로 — price · change24h · sentiment · technical · whale */ };
  missingData: string[];
  dataFreshness: { /* 기존 그대로 */ };
  disclaimer: string;
  // 하위 호환: headline · modeDecision · dualDecision 은 당분간 유지하되 confidence 를 뺀다
};
```

| 필드 | 설명 |
|---|---|
| `modes.scalp` · `modes.longTerm` | 항상 싣는다. 요청 `mode` 는 기본 선택일 뿐 |
| `trackRecord` | 표본 0 이면 `{ sample: 0, winRate: null, ... }`, 매핑 자체가 없으면 `null` |
| `trackRecord.worstObservedReturn` | 표본 중 최저 단일 관찰 수익률(`MIN(returnRate)`). 최대 낙폭(MDD)이 아니다 |
| `trackRecord` · 성적표 그룹 · 저장 추천 `signalTrackRecord` | `alwaysUpRate: number \| null` · `excessWinRate: number \| null` 이 추가됐다(저장 추천은 `horizonHours: 720` 도) |
| `failureCases[]` | `symbol` · `returnRate`(30일 뒤 채점)가 추가됐다. 종목 판단 항목은 `{ date, symbol, event(signalType 코드), outcome, returnRate }` |
| `zone` | 판별 union. `held_rule` 의 `stages` 는 3개 고정, `observation` 은 `lower ≤ mid ≤ upper`. 수익률 · 목표가 · 확률 필드는 0건 |
| `gaugeTrackRecords` | 표본 0 인 게이지는 배열에서 빠진다. 1 이상 20 미만은 `lowSample: true` |
| `validity.code` | 유효시간의 유일한 출처. 사람이 읽는 문구는 프론트 i18n |
| `preview=true` | 같은 모양에서 `zone` · `gaugeTrackRecords` 를 생략할 수 있다(홈 요약). 판단 · 3종 필드는 생략하지 않는다 |

### POST /api/ai-coach/explain

- 즉석 해설. 인증 필수 + rate limit(LLM 호출이 비용이다). 요청은 종목 · 관점뿐이다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 종목 |
| `mode` | string | O | `scalp` · `long_term` |

시세(이름 · 현재가 · 변동률 · 거래대금) · 근거(판단 문장 · 근거 · 주의 · RSI · 심리 · 대량 체결) · 종목 뉴스 5건은 판단이 본 같은 재료로 서버가 조립한다. 옛 본문 필드는 Zod 가 버린다(값은 안 쓰임).

#### Response — 200

```ts
// 응답 (B3)
type ExplainResult =
  | { renderable: true; modeReasoning: string; validity: { code: string }; keyDrivers: string[]; risks: string[];
      newsSummary: string[];          // 최대 5
      trackRecord: ModeCoachView['trackRecord']; failureCases: ModeCoachView['failureCases'];
      disclaimer: string; generatedAt: string; cached: boolean; source: 'llm' | 'rule' }
  | { renderable: false; blockedReason: string };           // 현재 나오는 사유는 facts_unavailable 뿐 — 판단 막힘으로는 이 갈래가 안 나온다(FEATURE-017 v2 FR-2)
```

| 필드 | 설명 |
|---|---|
| `newsSummary` | 최대 5. 입력 기사만 요약 |
| `facts` | 렌더되면 `facts: { asOf, hash }`(사실 지문). 스트림 `message.card` 에도 `facts` |
| `source` | `llm` · `rule` · `template`(상한에 닿거나 원장을 못 읽은 때) |
| `message.card.citations[]` | `title` · `source` · `url` · `publishedAt` |

### POST /api/trade-preflight

- 요청 `stopLossRate?: number`(칩 −1.5 ~ −12%, `stopPrice` 가 있으면 `stopPrice` 우선). `takeProfitPrices` 는 선택이며 서버가 채우지 않는다.
- 응답 `maxLossOfTotalRate: number | null`.
- `calculation` 에 `targetGainAmount`(첫 목표가 기준 `amount × (목표가 − 진입가) / 진입가`, 원 정수 · 부호 그대로 · 수수료 미포함) · `targetGainRate`. 목표가가 없으면 둘 다 `null`.
- 응답에 `assetType`(`crypto` · `kr_stock`).

### GET /api/signal-performance?groupBy=signalType

- 그룹마다 추가.

```ts
// returnDistribution: { horizonDays: number; buckets: Array<{ code: string; count: number }>; p25: number | null; median: number | null; p75: number | null }
//   horizonDays 는 그룹의 관찰 기간이다(단타 1 · 장기 30). 구간 코드 6종:
//   `lte_m20` · `m20_m10` · `m10_0` · `0_p10` · `p10_p20` · `gte_p20` (경계값은 위 구간)
// hits: Array<{ date; event; outcome }> · misses: Array<{ date; event; outcome }>   // 같은 구조 · 같은 상한 3 (B2)
```

| 필드 | 설명 |
|---|---|
| `status` | 표본 ≥ 20 일 때만 `active` |
| `signalType` | `coach` 또는 `coach.<action>`. `signalKey` 는 `coach.` 접두가 없으면 붙여 해석 |
| `lowSample` · `horizonHours` · `alwaysUpRate` · `excessWinRate` | 추가 |
| `samples[]` | `{symbol, action, judgedAt, entryPrice, exitPrice, returnRate, outcome}` |

### 그 밖의 경로

| 경로 | 내용 |
|---|---|
| `GET /api/coach/scoreboard` | 그룹 `sampleOrigin`(live · backtest, 국내만 라이브 20 전) · 판단 사례(`failureCases` · 성적표 `hits` · `misses`)에 `name` · `logoUrl`. 같은 시각 사례는 종목 코드 순 |
| `GET /api/coach/mirror/kr-stock` | 소유자 404 |
| `GET /api/coach/outcomes` | `assetType` 쿼리(zod enum, 기본 crypto). `assetType=kr_stock` 응답 줄에 `name` · `logoUrl`(코인 `null`) |
| `GET /api/coach/risk-budget` | `gauges.portfolioVolatility` 추가. Swagger 설명에 `contributions[]` · `tail` 두 줄 · summary "게이지 · 측정"(`SRV-REQ-038` FR-17, FR-23~26) |
| `GET /api/coach/review/monthly/kr-stock` | 소유자 404. 복기 응답 `assetType` · `brier.recentMisses[].name` |
| `GET /api/coach/check` | 주인 `SRV-REQ-053` · BFF `BFF-REQ-052` · FE `FE-REQ-064` |
| `GET /api/coach/scenario` | 지평 넷 · 두 출처 · 404 없음(주인 `SRV-REQ-053` FR-5 · FR-10, `BFF-REQ-052` FR-4, `FE-REQ-064` FR-8) |
| `GET /api/coach/panel` | `SRV-REQ-053` FR-13 |
| `GET /api/coach/events` | 국내 종목 · `scope` · `region` · 응답 스키마 · `earnings` 블록 · 종류 둘(`SRV-REQ-041` FR-7) |

#### Error

| 코드 | 경우 |
|---|---|
| 429 | `POST /api/ai-coach/generate` 쿨다운 중. `Retry-After` + `retryAfterSeconds`. `generate` 는 202 비동기(`{ requestId, requestedAt }`) |

---

## API Integration

### 1. 요청 조건

| 호출 | 조건 |
|---|---|
| `POST /api/ai-coach/explain` | 인증 필수(FR-11). rate limit(FR-12). BFF 프록시가 토큰을 전달해야 한다(FR-32 — BFF 변경이 짝). 요청은 `{ symbol, mode }` 뿐이다(FR-58). `llmEnabled: false` 면 원장 조회 · LLM 호출 0 · 템플릿 |
| `POST /api/ai-coach/generate` | 쿨다운 중이면 429 + `retryAfterSeconds`(FR-10) |
| 해설 LLM 비용 상한 | 부르기 전에 지난 24시간(rolling, 달력 경계 없음) 사용량을 본다. 서버 전체 시도 · 토큰만 본다(env `LLM_DAILY_CALL_LIMIT` · `LLM_DAILY_TOKEN_LIMIT`, 사용자별 상한 `userCalls` 는 삭제). `domain/policy/llmBudget.ts` `DEFAULT_LLM_BUDGET`. 상한에 닿으면 에러가 아니라 템플릿 해설(`source: "template"`)이다. 남길 몫은 배치 순서 셋 `reservedCallsBehind`(해설 → 오늘 등락 한 줄 → 사실 추출). 하루 상한 시도 780(`SRV-REQ-072` 결정 D) · 토큰 180만(FR-62) |
| 사용량 원장 | 못 읽으면 부르지 않는다(fail-closed) — 템플릿(FR-63) |
| 시도 기록 | `GeminiCoachExplainer` 가 시도마다 `llm_call_logs`(`DB-REQ-017` FR-65) 한 행. 재시도도 과금 단위다. 토큰은 `usageMetadata`. `errorCode` 는 분류만(`aborted` · `schema_mismatch` · `http_<status>` · `timeout` · `error`). 프롬프트 · 응답 원문 없음. 기록 실패는 해설을 막지 않는다(FR-64) |
| 재시도 판정 | 429 · 5xx · 응답 없음만 재시도한다. 스키마 불일치는 재시도 안 한다(공용 `isRetryableHttpError` 가 axios 모양만 읽어 Gemini 4xx 까지 재시도하던 버그를 고쳤다) |

### 2. 응답 → 화면 매핑

| 규약 | 내용 |
|---|---|
| `renderable` · `blockedReason` (FR-1) | 저장 추천 응답에 항상 포함한다. 화면이 게이트를 우회할 수 없다 |
| 차단도 200 (FR-2) | `renderable: false` 여도 200 이다 |
| `signalTrackRecord` null (FR-3) | `null` 일 수 있고, 그 경우 `renderable: false` 다 |
| `failureCases` 빈 배열 (FR-4) | 빈 배열일 수 있고, 그 경우 `renderable: false` 다 |
| `scoreNote` (FR-5) | 항상 포함한다 |
| `disclaimer` (FR-6) | 항상 포함한다 |
| `excluded[]` (FR-7) | `kr_stock` 제외 사실을 담는다 |
| `behaviorFacts` (FR-8) | `factCode` + `params`. 완성된 문장을 주지 않는다 |
| `trendHold.conditionCode` (FR-9) | 코드다. 문구는 프론트 |
| `staleHours` (FR-18) | 계산해 담는다. 화면이 `생성 후 27시간 경과` 배지를 만든다 |
| 금액 (FR-19) | 원 단위 정수 |
| 종목 경로 모드 (FR-40) | `modes.scalp` · `modes.longTerm` 을 항상 싣는다. 요청 `mode` 는 기본 선택일 뿐이다 |
| `confidence` 제거 (FR-41) | `modes.*` 에 없고, 하위 호환으로 남기는 `modeDecision` · `dualDecision` 에서도 뺀다(D3). 필드 제거이므로 FR-30 의 예외다. BFF `mapDecision` 이 `confidence` 를 옮기고 있어 BFF 와 동시 변경이다(`BFF-REQ-025`) |
| 모드별 판단 (FR-42) | 모드마다 판단 · 3종 · `caveats[]`(빈 배열 포함)를 항상 싣는다. 막힘 상태 없음(`FEATURE-017` v2) |
| `trackRecord` 구분 (FR-43) | 표본 0 이면 `{ sample: 0, winRate: null, ... }`, 매핑 자체가 없으면 `null` 이다. 둘을 구분한다(`SRV-REQ-024` FR-132) |
| `zone` union (FR-44) | `held_rule` 의 `stages` 는 3개 고정, `observation` 은 `lower ≤ mid ≤ upper`. 수익률 · 목표가 · 확률 필드 0건 |
| `validity.code` (FR-45) | 유효시간의 유일한 출처다. 사람이 읽는 문구는 프론트 i18n |
| `gaugeTrackRecords` (FR-46) | 표본 0 인 게이지를 넣지 않는다. 1 이상 20 미만은 `lowSample: true` |
| `disclaimer` 종목 (FR-47) | 항상 싣는다 |
| 기본 모드 (FR-48) | `mode` 가 없으면 `UserInvestmentProfile.defaultMode` → 없으면 `scalp`(B16). 프로필을 먼저 본다. 국내는 장기 그대로다(국내 단타를 열어도 프로필 기본 모드는 코인에서 고른 것이라 국내엔 안 건다, `326a0553`) |
| `preview=true` (FR-49) | 같은 모양에서 `zone` · `gaugeTrackRecords` 를 생략할 수 있다(홈 요약). 판단 · 3종 필드는 생략하지 않는다 |
| 해설 판단 비의존 (FR-50) | `explain` 은 판단에 걸리지 않는다. 최신 AI → 직전 AI + 시각 → 사실 표 틀 문장 → "특이 소식 없음" + 판정 근거 4단 대체로 늘 나간다(`FEATURE-017` v2) |
| 해설 필드 (FR-51) | `explain` 응답에 `expectedReturn` 류 필드 0건(2026-09-18 제거 유지). `newsSummary` 최대 5 |
| preflight (FR-52) | `stopLossRate` 입력 · `maxLossOfTotalRate` 출력을 더한다. 목표가 기본값을 서버가 만들지 않는다. 주문 · 외부 링크 필드 0건 |
| 성적표 그룹 (FR-53) | `groupBy=signalType` 그룹에 `returnDistribution` · `hits` · `misses` 를 더한다. 무인자 호출은 하위 호환이다 |
| 관심 종목 (FR-54) | 관심 종목 응답(`/api/watchlist`)에 판단 · 신호 필드를 추가하지 않는다(D4) |
| 해설 요청 (FR-58) | 요청은 `{ symbol, mode }` 뿐이다(C01 · `FEATURE-008` FR-40). 서버가 시세 · 근거 · 종목 뉴스 5건을 판단이 본 같은 재료로 조립한다. 게이트가 열렸는데 현재가가 없으면 `renderable: false · blockedReason: facts_unavailable`. 뉴스 조회 실패는 뉴스 없이 간다. 서버 발급 스냅샷 ID 는 두지 않았다 — 화면이 보내는 사실이 0 이라 대조할 것이 없다 |
| 해설 캐시 키 (FR-57) | 모델 · 시스템 지시 · 프롬프트 전체의 SHA-256 이다(C02). 가격 · 변동률 · 거래대금 · 근거 · 뉴스(제목 · 요약 · 출처 · 감성) · 기간 · 프롬프트 문구 · 모델 중 하나라도 다르면 다른 키다. 가격 버킷 · 뉴스 제목 앞자리 같은 요약 키를 쓰지 않는다. TTL 5분 · 상한 500건(만료 먼저, 그다음 오래된 것) |
| 모드의 기간 (FR-56) | 모드의 기간은 채점 기간 하나다 — 단타 24시간 · 장기 30일(C05, 사용자 결정 "채점 기준으로 통일"). `validity.code` 는 `scalp_24h` · `long_term_30d`, 판단 `timeframe` 은 `24h` · `30d`, 해설 `timeframe` 은 "판단 뒤 24시간" · "판단 뒤 30일"이다. 출처는 도메인 `COACH_HORIZON` 하나다 |
| `worstObservedReturn` (FR-55) | 성적표의 "가장 나빴던 값"은 `worstObservedReturn` 이다(C04). 대상: `signal-performance` 무인자 · `groupBy` · `scoreboard` 그룹 · `detail.signalTrackRecord` · 종목 판단 `trackRecord`. 진짜 MDD 가 필요하면 시간순 자산 곡선으로 별도 필드를 만든다 |

### 3. 조회 동작

| 항목 | 동작 |
|---|---|
| `generate` 쿨다운 (FR-10) | 쿨다운 중이면 429 + `retryAfterSeconds` 다 |
| `profile` 영속화 (FR-13) | `defaultMode` · `notificationLevel` 이 실제 영속화된다. `unsupportedPersistedFields` 를 없앤다. 관찰: `riskTolerance` · `rebalanceBand` · `notificationLevel` 은 저장만 되고 서버 안 소비처가 없다(2026-10-30 grep) |
| preflight 게이트 없음 (FR-14) | 게이트 · 차단 필드를 추가하지 않는다. 계산 표시 전용이다 |
| `signal-performance` (FR-15) | `?groupBy=signalType` 을 추가한다. 무인자 호출은 하위 호환이다 |
| `profit-plan` (FR-16) | `gapFromCurrent` 를 추가한다. 기존 필드를 제거하지 않는다. 단계마다 `stages[].gapFromCurrent` 다 |
| `behavior-coach` (FR-17) | `factCode` · `params` 를 추가한다(`warnings[].factCode`/`params`). 기존 응답을 유지한다 |
| Swagger (FR-20) | Swagger 를 갱신한다. `explain` 의 public 표시를 제거한다 |
| 필드 추가만 (FR-30) | 기존 5경로의 응답에 필드 추가만 한다. 제거 · 이름 변경 0건이다. 예외 3건: 종목 경로 `confidence` 제거(FR-41, D3) · `maxDrawdown` → `worstObservedReturn`(FR-55 — 이름이 값을 거짓으로 말해 옛 이름을 남기지 않는다) · FR-59 의 `signal-performance` 응답 모양 변경. 모두 BFF · 프론트 동시 변경이다 |
| 계약 테스트 (FR-31) | 프론트가 아직 없는 경로라 파괴적 변경이 안전하지만, BFF 가 이미 프록시하고 있으므로 계약 테스트를 둔다 |
| 인증 전달 (FR-32) | `explain` 에 인증을 추가하면 BFF 프록시가 토큰을 전달해야 한다. BFF 변경이 짝이다 |
| 성적표 계약 (FR-59) | (F010 슬라이스 0) ① 종목 판단 `trackRecord` · 성적표 그룹 · 저장 추천 `signalTrackRecord` 에 `alwaysUpRate` · `excessWinRate` 추가(저장 추천은 `horizonHours: 720` 도). ② 저장 추천 `blockedReason` enum 에 `insufficient_sample`(표본 < 20). ③ `failureCases[]` 에 `symbol` · `returnRate` 추가. ④ `GET /api/signal-performance` 응답 모양 변경 — `status` 는 표본 ≥ 20 일 때만 `active`, `signalType` · `lowSample` · `horizonHours` · `alwaysUpRate` · `excessWinRate` 추가, `samples[]` 는 `{symbol, action, judgedAt, entryPrice, exitPrice, returnRate, outcome}`(`latestPrice` · `win` 삭제). BFF · 프론트 동시 변경(`BFF-REQ-024` FR-40 · `FE-REQ-026` FR-165). `excessWinRate` 는 종목 판단 라벨 등급(참고 · 검증됨 · 주의, `SRV-REQ-053` FR-7)에 다시 쓴다 — 계약 무변경 |
| 익절 가격선 근거 (FR-60) | (F010 슬라이스 2) `GET /api/profit-plan` 계획마다 · 종목 코치 `modes.*.zone`(`held_rule`) · 코치 상세 `exitPlans[]` 에 `basis: "volatility" \| "fixed"` 를 추가한다(`SRV-REQ-024` FR-180). 가격 · 상태 값의 계산이 바뀐다(모양은 추가만). 경고는 계획 상태에서 나온다(문구 무변화). BFF 는 필드를 걸러 내지 않는다. 화면 표시는 F010 슬라이스 3 |
| LLM 가드 · 인젝션 방어 (FR-61) | (F010 슬라이스 6) ① 뉴스 제목 · 요약 숫자는 뉴스 요약 칸에서만 허용 숫자다(판단 · 근거 · 주의 칸은 시세 · 근거 사실만) ② 영어 확신 · 명령형 매매 · 목표가 패턴 ③ 판단 극성 대조 — 해설 입력에 `stance`(`candidate` · `wait` · `avoid`, 규칙 `action` 에서), 관망 · 피하기에 강세 전망 · 후보에 약세 전망이면 `judgment_polarity` 로 떨어뜨린다(판단 · 근거 칸만, 주의 칸 제외) ④ 뉴스는 표식 블록 안에만 · 줄바꿈 · 제어 문자 · 꺾쇠 · 백틱 제거 · 지시형 구절 `[지시문 삭제]` · 시스템 지시 7 · 8 ⑤ Gemini `responseSchema` + Zod 재검사, 모양이 다르면 템플릿. 모델에게 면책을 받지 않는다(서버 상수 `JUDGMENT_DISCLAIMER`). 응답 계약 변경 없음 — `droppedSentences` 값만 늘 수 있다 |
| 해설 LLM 비용 상한 (FR-62) | (F010 슬라이스 7) `POST /api/ai-coach/explain` · `/explain/stream` 이 부르기 전에 지난 24시간 사용량을 본다 — 전체 시도 · 전체 토큰(`domain/policy/llmBudget.ts` `DEFAULT_LLM_BUDGET`, 하루 시도 상한 780 · 토큰 180만). env `LLM_DAILY_CALL_LIMIT` · `LLM_DAILY_TOKEN_LIMIT` 로 덮는다(비운 칸은 기준값). 상한에 닿으면 에러가 아니라 템플릿 해설(`source: "template"`) — 응답 모양 무변화, 화면은 기존 "규칙 기반 설명" 배지. 스트림은 polish · verify 단계 `skipped`. 확인과 호출 사이 동시 요청은 한두 건 넘을 수 있다(락 없음 — 초대제 10명) |
| 사용량 원장 읽기 실패 (FR-63) | 사용량 원장을 못 읽으면 부르지 않는다(fail-closed) — 템플릿 |
| 시도마다 기록 (FR-64) | `GeminiCoachExplainer` 가 시도마다 `llm_call_logs`(`DB-REQ-017` FR-65) 한 행을 쓴다. 요청 조건 절의 시도 기록과 같다 |
| 목표 도달 시 손익 (FR-65) | (F004 슬라이스 16 후속) `trade-preflight` `calculation` 에 `targetGainAmount` · `targetGainRate`. 목표가가 없으면 둘 다 `null`. 손익비 `rewardRate` 의 0 막음과 다르다 — 잘못 적은 목표가가 숨지 않게 |
| 주문 전 계산 자산군 (FR-66) | (F004 슬라이스 16 후속) 자산군은 시세 조회 `assetType`(사이즈 계산과 같다, 모르면 코인). 비중 분모 · 기존 보유는 같은 자산군 보유만. 응답에 `assetType`(`crypto` · `kr_stock`) |

### 4. Empty / Error

| 대상 | 동작 |
|---|---|
| `generate` 쿨다운 | 429 + `Retry-After` + `retryAfterSeconds`. `GET /api/coach/generation-status` 로 남은 시간을 읽는다 |
| 표본 0 | `trackRecord` 가 `{ sample: 0, winRate: null, ... }`(FR-43) |
| 게이지 표본 0 | 배열에서 빠진다(FR-46) |
| 저장 추천 게이트 | `renderable: false` + `blockedReason`, 200(FR-2) |
| 상한 · 원장 못 읽음 | 템플릿 해설(FR-62 · FR-63) |

### 5. 배치

| 위치 | 내용 |
|---|---|
| `coachReport.routes.ts` · `coachTools.controller.ts` | `GET /api/coach/check` · `scenario` · `panel` 경로 · Swagger |
| `aiCoach.routes.ts` | `/explain` · `/explain/stream` 에 `X-Salt-Client` 헤더 · `provider` · 흘림 방식 서술(Swagger `failOnErrors` 통과) |
| `GetCoachDetail.ts` | 추천 조립은 `application/lib/recommendationCard.ts` 로 옮겨 대화와 같이 쓴다. 변동성 · 추천 카드 두 await 는 `Promise.all`(coach detail 쿼리 11 · 서버 p95 5.0ms, 주인 `SRV-REQ-027` FR-30) |
| `explanationPrompt.ts` | 프롬프트 조립(env 없음 — 키와 함께 테스트). 원인 단계 '없음'이면 원인 줄을 쓰지 않는다(서버 문장 `fixedCauseLine`). 프롬프트 @4 |
| `llmBudget.ts` | `LLM_RESERVED_CALLS.moveSummary` 30 · `reservedCalls`(기본 0) · `reservedCallsBehind` |

### 6. 검증

| 항목 | 기준 |
|---|---|
| 경로 | 신규 3경로가 등록되고 기존 9경로가 확장된다 |
| 게이트 필드 | 저장 추천 응답에 `renderable` · `blockedReason` 이 있다. `signalTrackRecord` null → `signal_track_record_missing`, `failureCases` 빈 배열 → `renderable: false` |
| 항상 있는 필드 | `scoreNote` · `disclaimer` · `excluded[]`(`kr_stock`) · `behaviorFacts`(완성 문장 0) · `trendHold.conditionCode` · `staleHours` · 금액 정수 |
| 쿨다운 | 5분 내 재생성이 429 + `retryAfterSeconds` |
| `explain` | 인증 요구 · rate limit · Swagger 에서 public 표시 제거 · `newsSummary` ≤ 5 · 예상 수익 필드 0건 · 4단 대체로 늘 나감 |
| `profile` · 성적표 · 익절 · 행동 | `defaultMode` · `notificationLevel` 영속화(`unsupportedPersistedFields` 0) · `groupBy=signalType` 무인자 하위 호환 · `gapFromCurrent` · `factCode` + `params` |
| preflight | 게이트 · 차단 필드 0 · `stopLossRate` · `maxLossOfTotalRate` · 목표가 서버 기본값 0 |
| 종목 경로 | `modes.scalp` · `modes.longTerm` 항상 · `confidence` 0건 · 모드별 판단 · 3종 · `caveats[]` · `trackRecord` 표본 0 과 `null` 구분 · `zone` union(수익률 · 목표가 · 확률 0) · `mode` 없으면 `defaultMode` · `preview=true` 에서도 판단 · 3종 필드 있음 |
| 성적표 그룹 · 관심 종목 | `returnDistribution` · `hits` · `misses` · 관심 종목 응답에 판단 필드 0 |
| 하위 호환 | 기존 경로 응답 스냅샷이 하위 호환이다(`confidence` 제거 1건 제외) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: 본문은 지금 기준만 남겼다. 수용 기준(Acceptance Criteria) 절은 없애고 검증 표로 옮겼다
  - 이전 값: `ModeCoachView` 의 `renderable: boolean`(v2 삭제) · `blockedReason: 'reasons_missing' | 'signal_track_record_missing' | 'failure_cases_missing' | 'insufficient_sample' | null`(`insufficient_sample` = 표본 < 20(D11), `reasons_missing` 은 사유째 없어짐)은 v2(2026-11-10, `FEATURE-017` v2 · `ADR-010` v2)로 `caveats[]` 가 대신한다. FR-42 의 모드마다 `renderable` · `blockedReason` 을 항상 싣고 `renderable: false` 도 200 이던 규칙, FR-50 의 `explain` 이 판단 `renderable: false` 면 LLM 을 부르지 않고 `{ renderable: false, blockedReason }` 을 200 으로 주던 규칙, 수용 기준 "모드별 `renderable` · `blockedReason` 이 항상 있다"와 "`explain` 이 판단 미렌더 시 LLM 호출 0건 · 200 이다"도 같은 v2 로 대체됐다. 엔드포인트 표 `POST /api/trade-preflight` 는 "변경 없음"이었다가 2026-09-21(B1) 개정됐다. `explain` 은 "현재 public · TODO"가 아니다(2026-10-29 전수 조사 — `authMiddleware` + `rateLimit` 은 2026-09-22 닫힘). 수용 기준 중 Changelog 상 FR-1~18 · 20 · 32 · 40~64 가 닫혔고 남은 것은 FR-31(계약 테스트) · 54 · 19 부분이라 in-progress 로 둔다. 계약 코드블록의 `signalTrackRecord` `winRate` 는 표본 0 이면 null(2026-09-23). FR-62 의 사용자 30 시도 · 전체 300 시도 · 전체 150만 토큰은 이후 사용자별 상한 삭제 · 상한 360 · 180만 · 600 → 780 으로 바뀌었다(아래 항목). FR-59 ② 저장 추천 `blockedReason` 에 `insufficient_sample` 이 있다
  - 이전 값: `validity.code` 옛 값 `scalp_5m_24h` · `long_term_1w_1y`(C05, 2026-09-24 값 변경 — 소비처 프론트 i18n 을 같은 커밋에서 바꿨다). `explain` 은 "현재 public + `TODO: add rate-limit + auth` 주석"이었다(FR-11). `returnDistribution.horizonDays` 는 30 고정이었고 그룹 관찰 기간으로 개정(2026-09-23). `GET /api/ai-coach?symbol&mode` 기존 코드는 `query.mode ?? "scalp"` 였다(FR-48). Gemini SDK 오류는 상태를 `error.status` 에 싣는데 공용 `isRetryableHttpError` 는 axios 모양(`error.response.status`)만 읽어 4xx 까지 재시도했다(요청 하나 = 과금 3회, FR-64)
  - 구현: 표기 보존 — `GET /api/behavior-coach` · `GET /api/signal-performance?groupBy=signalType` · `alwaysUpRate: number | null` · `excessWinRate: number | null` · `basis: "volatility" | "fixed"` · `blockedReason: 'signal_track_record_missing'`(수용 기준) · `horizonDays`
  - 구현: `ExplainResult` 두 번째 갈래 `{ renderable: false; blockedReason: string }`(LLM 을 부르지 않았다)은 판단 막힘으로는 안 나온다. 같은 파일 머리 `FR-59 v2` 메모는 `excessWinRate` 를 라벨 등급에 다시 쓴다는 것이다
  - 배경: 선행 `SRV-REQ-024`(도메인) · `DB-REQ-017`~`020`. 짝 `BFF-REQ-025`(F004 UPSTREAM)가 `explain` 인증 전달을 담당. 규칙 `ddd-presentation.md` · `api-contract.md`
  - 결정 대기(Open Questions): `GET /api/coach/detail` 을 새로 만들지 기존 `/api/ai-coach` 를 확장할지(기본안 기존 확장 + 신규 병행) · `explain` 에 인증을 추가하면 PM 프로토타입이 깨진다(데모용 public) · `staleHours` 임계(24h)와 워커 생성 주기의 정합(워커가 6시간마다 생성하면 24를 넘지 않는다) · `modeDecision` · `dualDecision`(하위 호환 필드)을 언제 걷을지(BFF 가 `modes` 로 옮긴 뒤 한 릴리스 후가 기본안). 닫힘: Q3(2026-09-21 D12 — 미보유 개별 주식은 `zone.kind = unavailable(out_of_scope)`)
- **2026-12-02**: 파일만 걸침 — `llmBudget.ts` 하루 시도 상한 600 → 780(`SRV-REQ-072` 결정 D). 이 REQ 의 동작(비용 상한 · 몫 순서)은 그대로
- **2026-11-26**: 해설 사실에 근거 '최근 흐름'(닫힌 일봉) 추가 — 서버가 조립하는 원칙 그대로(`SRV-REQ-063` FR-2)
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-19**: 상세 병렬 짝(`feat/web-perf-close`, 파일만 걸침) — 이 REQ 머리의 `GetCoachDetail.ts` 에서 변동성 · 추천 카드 두 await 를 `Promise.all` 로. 응답 계약 변경 0. 실측 coach detail 쿼리 11 · 서버 p95 5.0ms. 주인 `SRV-REQ-027` FR-30. 루트 `WEB-perf-req-close-slice.md`
- **2026-11-18**: F006 대화 2단계 짝(`feat/f006-coach-conversation-s2`) — `GetCoachDetail.ts`(머리 주인) — 추천 조립을 `application/lib/recommendationCard.ts` 로 옮겨 대화와 같이 쓴다(동작 변경 0 — 같은 함수 본문 · 기존 상세 시험 전부 통과). 주인 `SRV-REQ-028`
- **2026-11-18**: `SRV-REQ-060` 짝(`feat/srv-req-060-explain-reason-line`) — `explanationPrompt.ts`(머리 주인): 원인 단계 '없음'이면 두 프롬프트(줄 형식 · JSON) 모두 원인 줄을 쓰지 않게 — 원인 줄은 서버 문장(`fixedCauseLine`). 프롬프트 @4
- **2026-11-18**: 변경 없음 기록 — 이 REQ 가 머리 주인인 `explanationPrompt.ts` 에 도구 사실 블록 · 쓰는 조건 한 줄을 더했다(입력에 `tools` 가 있을 때만 — 없으면 프롬프트 바이트 같음, 주인 `SRV-REQ-059`). 루트 `requirements/specs/done/F008-O3-agent-tools-slice.md`
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝 — `/api/coach/events` Swagger 에 `earnings` 블록 · 종류 둘
- **2026-11-16**: 단타 키 `@4` → `@5`(예측 쪽 재생 코드 가드 정정 — FC-REQ-028). 응답 모양 무변경
- **2026-11-16**: 단타 방향 확률 사전등록 키 `short-direction@3` → `@4`(`SHORT_DIRECTION_KEY` · 라우트 문서 주석) — 예측 배치의 동결 재생(FC-REQ-028 2026-11-16). 응답 모양 무변경
- **2026-11-14**: LLM 하루 상한 300 → 360 · 토큰 150만 → 180만(사실 추출 몫 60 을 위에 얹어 해설 몫 270 유지 — 사용자 "베스트케이스로", 로컬 CLI 먼저라 추가 비용은 Gemini 대체 때만)
- **2026-11-14**: LLM 상한 남길 몫을 배치 순서 셋으로(`reservedCallsBehind` — 해설 → 오늘 등락 한 줄 → 사실 추출, F017 v4 2c). 상한 300 그대로 · 사실 추출 몫 60 더함
- **2026-11-13**: F017 v4 1d 짝(`SRV-REQ-053` FR-13) — `coachReport.routes.ts`(머리 주인)에 `GET /api/coach/panel` 경로 · Swagger. 기존 경로 변경 0
- **2026-11-13**: F017 v4 순서 1a 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): `coachReport.routes.ts` · `coachTools.controller.ts` 시나리오 Swagger · 주석을 v4 계약으로(지평 넷 · 두 출처 · 404 없음) — 이 REQ 의 경로 변경 0. 주인 REQ `SRV-REQ-053` FR-10 · `BFF-REQ-052` FR-4 · `FE-REQ-064` FR-8
- **2026-11-12**: F016 단계 D(짝 — 이 REQ 가 머리 주인인 파일): `llmBudget.ts` FR-62 — `llmBudgetVerdict` 에 `reservedCalls`(기본 0) · `LLM_RESERVED_CALLS.moveSummary` 30. 상한 값 그대로
- **2026-11-11**: F017 v2 단계 4 등급(`feat/f017-s4-grade`) — 이 REQ 머리 주석 파일 `salt-server/src/coach/application/GetSymbolCoach.ts` 에 걸린 몫: 등급 리더(선택 생성자 인자)를 판단 재료와 나란히 한 번 읽어 모드마다 `tier` 를 붙인다 — 실패하면 참고, 판단 · 게이트 흐름 그대로. 주인 `SRV-REQ-053` FR-7. 루트 슬라이스 `F017-v2-stage4-tier-slice.md`
- **2026-11-11**: (1c): `feat/f017-s1c-collection`: 해설 테스트 가짜 시장에 `dailyBarCounts`(위와 같은 이유). 해설 계약 변경 0
- **2026-11-11**: F017 v2 단계 5 — 코치 리포트 라우터에 `GET /api/coach/scenario` + Swagger(주인 `SRV-REQ-053` FR-5)
- **2026-11-11**: **F017 v2 단계 3 정리**(`feat/f017-s3-explain-always`) — FR-62~64 LLM 비용 상한 — 사용자별 상한(`userCalls` · env `LLM_USER_DAILY_CALL_LIMIT`) **삭제**, 서버 전체 시도 · 토큰만. 해설이 배치 하나가 돼 사람마다 셀 일이 없다. 상한에 닿으면 다음 회차(화면은 이전 해설 · 사실표 문장)
- **2026-11-11**: **F017 v2 단계 3**(`feat/f017-s3-explain-always`) — FR-50 · FR-58 해설 요청 DTO — `explainCoachSchema`(POST 본문) → `explanationQuerySchema`(GET 쿼리, 종목 · 관점뿐 그대로). `POST /explain` 삭제(제거 = 404)
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: `coachReport.routes.ts` 에 경로 `GET /api/coach/check`(Swagger 포함). 기존 경로 무변경. 주인 REQ 는 `SRV-REQ-053` · BFF `BFF-REQ-052` · FE `FE-REQ-064`
- **2026-11-10**: 밤(1b): `GetSymbolCoach` 기본 모드 — 국내는 장기 그대로(국내 단타를 열어도 프로필 기본 모드는 코인에서 고른 것이라 국내엔 안 건다, `326a0553`). 응답 모양 무변경
- **2026-11-10**: — F017 v2 단계 1(`d6105374`) — `ModeCoach` 응답 `renderable` · `blockedReason` 삭제 · `observations` · `caveats` · FR-50 해설 `facts_unavailable` 만 · Swagger 정정
  - `salt-server/src/coach/application/GetSymbolCoach.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/coach/application/__tests__/explainCoachDecision.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
  - `salt-server/src/coach/application/__tests__/judgmentScoreboard.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
  - `salt-server/src/coach/presentation/aiCoach.routes.ts` — Swagger · 컨트롤러 — 국내 "소유자 전용 404" 문구 · 인자 정리
  - `salt-server/src/coach/presentation/coachReport.routes.ts` — Swagger · 컨트롤러 — 국내 "소유자 전용 404" 문구 · 인자 정리
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
- **2026-11-10**: v2 대체 표시 — `ModeCoachView` · FR-42 · `ExplainResult` · FR-50 · FR-59 메모 (`FEATURE-017` v2 · `ADR-010` v2)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 2개(경로 이동 내용 무변경 2 · 수정 0 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): `/api/coach/events` Swagger — 국내 종목 · `scope` · `region` · 응답 스키마(`SRV-REQ-041` FR-7)
- **2026-11-02**: 파일만 걸침 — `aiCoach.routes.ts` Swagger: `/explain` · `/explain/stream` 에 `X-Salt-Client` 헤더 · `provider` · 흘림 방식 서술(`failOnErrors` 생성 확인). 루트 `requirements/specs/done/F008-explain-llm-routing-slice.md`
- **2026-11-02**: 파일만 걸침 — 프롬프트 사실 부분 공용(`factsBlock`, Gemini 프롬프트 글자 그대로) · 줄 형식 프롬프트 · RSI 소수 1자리(사실 지문이 바뀐다 — 5분 캐시만 영향) · Gemini 시도에 `provider`·id. 근거 `SRV-REQ-050`. 루트 `requirements/specs/done/F008-explain-llm-routing-slice.md`
- **2026-11-02**: 해설 `llmEnabled` 옵션(`SRV-REQ-037` FR-16) — `false` 면 원장 조회 · LLM 호출 0 · 템플릿. 테스트 "LLM 다듬기를 끄면…". 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-11-02**: F008 해설 근거 슬라이스 — 해설 스트림 `message.card.citations[]` 에 `url` · `publishedAt` 추가(추가만 — 기존 `title` · `source` 무변경, `SRV-REQ-037` FR-12). `explanationFacts.ts` 뉴스 사실에 같은 두 칸 · `citableUrl`(프롬프트 · 지문 무변경). `behavior.ts` 행동 규칙 4문장 사실 서술로(`SRV-REQ-037` FR-13). 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-10-30**: F004 슬라이스 18 — **변경 없음.** FR-13 profile 그대로 소비. 관찰: `riskTolerance` · `rebalanceBand` · `notificationLevel` 은 저장만 되고 서버 안 소비처 0건(2026-10-30 grep) — 웹은 칸을 두지 않는다(`FE-REQ-026` FR-80 개정). 쓰게 되면 그때 화면을 연다
- **2026-10-30**: 파일만 걸침 — `env.ts` 에 `TRACKED_ASSET_LIMIT` 추가. LLM 예산 설정 무변경 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: F004 슬라이스 17(판정 근거 상세) — **변경 없음.** FR-53 `returnDistribution` · `hits` · `misses` 를 BFF(`BFF-REQ-039` FR-8) · 화면이 처음 소비. 실응답 3그룹 구간 합 = 표본
- **2026-10-29**: FR-66 구현 — `CheckTradePreflight` 코인 고정 제거 · 시세로 자산군 · 같은 자산군 분모 · 응답 `assetType` · Swagger. 유스케이스 테스트 3. 국내 주식 상세 주문 전 체크가 이 값으로 열림
- **2026-10-29**: FR-65 구현 — 목표 도달 시 손익 `targetGainAmount` · `targetGainRate`(`coach/domain/policy/preflight.ts` · `CheckTradePreflight` · Swagger). 특성화 테스트 3(값 · 음수 · null). 필드 추가만 — 기존 소비처 무변경. 화면 `FE-REQ-026` FR-154 가 이 값으로 닫힘. 위 줄의 "목표 도달 시 금액 필드가 없다"는 이 행으로 해소
- **2026-10-29**: F004 슬라이스 16(FE) — `/trade-preflight` 를 웹 화면이 처음 소비. **서버 변경 없음.** 화면에서 남은 것: 목표 도달 시 금액(원) 응답 필드가 없어 FR-154 한 칸이 비었다 — 추가는 `salt-server` 변경 승인 시. 관찰: 거래 직후 보유 평가가 시세 워커 전(약 18초) 0 이라 그 사이 계산은 보유 0 기준
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-29**: F009 슬라이스 9 후속 — `/api/coach/risk-budget` Swagger summary "게이지 3종" → "게이지 · 측정"(FR-23~26). `failOnErrors` 생성 통과
- **2026-10-29**: F009 FR-26 — `GET /api/coach/risk-budget` Swagger 설명에 `contributions[]` · `tail` 두 줄. 경로 · 인증 · 상태 코드 무변경. 근거 `SRV-REQ-038` FR-17
- **2026-10-26**: F011 7f — `GET /api/coach/review/monthly/kr-stock` 신설(소유자 404) · 복기 응답 `assetType` · `brier.recentMisses[].name` 추가. 코인 경로 무변경
- **2026-10-26**: F011 7d 실데이터 수정 — `GET /api/coach/outcomes?assetType=kr_stock` 응답 줄에 `name` · `logoUrl`(코인 `null`). Swagger 쿼리 설명 갱신 · `failOnErrors` 통과
- **2026-10-26**: F011 슬라이스 7d · 7e(`SRV-REQ-040` FR-46 · 47) — `GET /api/coach/mirror/kr-stock` 신설(소유자 404) · `GET /api/coach/outcomes` `assetType` 쿼리(zod enum, 기본 crypto) · `GET /api/coach/risk-budget` `gauges.portfolioVolatility` 추가. `MarketSignalAdapter.krDailyReturnProfiles`(구간 캐시 32개 · 실패는 캐시 안 함). Swagger `failOnErrors` 통과
- **2026-10-26**: F011 슬라이스 7b — `GET /api/coach/scoreboard` 그룹 `sampleOrigin`(live · backtest, 국내만 라이브 20 전) · 판단 사례(`failureCases` · 성적표 `hits` · `misses`) `name` · `logoUrl` 추가 · 같은 시각 사례는 종목 코드 순. 해설(`/explain`) 카드 `trackRecord` 도 같은 출처 선택. 모두 추가 필드
- **2026-10-08**: F011 슬라이스 4 — **BREAKING** `GET /api/coach/detail` `excluded[].reasonCode` `no_realtime_data` 삭제 → `insufficient_history` · `symbol_judgment_only` + `progress`(`COACH_EXCLUDED` 상수 → `coachExclusions`). 종목 판단 · 해설 · 성적표가 국내 주식을 자산군 접두로 나눈다. 근거 `SRV-REQ-040` FR-60~66 · 37
- **2026-10-07**: **F010 슬라이스 7 — LLM 비용 상한.** FR-62~64 신설 · 구현(`bc2fbf0`). 응답 모양 무변화(상한 · 원장 못 읽음 → 템플릿). 새 env 3(선택) · 새 표 `llm_call_logs`. Gemini 4xx 재시도 버그 수정. 근거 `reports/checklists/SRV-REQ-025.md` § F010 슬라이스 7
- **2026-10-06**: **F010 슬라이스 6 (3차) — LLM 가드.** FR-61 신설 · 구현. 응답 모양 무변화, 캐시 키는 시스템 지시 · 프롬프트가 바뀌어 한 번 전부 새로 만든다. 근거 `reports/checklists/SRV-REQ-025.md`
- **2026-09-28**: **F010 슬라이스 0.** FR-59 신설 · 구현(`SRV-REQ-024` FR-173~176 의 계약). 화면 소비처가 없는 `signal-performance` 만 모양이 바뀌었고 나머지는 필드 · 사유 추가다
- **2026-09-24**: **F009 슬라이스 0 — C01.** FR-58 신설 · 구현. 요청 계약 축소(BREAKING 아님 — 옛 본문은 무시되고 통과). `market` `AssetQuote` 에 `koreanName` · `tradeValue24h`, `coach` `NewsProbe.recentForSymbol`. 근거 `reports/checklists/SRV-REQ-025.md` §13
- **2026-09-24**: **F009 슬라이스 0 — C02.** FR-57 신설 · 구현. 옛 키 `round(price / (price × 0.005))` 는 가격 200 이상이면 늘 200 이었고 근거가 키에 없었다. 프롬프트 조립을 env 없는 `infrastructure/explanationPrompt.ts` 로 옮겨 키와 함께 테스트한다. 응답 계약 변경 없음. 근거 `reports/checklists/SRV-REQ-025.md` §12
- **2026-09-24**: **F009 슬라이스 0 — C05.** FR-56 신설. 해설 "약 25분 이내" · 판단 "5m-24h" · "1w-1y" 를 채점 기간(24시간 · 30일)으로 통일, `validity.code` 값 변경. 근거 `reports/checklists/SRV-REQ-025.md` §11
- **2026-09-24**: **F009 슬라이스 0 — C04.** FR-55 신설 · FR-30 예외 2건째. `maxDrawdown` → `worstObservedReturn` 전 경로(위 계약 코드블록 포함). 계산식은 그대로 — 이름만 바로잡았다. 근거 `requirements/reports/feature-audits/2026-09-24-ai-investment-deep-research.md` C04 · `reports/checklists/SRV-REQ-025.md` §9
- **2026-09-23**: **슬라이스 11 구현.** `GET /api/coach/scoreboard` 신설 · `signal-performance?groupBy=signalType`(FR-15 · FR-53). `returnDistribution.horizonDays` 를 **그룹 관찰 기간으로 개정**(위 코드블록). 남음: FR-1~10 · 13 · 16~18 · 31 · 48 · 54. 근거 `reports/checklists/SRV-REQ-025.md` §7
- **2026-09-23**: **슬라이스 12 구현.** `GET /api/coach/detail`(FR-1~9 · 18) · `profit-plan` `stages[].gapFromCurrent`(FR-16) · `behavior-coach` `warnings[].factCode`/`params`(FR-17). 계약과 다른 점 셋: `signalTrackRecord` 의 `winRate` · `avgReturn` · `maxDrawdown` 이 **nullable**(표본 0 과 매핑 없음 구분 — FR-43 과 같은 규칙), `candidates[].reasons` 는 저장되지 않아 `[]`, `excluded[].reasonCode` = `no_realtime_data`. 저장 추천에 종목 판단 성적을 빌려 오지 않는다 — 추천 블록은 실패사례 출처(`IndicatorTrackRecord`)가 생길 때까지 `failure_cases_missing`. 남음: FR-10 · 13 · 31 · 48 · 54. 근거 `reports/checklists/SRV-REQ-025.md` §8
- **2026-09-23**: **슬라이스 13 구현.** `generate` **202 비동기**(BREAKING — 200 + 추천 본문 → 202 + `{ requestId, requestedAt }`) · 쿨다운 429 + `Retry-After` + `retryAfterSeconds` · `GET /api/coach/generation-status`(FR-10) · profile 영속화 · `unsupportedPersistedFields` 제거(FR-13) · `mode` 없으면 `defaultMode`(FR-48). 남음: FR-19(부분) · 31 · 54. 근거 `reports/checklists/SRV-REQ-025.md` §9
- **2026-09-22**: **슬라이스 10 구현.** explain 인증 · 판단 게이트 먼저(미렌더면 LLM 미호출) · abort · `newsSummary` ≤ 뉴스 수 · Swagger(FR-11 · 12 · 20 · 32 · 50 · 51), preflight `stopLossRate` · `maxLossOfTotalRate` · 손실 원 정수(FR-14 · 19 부분 · 52). 남음: FR-1~10 · 13 · 15~18 · 31 · 48 · 53 · 54. 근거 `reports/checklists/SRV-REQ-025.md` §6
- **2026-09-21**: **슬라이스 2 구현.** `modes.*.zone`(FR-44) · `gaugeTrackRecords`(FR-46 — 지금 심리 구간 한 줄, 표본 0 이면 빠짐). `zone` 은 `preview` 에서도 싣는다(FR-49 는 생략을 허용할 뿐). 남음: `assetType` · FR-48
- **2026-09-21**: **슬라이스 1 구현.** 종목 경로 응답에 `modes.scalp` · `modes.longTerm`(판단 · `signalType` · `renderable` · `blockedReason` · `trackRecord` · `failureCases`) · `disclaimer` 추가, `confidence` 제거(FR-40~43 · FR-45 · FR-47). `failureCases` 항목은 `{ date, symbol, event(signalType 코드), outcome, returnRate }` — 문구 대신 코드와 숫자. 남음: `zone`(FR-44) · `gaugeTrackRecords`(FR-46) · `assetType` · FR-48(`defaultMode` 컬럼 없음) · BFF `mapDecision` 의 `confidence` 정리(`BFF-REQ-025`)
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` D11 ~ D13 반영. `distancePct` → `priceGap` · `distanceFromCurrentPct` → `gapFromCurrent`(D13). `insufficient_sample` 추가(D11). `scope_undecided` → `out_of_scope`(D12)
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 신규 FR-40~54 · `SymbolCoachResult` 계약(모드별 3종 게이트(B10) · `zone`(D2) · `gaugeTrackRecords`(B9) · `validity` · **`confidence` 제거**(D3)), `explain` 3종 동봉 · 뉴스 5줄 · 미렌더 시 LLM 미호출(B3), preflight `stopLossRate`/`maxLossOfTotalRate`(B1), 성적표 분포 · 적중/실패 동등(B17 · B2), 관심 종목 판단 필드 금지(D4). 개정: FR-30(`confidence` 제거 예외), 엔드포인트 표 preflight 행
