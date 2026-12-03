---
id: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > F004 AI 코치 추천 기능 정의 — 3종 세트 게이트 · 성적표 · 익절 플랜 · 범위 제한"
priority: critical
labels: [스키마 정의, 코치, ddd, domain, coach, render-gate, llm, signal-performance]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F004 AI 코치 추천의 도메인 동작을 정의한다. 점수 엔진 · 성적표 · 익절 플랜 · 주문 전 계산 · 행동 기록 · LLM 해설 · 쿨다운 · 종목 판단 경로를 `coach` 컨텍스트 하나로 모으고, 저장 추천의 3종 세트 게이트와 추천 범위 제한을 코드로 강제한다.

서버에는 엔진이 이미 다 있다. `ai-coach`(점수 엔진 468줄 + Gemini explainer) · `signal-performance` · `profit-plan` · `trade-preflight` · `behavior-coach`다. 이 스펙의 일은 그것들을 이관하고, 게이트 · 범위 제한 · 성적표 규칙을 도메인 정책으로 만드는 것이다. 종목 판단은 숨기지 않는다. 판단 · 관측 · 성적 · 실패사례는 늘 나가고, 부족한 것은 꼬리표 `caveats[]` 로 알린다(`FEATURE-017` v2 · `ADR-010` v2).

## Data Definition

### 컨텍스트 통합

기존 5개 모듈이 `coach` 컨텍스트 하나가 된다.

| 기존 | 이관 후 |
|---|---|
| `investment-insight/ai-coach/*` (점수 엔진 · feature extractor · candidate generator · explainer · gemini explainer) | `coach/domain/policy/score` · `coach/infrastructure/GeminiExplainerClient` |
| `signal-performance/*` | `coach/domain/policy/signalPerformance` + `coach/infrastructure/SignalPerformanceProjection` |
| `profit-plan/*` | `coach/domain/policy/exitPlan` |
| `trade-preflight/*` | `coach/domain/policy/preflight` |
| `behavior-coach/*` + `investment-insight/behavior-analysis` | `coach/domain/policy/behaviorFact` |
| `investment-insight/{market-regime,portfolio-state,news-analysis,whale-signal,risk-alert,portfolio-rebalance}` | `market`(regime · news · whale) / `coach`(risk · rebalance) |

| 항목 | 동작 |
|---|---|
| 5개 모듈 통합 (FR-1) | `coach` 컨텍스트를 만들고 위 5개를 통합한다. 점수 엔진 로직을 바꾸지 않는다. 이관만 한다 |
| 변경 금지 목록 (FR-2) | 점수 엔진 · explainer 는 변경 금지 목록이다(글로벌 플랜 6절). 리팩터링 편의로 계산을 바꾸지 않는다 |
| 서비스 분리 (FR-3) | `investment-insight/` 의 12개 서비스를 `coach` · `market` · `indicator` 로 나눈다. 배치는 `SRV-REQ-006` Open Question |
| 응답 동일성 (FR-4) | 이관 전 · 후 응답이 바이트 단위로 같다(스냅샷 테스트) |

### 저장 추천 — 3종 세트 렌더 게이트

저장 추천 카드에는 예외 없이 근거 · 과거 적중률 · 실패사례가 붙는다. 하나라도 없으면 렌더하지 않는다(글로벌 플랜 1-3절). 게이트는 `policy/renderGate.ts` 의 순수 함수다.

```
renderable = hasReasons && hasSignalTrackRecord && hasFailureCases
blockedReason = 'reasons_missing' | 'signal_track_record_missing' | 'failure_cases_missing' | 'insufficient_sample'
```

| 항목 | 동작 |
|---|---|
| 순수 함수 (FR-10) | 게이트를 `coach/domain/policy/renderGate.ts` 의 순수 함수로 만든다. 서비스에 `if` 로 흩뿌리지 않는다 |
| 근거 (FR-11) | `reasons[]` 가 비어 있지 않고 `topCandidateFactors[]` 가 있다 |
| 적중률 (FR-12) | `signalTrackRecord` 가 `null` 이 아니다. `signalType` → 성적표 조회가 성공해야 한다 |
| 실패사례 (FR-13) | `failureCases[]` 가 비어 있지 않다. `IndicatorTrackRecord.missesJson` 에서 온다 |
| 차단은 에러가 아니다 (FR-14) | `renderable: false` + `blockedReason` 을 응답에 담는다 |
| 우회 없음 (FR-15) | 우회 플래그를 만들지 않는다. 관리자 모드 · 디버그 플래그로도 뚫리지 않는다 |
| 홈 요약에도 적용 (FR-16) | 게이트가 홈 요약(`/preview`)에도 적용된다. 홈에서만 렌더되고 상세에서 차단되는 일이 없다 |
| 차단 카운터 (FR-17) | 차단 사유별 카운터를 남긴다(관측성). 초기에 대부분 차단될 수 있고 그것을 알아야 한다 |

- 이 게이트는 저장 추천에만 걸린다. 종목 판단은 게이트가 아니라 꼬리표다(종목 판단 경로 절).
- 저장 추천 게이트의 실제 위치는 `policy/coachDetail.ts` `recommendationGate` 다. `judgmentCaveats` 와 합치지 않았다(표본 기준과 사유 enum 이 다르다).

### 추천 범위 제한 — 법적 포지셔닝

개별 미국 주식 신규 매수 추천은 금지다. 지수 · ETF 단위 또는 보유 종목 관리(비중 · 손절)만 한다(글로벌 플랜 1-3절).

| 항목 | 동작 |
|---|---|
| 생성 단계 거부 (FR-20) | `policy/recommendationScope.ts` 가 `assetType == us_stock` && `action == buy` && 미보유 && 개별 종목이면 거부한다 |
| 지수 · ETF 판정 데이터 (FR-21) | `MarketAsset` 분류 컬럼 또는 화이트리스트가 필요하다. 없으면 보수적으로 전부 거부한다 |
| 국내 주식 제외 (FR-22) | `kr_stock` 은 저장 추천 대상에서 제외한다(실시간 데이터 · 지표 부재). 보유 표시와 비중 경고만 한다. 국내 종목 판단은 F011 슬라이스 4 로 열렸다(`SRV-REQ-040` FR-60~66, `coachDetail.ts`) |
| 제외 사실 응답 (FR-23) | 제외 사실을 응답 `excluded[]` 에 담는다. 화면이 "국내주식은 추천 대상이 아닙니다"를 표시한다 |
| 거부 로그 (FR-24) | 거부된 후보를 로그에 남긴다. 범위 제한이 실제로 작동하는지 확인할 수 있다 |

### 성적표 (`policy/signalPerformance`)

| 항목 | 동작 |
|---|---|
| 신호 유형별 그룹 (FR-30) | `sample` · `winRate` · `avgReturn` · `worstObservedReturn` 을 신호 유형별로 묶는다 |
| 표본 부족 (FR-31) | `sample < 20` 이면 `lowSample: true` 다. 화면이 `표본 부족` 배지를 붙이고 승률을 회색 처리한다 |
| 표본 부족일 때 통과 (FR-32) | 저장 추천은 표본 < 20 이면 `insufficient_sample` 이다(FR-176). 표본 0 은 `signal_track_record_missing` 이다 |
| 피드백 제외 (FR-33) | `coach_feedback` kind 를 성과 샘플에서 제외한다 |
| 샘플 상한 (FR-34) | 샘플은 최대 20개만 응답에 담는다 |
| 데이터 부족 (FR-35) | 데이터 부족이면 `status: insufficient_data` 다 |
| N+1 제거 (FR-36) | 심볼별 가격을 한 번에 받아 계산한다(`DB-REQ-020` FR-10~15). 쿼리 수 200 → 3 이하 |

### 익절 플랜 (`policy/exitPlan`)

| 항목 | 동작 |
|---|---|
| 3단계 (FR-40) | 보유 종목별로 손실 제한 · 1차 익절 · 추세 유지 조건을 준다 |
| `gapFromCurrent` (FR-41) | 현재가와 가격선의 차이를 호가 통화 금액으로, 부호 있게 준다. 화면이 계산하지 않는다. % 필드는 두지 않는다(D13) |
| 내 규칙 기반 (FR-42) | 가격은 내 규칙 기반이다. 목표주가 · 수익률 예측을 만들지 않는다(1-3절) |
| 계산식 유지 (FR-43) | 기존 계산식(`profitRate > 10 ? currentPrice * 0.94 : averageBuyPrice * 0.92` 등)을 바꾸지 않는다. 이관만 한다 |
| `Decimal` (FR-44) | 계산을 `Money` · `Decimal` 로 올린다. 이전에는 `Float` 산술이었다 |
| 3자산군 (FR-45) | `assetType` 을 `crypto` 에서 3자산군으로 넓힌다. `where: { assetType: 'crypto' }` 하드코딩이 없다 |

### 주문 전 계산 (`policy/preflight`)

| 항목 | 동작 |
|---|---|
| 계산 항목 (FR-50) | 진입 후 비중 · 상한 초과 여부 · 최대 손실 · 손익비를 계산한다. "잔여 현금"은 없다(입금 · 현금 기록이 없다 — ADR-002, 감사 문서 B13). 대신 총자산 대비 최대손실을 더한다(FR-152) |
| 게이트 · 차단 없음 (FR-51) | 계산 표시 전용이다. `blocked` · `allowed` 같은 필드를 만들지 않는다 |
| 주문 실행 없음 (FR-52) | 이 정책에 주문 관련 Port 가 없다 |
| 기존 계산 유지 (FR-53) | 기존 계산을 바꾸지 않는다. 이관만 한다 |

### 행동 기록 (`policy/behaviorFact`)

| 항목 | 동작 |
|---|---|
| 사실 근거 변환 (FR-60) | 편향 판정을 사실 서술 문장의 근거로 변환한다. 서버는 코드 + 수치만 주고 문구는 프론트가 만든다 |
| 인격 평가 금지 (FR-61) | "당신은 패닉셀러입니다" 같은 문장을 서버가 만들지 않는다 |
| 하위 호환 (FR-62) | 기존 `behavior-coach` 응답 계약을 유지하고 `factCode` + `params` 를 추가한다 |
| 최소 거래 수 (FR-65) | 거래 수 < 3 이면 `insufficient_data` 다 |

- 거래 단위 라벨러(`application/api` 공개)는 만들지 않는다. 소비처인 F001 청구서가 삭제됐다(ADR-002). 기존 집계 판정 + `factCode` / `params` 로 충분하다.

### LLM 해설

| 항목 | 동작 |
|---|---|
| 프롬프트 (FR-70) | 기존 `ai-coach-gemini-explainer` 를 쓴다. 프롬프트를 재작성해 3종 세트 숫자를 주입하고 문장만 생성하게 한다 |
| 숫자는 주입 (FR-71) | LLM 이 숫자를 만들지 않는다. 점수 · 승률 · 금액을 프롬프트에 주입한다 |
| 폴백 (FR-72) | 실패하면 규칙 기반 문장으로 폴백한다(기존 `ai-coach-explainer.ts` 재사용). `explanation.source: 'rule'` |
| 확신 표현 금지 (FR-73) | 프롬프트에서 금지하고 후처리로도 검사한다. "확실" · "무조건" · "보장" · "100%" |
| 목표주가 금지 (FR-74) | 목표주가 · 수익률 예측을 프롬프트와 후처리 양쪽에서 금지한다 |
| 식별자 미포함 (FR-75) | 프롬프트에 계좌 식별자 · 거래소 키를 넣지 않는다. 금액은 필요한 범위만 넣는다 |
| 원문 로깅 금지 (FR-76) | 프롬프트 · 응답을 원문 로깅하지 않는다. 토큰 수와 지연만 남긴다 |
| 트랜잭션 밖 (FR-77) | LLM 호출은 트랜잭션 밖이다 |
| 생성 시 1회 (FR-78) | 해설을 생성 시 1회 만들고 저장한다. 매 요청마다 부르지 않는다 |

### 쿨다운

| 항목 | 동작 |
|---|---|
| 5분 쿨다운 (FR-80) | 수동 재생성은 5분 쿨다운이다. `CoachGenerationLog.requestedAt` 으로 판정한다. 기준은 받아들인 수동 요청이다(거부는 늘리지 않고, 실패는 건다) |
| 429 (FR-81) | 초과하면 429 이고 남은 시간을 응답에 담는다 |
| 설정값 (FR-82) | 쿨다운은 설정값이다. env `COACH_REGENERATE_COOLDOWN_SECONDS`. 판정은 `policy/generationCooldown.ts` |
| 워커 제외 (FR-83) | 워커 생성은 쿨다운 대상이 아니다 |
| 실패 로그 (FR-84) | 실패 · 거부 요청도 로그에 남긴다 |

### 점수 해석

| 항목 | 동작 |
|---|---|
| `scoreNote` (FR-90) | 응답에 `scoreNote` 를 담는다. "점수는 확률이 아닙니다"를 화면이 표시할 근거다 |
| 확률 변환 금지 (FR-91) | 점수를 확률로 바꾸는 코드를 만들지 않는다 |

### 종목 판단 경로 — 투자 화면 우측 패널 · 상세 분석 페이지

`FEATURE-004` 는 `FEATURE-000` FR-33(우측 프리뷰 AI 카드)을 이관받아 우측 AI 코치 패널로 키웠다. 서버 쪽 출발점은 `GetSymbolCoach`(`src/coach/application/GetSymbolCoach.ts`)다. 이미 두 모드 판단(`dualDecision`)을 한 번에 만든다. 근거는 `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` D2 · D3 · D4 · D7 · B1 · B3 · B9 · B10 · B17 · B18 · B39 · D11 · D12 · D13.

#### A. 모드 판단과 신뢰도

| 항목 | 동작 |
|---|---|
| 두 모드 함께 (FR-100) | 두 모드를 늘 함께 계산해 `modes.scalp` · `modes.longTerm` 으로 내려보낸다. 화면이 모드를 바꿔도 서버를 다시 부르지 않는다(`dualDecision` 설계) |
| 중립 라벨 4종 (FR-101) | `review_short_opportunity`(단타 기회 후보) · `review_accumulation`(장기 모아가기 후보) · `wait`(관망) · `avoid`(지금은 피하기). "매수" · "매도" 명령형 라벨을 만들지 않는다(`modeDecision.ts`) |
| 신뢰도 없음 (FR-102) | `makeModeDecision` 의 `confidence`(`0.45 + score/200`)를 응답 타입에서 뺀다. `CoachExplanationInput.confidence`(Gemini 입력)도 뺀다. 점수 + `scoreNote` + 3종이 대신한다 |
| 유효시간 단일 표기 (FR-103) | 서버가 정한 하나의 표기다. `timeframe`(`24h` · `30d` — 채점 기간과 같다)을 `validity.code` 로 싣는다. 해설(`CoachExplanation.timeframe`)도 LLM 이 만들지 않고 이 값을 주입한다. 화면 자체 값(프로토타입 "25분 / 30일")을 쓰지 않는다 |
| 모드별 3종 (FR-104) | 모드마다 `trackRecord` · `failureCases` 를 늘 싣는다. 막힘 대신 `caveats[]`(`judgmentCaveats`)를 붙인다. 저장 추천 `renderGate` 는 그대로다 |
| 3종의 출처 (FR-105) | 근거 = `reasons[]`(비어 있지 않음). 적중률 = 매핑 표(FR-130)로 찾은 `<mode>.<action>` 성적표. 실패사례 = 같은 `<mode>.<action>` 스냅샷 중 빗나간 것(FR-134 · D11). `IndicatorTrackRecord` 를 쓰지 않는다 |
| 항상 200 (FR-106) | 200 이고, 게이지 · 뉴스 · 바이존과 판단 블록이 늘 응답한다. 부족한 것은 꼬리표만 붙는다 |
| 판단 스냅샷 (FR-107) | 워커가 추적 자산(D8 — 최대 10 + 보유) × 2모드 판단을 남긴다. 스냅샷은 `InvestmentInsight(kind: symbol_judgment)` upsert 가 아니라 별도 표 `SymbolJudgmentSnapshot`(`symbol_judgment_snapshots`)이다(`DB-REQ-017` FR-50~53). 스냅샷이 없으면 종목 경로 성적표 표본이 영원히 0이다 |
| 헤드라인 (FR-108) | 헤드라인 문구(`headline`)에 확신 표현 · 목표가 · 수익률이 없다. 사실 서술이다. 단타 "손절 기준이 없는 진입은 손실 폭을 미리 정하지 못합니다." 장기 "나눠 들어가면 한 번에 들어갈 때보다 가격 변동 위험이 작습니다." |

#### B. 스마트 바이존 — 보유 = 내 규칙 가격, 미보유 = 관찰 구간

| 항목 | 동작 |
|---|---|
| 판별 필드 (FR-110) | 모드별 `zone` 을 싣는다. 판별 필드 `kind` 는 `held_rule` · `observation` · `unavailable` 중 하나다 |
| `held_rule` 보유 (FR-111) | `calculateProfitPlan`(`domain/policy/profitPlan.ts`)의 3단계를 그대로 쓴다. `protect_loss`(손실 제한) · `first_profit`(1차 익절 검토) · `trend_hold`(추세 유지 = 평단 × 1.25, 스토리보드의 "2차"). 각 단계에 `price` · `priceGap`(현재가와의 가격 차이, D13) · `ratio`. 계산식을 바꾸지 않는다(FR-43) |
| `observation` 미보유 (FR-112) | 과거 가격 분포 기반 관찰 구간 `lower` · `mid` · `upper` + `ruleCode` + `lookback` + `sample`. 기본 규칙: 단타 = 최근 24시간 `m5` 종가의 20 · 50 · 80 백분위, 장기 = 최근 1년 일봉 종가의 20 · 50 · 80 백분위. 가격 목표가가 아니다. 최소 표본은 기대 캔들 수의 절반이다 |
| 예측 아님 (FR-113) | 둘 다 `notPrediction: true` 를 싣는다. 화면이 `예측 아님` 라벨을 붙일 근거다 |
| 수익률 필드 없음 (FR-114) | 수익률 % 필드를 만들지 않는다. 현재가와의 거리는 `priceGap`(금액)뿐이고 거리 % 도 없다(D13). 이름 · 문서에서 "수익"이라 부르지 않는다. 예상 도달 시점 · 확률 필드는 0건이다 |
| `unavailable` 사유 (FR-115) | `us_stock` · 미보유 · 지수/ETF 아님 → `unavailable`(`out_of_scope`). `kr_stock` → `unavailable`(`excluded_asset`). 가격 이력 부족 → `unavailable`(`insufficient_price_history`) |
| 보유 판정 (FR-116) | 보유 판정 · 평단은 `PortfolioProbe`(기존 `PortfolioTransaction` 집계)에서 온다. 원장 확장 없음(ADR-002) |
| 구간 스냅샷 (FR-117) | 워커가 구간 스냅샷을 `type: smart_buy_zone` 으로 남긴다(`DB-REQ-017` FR-30). 옛 예측형 매수존(매수 적정가 · 수익률) 로직을 되살리지 않는다(Should) |

#### C. 게이지 아래 적중률 한 줄

| 항목 | 동작 |
|---|---|
| 응답 형태 (FR-120) | `gaugeTrackRecords[]` 를 싣는다. `{ gauge, bucketCode, currentValue, horizonDays: 30, sample, p25, median, p75, positiveRate, lowSample }` |
| 사전 집계 (FR-121) | 값은 `GaugeTrackRecord` 사전 집계에서 읽는다(`DB-REQ-017` FR-55). 입력 = `MarketSentiment` 이력 + `PriceHistory` → "이 구간에 들어간 뒤 30일 수익률 분포" |
| 표본 부족 (FR-122) | `sample < 20` 이면 `lowSample: true` 다. 표본 0 이면 그 게이지 항목을 `null` 로 둔다(한 줄이 사라진다) |
| 과거 분포 (FR-123) | 이 값은 과거 분포다. "앞으로 +X%" 로 읽히는 필드명 · 문구를 서버가 만들지 않는다. 문구는 프론트(`예측 아님` 포함)가 만든다 |
| 게이지 종류 (FR-124) | `sentiment` 는 Must, `smart_money`(대량 체결 순매수 구간)는 같은 계약으로 Should 다 |

#### D. `signalType` ↔ 성적표 ↔ 실패 이력 매핑 표

매핑은 데이터로 시드한다(`DB-REQ-019` FR-20~24 · FR-45). 아래가 시드의 원본이고 12행이다.

| 판단 경로 | 입력 | `signalType` | 성적표 표본 (`signal-performance?groupBy=signalType`) | 실패 이력 (`IndicatorTrackRecord`) |
|---|---|---|---|---|
| 저장 추천 (코치 리포트 · 홈) | `recommendation.action` | `coach.buy` · `coach.sell` · `coach.hold` · `coach.rebalance` | `kind = recommendation` 행 | `signalTypes` 에 포함된 레코드 |
| 종목 판단 · 단타 | `modes.scalp.action` | `scalp.review_short_opportunity` · `scalp.review_accumulation`* · `scalp.wait` · `scalp.avoid` | `kind = symbol_judgment` · `mode = scalp` 행 | 같은 행 중 빗나간 것 (D11) |
| 종목 판단 · 장기 | `modes.longTerm.action` | `long_term.review_short_opportunity`* · `long_term.review_accumulation` · `long_term.wait` · `long_term.avoid` | `kind = symbol_judgment` · `mode = long_term` 행 | 같은 행 중 빗나간 것 (D11) |

\* 현재 `makeModeDecision` 은 단타에서 `review_accumulation`, 장기에서 `review_short_opportunity` 를 내지 않는다. 시드에는 두되 표본이 0이다.

| 항목 | 동작 |
|---|---|
| 표가 계약 (FR-130) | 위 표를 이 스펙의 계약으로 둔다. 기존 fallback 체인(`signalKey ?? payload.mode ?? recommendation.action ?? 'ai_coach'`)을 신규 코드에서 쓰지 않는다 |
| 매핑 없음 (FR-131) | 매핑이 없거나 실패 이력이 연결되지 않은 `signalType` 은 에러가 아니다. 저장 추천은 차단, 종목 판단은 꼬리표(`track_record_unavailable`)다 |
| 표본 0 (FR-132) | 표본이 없어 비어 있는 초기 상태는 정상이다. 응답에 `trackRecord.sample: 0` 을 그대로 싣고(`null` 과 구분), 화면이 "표본이 쌓이는 중"을 보여줄 근거를 준다 |
| 경로별 카운터 (FR-133) | 차단 사유별 카운터(FR-17)를 경로별(저장 추천 / 종목 판단 × 모드)로 나눈다 |
| 사후 결과 (FR-134) | 종목 판단의 적중률 · 실패사례는 `symbol_judgment` 스냅샷의 사후 결과에서 온다(D11). 관찰 기간이 끝난 스냅샷마다 진입가(스냅샷 시각 종가)와 기간 끝 종가로 결과를 매긴다. `IndicatorTrackRecord` 를 읽지 않는다. 판단 근거(RSI · 심리 · 대량 체결)와 다른 신호의 실패를 붙이지 않는다 |
| 적중 판정 (FR-135) | 관찰 기간은 단타 24시간 · 장기 30일이다(B39 — 2026-09-21 사용자 확정). `review_*` 는 기간 수익률 > 0, `avoid` 는 ≤ 0, `wait` 는 절댓값이 단타 2% · 장기 10% 안이면 적중이다. 규칙은 `domain/policy` 순수 함수 하나에 둔다 |
| 표본 독립성 (FR-136) | 같은 종목 · 모드 스냅샷은 관찰 기간 안에서 첫 1건만 표본으로 센다(1시간 버킷이 겹쳐 표본이 부풀지 않게) |
| 표본이 모자랄 때 (FR-137) | 표본 < 20 이어도 막지 않는다. `trackRecord.sample` 은 실제 값을 싣고, 같은 판단 유형의 과거 검산 성적 · 사례로 채운다("과거 시세로 검산" 라벨 · 라이브 수와 섞지 않음). 표본 ≥ 20 인데 빗나간 것이 0건이어도(`failure_cases_missing`) 같은 방식으로 채운다. 실패 없는 성적은 표본이 치우친 신호다. 검산까지 비면 결함 꼬리표다(`ADR-010` v2) |
| 피하기의 근거 (FR-138) | 피하기의 근거는 `reasons ∪ risks` 다(2026-09-21 사용자 확정). 피하기는 위험 신호가 곧 이유라 `makeModeDecision` 이 `risks` 에만 넣는다. 나머지 판단은 `reasons` 만 근거로 센다. 규칙은 `judgmentEvidence` 한 곳이다 |

#### E. 해설

| 항목 | 동작 |
|---|---|
| 즉석 해설 (FR-140) | 즉석 해설(`POST /api/ai-coach/explain`)은 `modeReasoning` · `keyDrivers` · `risks` · `newsSummary`(최대 5줄) · `disclaimer` 를 준다. 예상 수익 범위는 없다(`GeminiCoachExplainer` · `CoachExplanation` 에서 2026-09-18 제거 — 되살리지 않는다). 해설 · preflight(`stopLossRate` · `maxLossOfTotalRate` · 목표가 선택)는 `ExplainCoachDecision.ts` · `domain/policy/preflight.ts` 에 구현됐다 |
| 3종 동봉 (FR-141) | 해설 응답에 같은 종목 · 모드의 `trackRecord` · `failureCases` 를 함께 싣는다. 해설은 판단에 걸리지 않고 늘 나간다. 4단 대체다(최신 AI → 직전 AI + 시각 → 사실 표 틀 문장 → "특이 소식 없음" + 판정 근거). 3종 · `caveats[]` 를 함께 싣는다(`FEATURE-017` v2 FR-2) |
| 기사만 요약 (FR-142) | `newsSummary` 는 입력으로 준 기사(`news[]`)만 요약한다. 기사가 0건이면 빈 배열이다 |

#### F. 주문 전 체크

| 항목 | 동작 |
|---|---|
| 목표가 선택 입력 (FR-150) | 목표가(`takeProfitPrices`)는 선택 입력이다. 서버가 기본값을 채우지 않는다. 없으면 `riskRewardRatio: null` 이다 |
| 주문 필드 없음 (FR-151) | 주문 · 외부 링크 필드를 만들지 않는다(`orderExecution: false` 사실 서술만 유지) |
| 총자산 대비 최대손실 (FR-152) | `maxLossOfTotalRate` = `maxLossAmount / totalValue` 를 추가한다. 서버 계산, 원 단위 · 비율 |
| 손절 환산 (FR-153) | 손절 칩(−1.5 · −3 · −5 · −8 · −12%)은 화면이 `stopLossRate` 로 보내고, `stopPrice` 환산은 서버가 한다 |

#### G. 코치 리포트 · 추천 근거 상세

| 항목 | 동작 |
|---|---|
| 30일 수익률 분포 (FR-160) | 성적표 그룹 응답에 신호 후 30일 수익률 분포를 싣는다. 구간별 표본 수(`≤−20% · −20~−10 · −10~0 · 0~10 · 10~20 · ≥20%`) + 하위 25% · 중앙값 · 상위 25%(B17). 과거 분포이고 예측이 아니다 |
| 적중 · 실패 같은 모양 (FR-161) | 실패 이력과 적중 이력을 같은 모양으로 싣는다(`hits[]` · `misses[]` 같은 필드 구조, 같은 상한 3건). 한쪽만 요약하지 않는다(B2) |
| 서버 계약 불변 (FR-162) | 코치 탭은 대화 + 추천 카드, F004 섹션은 코치 리포트로 간다(B15). 서버 계약은 바뀌지 않는다(`/api/coach/detail` 그대로) |

#### H. 그 밖의 규칙

| 항목 | 동작 |
|---|---|
| 관심 종목에 판단 없음 (FR-170) | 관심 종목 목록 응답에 판단 · 신호 필드를 붙이지 않는다(D4). 판단은 종목 판단 경로에서만 나간다 |
| 알림 범위 밖 (FR-171) | 알림 만들기 · 사용자 조건 알림(B19)은 이 스펙에 없다 |
| 라이브 표본만 (FR-172) | 판단 게이트 · 성적 · 실패사례 · 성적표는 `sample_origin = live` 표본만 센다(C06 · `DB-REQ-017` FR-60). 로컬에서 합성 표본을 세려면 `JUDGMENT_COUNT_SYNTHETIC=true` 다. 운영에서 켜면 기동이 막힌다. 워커의 간격 · 채점 대상은 설정과 무관하게 늘 `live` 다. 저장소가 출처로 거른다(`PrismaSymbolJudgmentStore` 생성자 인자, 조립은 `composition.ts`) |
| 모드별 봉 (FR-173) | (F010 슬라이스 0) 판단 지표는 모드별 봉이다. 단타 1시간봉 · 장기 일봉 · 국면(BTC) 일봉(`COACH_INDICATOR_TIMEFRAME` · `REGIME_INDICATOR_TIMEFRAME`). 지표 결측(`technical_indicator`)도 모드별로 판정한다. 채점 종가는 단타 5분봉 · 장기 일봉(`JUDGMENT_PRICE_TIMEFRAME`)이고 `closeAtOrAfter` 는 주기 없이 부를 수 없다 |
| 수수료 경계 · 초과 적중률 (FR-174) | (F010 슬라이스 0) 적중 경계는 왕복 수수료 0.1%(`ROUND_TRIP_COST`)다. 후보 `r > 0.001` · 피하기 `r ≤ 0.001` · 관망은 FR-135 그대로다. 성적표(`trackRecord` · 성적표 그룹)에 같은 자산군 · 모드 판단 풀(행동 무관)의 비용 넘겨 오른 비율(`alwaysUpRate`)과 초과 적중률(`excessWinRate` = 적중률 − 기저율)을 싣는다. 후보는 "항상 오른다" 대비, 피하기는 "항상 안 오른다" 대비, 관망은 `null` 이다. 기존 채점 행은 마이그레이션 `20260928100100` 이 같은 규칙으로 재판정한다 |
| 저장 추천 불변 원장 (FR-175) | (F010 슬라이스 0) `GenerateCoachRecommendation` 이 추천 1건마다 `coach_recommendation_snapshots`(`DB-REQ-017` FR-61)에 사용자 · 종목 · 행동 · 점수 · 근거 · 진입 시세를 쓴다. 같은 사용자 · 종목 · 행동은 30일에 1건이다. 기록 실패는 추천을 막지 않는다. `EvaluateCoachRecommendations` 가 30일 뒤 일봉 종가로 채점한다(`buy` > 0.1% · `sell` < −0.1% · `hold` · `rebalance` ±10%). 판정 워커(`investment-insight`)가 종목 판단 다음에 돈다 |
| 저장 추천 성적 출처 (FR-176) | (F010 슬라이스 0) 저장 추천의 적중률 · 실패사례는 FR-175 원장에서만 온다. `signal-performance` · 코치 상세 `signalTrackRecord` · `failureCases` 모두 그렇다. "판단 뒤 첫 종가 vs 최신 종가" 경로(`collectPerformanceSamples`)는 없다. 표본 < 20 이면 `insufficient_sample`(FR-137 과 같은 기준)이고, 표본 0 은 `signal_track_record_missing` 이다. FR-32 의 표본 1건 통과 기본안은 폐기했다 |
| 대형 체결 수집 (FR-177) | (F010 슬라이스 1) `market` `CollectWhaleTrades` 가 5분마다 24시간 거래대금 상위 50 + 관심 종목을 돈다. 심볼마다 지난 회차에 훑은 마지막 체결 뒤부터 업비트 `/trades/ticks` 를 `cursor` 로 넘겨(10쪽 상한, 넘으면 `truncated`) 5천만원 이상 체결을 전부 저장한다. 체결 시각(`traded_at`, 발생) · 체결 id(`sequential_id`, 중복 방지)를 쓴다. 재기동 뒤 첫 회차는 1시간까지만 거슬러 간다. `/smart-money` 저장의 10건 상한은 없다. 코치 최근 대형 체결 조회는 발생 시각 순이다 |
| 예측 원장 발행 (FR-178) | (F010 슬라이스 1) `coach` `PublishJudgmentLedger` 가 추적 종목 × 두 모드 판단을 UTC 날마다 한 번 `judgment_ledger` 에 쓴다(그날 이미 쓴 조합은 재료도 다시 모으지 않는다). 행: 규칙 버전(`mode-decision@1`) · 점수 · 행동 · 항목별 기여(`scoreModeDecision` — 재료 없으면 `value: null`) · 재료 값과 발생 시각(시세 · 심리 · 모드 봉 지표 · 대형 체결 최이른/최늦은) · 판단 시각 · 모드별 결측 · BTC 국면(`detectMarketRegime`, BTC 일봉 RSI + 공포탐욕) · 진입가 · 진입가 시각. 판단 계산은 화면 · 스냅샷과 같은 함수다. 항목 기여는 응답에 싣지 않는다 |
| 규칙 `mode-decision@2` (FR-179) | (F010 슬라이스 1) 사전등록 `rule-ic@1` 판정을 반영한다. 단타 24시간 변화(>3% −12 · <−3% +10) · 단타 심리(≥70 −5 · ≤35 +4)는 부호를 반전하고, 대형 체결(두 모드) · 장기 심리는 가중 0 이다. 가중 0 항목은 점수 · 근거 문장 · 해설 사실에서 빠지고 값은 원장 기여로만 남는다(`SCORED_ITEMS`). 장기 24시간 · 일봉 RSI · 단타 1시간 RSI · 결측 감점은 유지한다. 근거 문장은 점수 방향과 같은 칸에 둔다(감점 = 위험 · 가점 = 근거). 후보 문턱 70 · 관망 50 은 그대로다(표본 안에서 낮춰 보면 후보 칸 시장 대비 초과 수익 0). 그래서 지금 근거로는 후보가 나오지 않는다. 스냅샷 · 원장에 규칙 버전이 남고, 성적표는 현재 버전만 센다(합성은 예외). v2 성적은 백테스트로 주장하지 않는다 |
| 익절 계획 변동성 (FR-180) | (F010 슬라이스 2) `calculateProfitPlan(holding, annualizedVolatility)` — 변동성이 있으면 손절 평단 × e^(−1σ) · 1차 익절 × e^(+2σ) · 추세 유지 × e^(+3σ)다. σ = 연율 σ × √(20/365)(삼중 장벽 라벨과 같은 정의, 사전등록 `regime-gate@1` [stops]). +1σ 넘으면 손절을 현재가 −1σ 로 올리고, +2σ 넘으면 1차 익절이 현재가다. 상태 문턱도 σ(−1σ 손절 검토 · +1σ 손절선 올리기 · +2σ 익절 검토)다. 변동성이 없거나 막히면 예전 고정 비율 그대로다(특성화 테스트 유지). 결과에 `basis`(`volatility` · `fixed`) · `sigmaHorizon` 이 붙는다. 세 화면(익절 계획 목록 · 보유 zone · 코치 상세 `exitPlans`)이 같은 함수를 쓴다. 변동성은 `ForecastReader.symbolRisk` 한 쿼리이고 실패하면 고정이다. 경고 문구는 상태에서 나온다 |
| 원장 재료에 국면 · 변동성 (FR-181) | (F010 슬라이스 2) `PublishJudgmentLedger` 가 `materials.market`(BTC 200일선 위 여부 · HMM 고변동 확률 · 365일 낙폭 · 관측 시각 — `forecast.v_market_regime`) · `materials.risk`(연 변동성 · 90일 BTC 베타 — `v_realized_vol`)를 남긴다. 점수에 쓰지 않는다(같은 재료면 점수 동일). 읽기 실패는 그 칸만 `null` 이다. jsonb 칸 추가이고 마이그레이션은 없다. 과거 행은 칸이 없다 |
| 목표 비중 안내 (FR-182) | (F010 슬라이스 5) `GET /api/coach/target-weights` — 확률 없음. 대상 = 보유 코인 ∪ {BTC, ETH}. 규칙(사전등록 `target-weight@1` [rule]): 역변동성 s_i = (1/σ_i)/Σ(1/σ_j) · 묶음 σ = Σ s_i σ_i(상관 1, 상한) · 노출 = min(1, 목표 σ ÷ 묶음 σ) · w_i = min(노출 × s_i, 한 종목 상한). 상한에 잘린 몫은 현금이다. 구현은 `coach/domain/policy/targetWeight.ts` 이고 Python `domain/target_weight.py` 와 같은 고정 벡터로 테스트한다. 방향 판단 · 기대 R · 켈리 · 확률은 없다(`meta-model@1` · `@2` 미채택) |
| σ 의 출처 (FR-183) | σ 는 `v_realized_vol.ewma`(EWMA λ 0.94 연율 그 자체)다. 사이즈 계산의 `annualized`(QLIKE 게이트 통과분)를 쓰지 않는다. 등록 [protocol] 이 게이트 없는 EWMA 로 정했고 백테스트도 그렇게 돌았다. ETH 가 `no_skill_vs_baseline` 으로 `annualized` 가 없어 BTC 한 종목만 비중을 받는 문제가 있었고 `c95d78c` 로 고쳤다. σ 가 없는 종목(이력 부족 · 시세 끊김 · 3일 넘게 낡음)은 `excluded[]` + 사유로 두고 0 으로 채우지 않는다 |
| 전체 = 투자금 (FR-184) | 전체는 투자금(현금 포함)이다. 프로필 `investableCapital`(`DB-REQ-031` FR-9, `PUT /api/coach/risk-budget` `investableCapital`, 0 초과 · 1조 이하 · `null` 은 지움)을 쓴다. 없으면 코인 평가금 합을 전체로(`basis: crypto_value`), 투자금이 보유보다 작으면 보유 합(`capitalBelowHoldings`), 둘 다 없으면 `status: no_capital` 이다(비중 % 만 뜻이 있다). 앱은 현금을 모른다. 수동 입력이고 계좌 연동은 없다 |
| 행 · 합계 (FR-185) | 종목마다 목표 · 지금 비중 · 차(원 · 수량 — 부족은 내림, 초과는 올림) · 상태 `under`/`over`/`at`(차가 업비트 최소 주문 5,000원 미만이면 `at`) · 손절선 = 기준가 × exp(−σ√(20/365))(익절 계획 −1σ 와 같은 정의) · 목표 비중으로 들고 손절선에 닿을 때 손실(양쪽 수수료 0.05%, 갭 없음)을 준다. 합계는 목표 · 지금 노출 · 현금 몫 · 묶음 σ · 목표 BTC 베타 합(베타 있는 종목만 + `betaCoveredWeight`) · 모두 손절선에 닿을 때 손실 ÷ 이번 달 남은 손실 예산(게이지와 같은 `loadRiskSnapshot`)이다. 무효화 3조건은 `expiresAt` 다음 월요일 00:00 UTC(09:00 KST, 백테스트 리밸런스 날) · `sigmaBand` σ ±25% · `stopPriceKrw` 다. 지시 문구는 없고 숫자와 상태 코드만 준다 |
| 3종 고지 상시 (FR-186) | 근거는 행마다 σ · 규칙(목표 σ · 기본값 여부 · 상한)이다. 과거 성적 · 실패 사례는 `targetWeightRecord.ts` 상수다. 리포트 core(BTC · ETH) 1차 기록 5개 중 사용자 목표 σ 에 가장 가까운 것(같은 거리면 작은 쪽) · BTC 보유 · `claims`(덜 빠짐 · 타이밍 · 목표 근처 — 등록 [claims] 판정 그대로) · 놓친 상승 3 · 잃은 달 3 이다. 테스트가 리포트 표 · 실패 사례 달과 상수를 대조한다. σ 가 있는 종목이 없으면 `renderable: false` · `blockedReason: no_volatility` 이다. `orderExecution: false` |
| 알트는 규칙 밖 (FR-187) | (target-weight@2) 사전등록 `target-weight@2` [alt_share.adopt] 결과 채택이 없어 `TARGET_WEIGHT_ALT_SHARE = null` 이다. 규칙 대상은 BTC · ETH 뿐이고 보유 알트는 `excluded[]`(`reason: no_record`, 평가금 포함)로만 나간다. 목표 0 을 `over` 로 두면 매도 지시가 되므로 부족 · 초과 · 금액을 만들지 않는다. core 비중은 보유 알트와 무관하고 라이브 원장 모델 포트폴리오(`v_target_weight_live`)와 같은 비중이다. `totals.outsideRuleWeight` = 규칙 밖 보유 평가금 ÷ 전체 |
| 쓸 수 있는 돈 안에서만 (FR-188) | `fundable` = max(0, 전체 − 코인 평가금) + core 초과분이다. 부족 합이 넘치면 부족 행의 원 · 수량을 같은 비율로 줄이고 `gapCapped: true` 다. 줄인 값이 최소 주문(5,000원) 미만이면 `status: no_room` 이다. 목표 비중 자체는 줄이지 않는다. 알트를 팔아 core 를 채우는 계산이 나오지 않는다 |
| 알트 몫 판정 기록 (FR-189) | 상수 `TARGET_WEIGHT_ALT_SHARE_RECORD` 는 리포트 `target-weight-target-weight-2-2026-09-29.md` 의 0.15 행(a 0.10 · 0.20 ΔCalmar [점, 하한, 상한] · CAGR · core CAGR) · `adopted: null` · `survivorshipBias: true` 다. 테스트가 리포트 판정 줄 · CI 칸과 대조한다(소수 2자리 허용). 응답 `altShare` |
| core 라이브 성적 (FR-190) | `ForecastReader.targetWeightLive(target)` 가 `forecast.v_target_weight_live`(`DB-REQ-029` FR-21)의 사용자 목표 σ 에 가장 가까운 등록 목표 한 행을 읽는다(PK 인덱스 · 0.015ms). 응답 `live`(첫 리밸런스 2026-10-05 전이면 `null`) · `liveMinWeeks` 30 · `recordSource` = 라이브 `nWeeks ≥ 30` 이면 `live`, 아니면 `backtest` 다 |
| 거래소 투자유의 (FR-191) | (F010 슬라이스 6) 판정은 내고 꼬리표 `{reason: exchange_warning, cautions, checkedAt}` 를 붙인다(`FEATURE-017` v2). `GetSymbolCoach` 가 `ForecastReader.marketWarnings([symbol])`(`forecast.v_market_warning`, `DB-REQ-029` FR-22, 3일 신선도)로 읽는다. 읽기 실패 · 스냅샷 없음 · 3일 넘음은 막지 않는다(fail-open — 모르는 것을 유의로 지어내지 않는다). 원장(`judgment_ledger` · 판단 스냅샷)은 그대로 쓴다. 규칙을 재는 기록이지 화면이 아니다 |
| `exchangeFlag` (FR-192) | 응답 `exchangeFlag: { warning, cautions[], fetchedAt } \| null` 이다. 주의(caution)만 켜졌으면 판정은 그대로 나가고 소비처가 코드로 한 줄을 고른다. 코드는 업비트 원문 5종 그대로다(`PRICE_FLUCTUATIONS` 등) |
| 추천 후보에서 투자유의 제외 (FR-193) | `withoutExchangeWarning(ranked, flags)` 로 추천 후보에서 투자유의 종목을 뺀다(순위 유지, 보유 종목의 매도 후보 포함). `GenerateCoachRecommendation` 이 같은 포트로 읽고 실패는 빈 맵이다 |
| 재료 신선도 꼬리표 (FR-194) | (F010 슬라이스 7) 재료가 멈추면 판단은 보이고 꼬리표 `{reason: stale_inputs, items: [{item, lastAt}]}` 가 붙는다. 화면은 "n일 전 값" 문장을 쓴다. 해설도 막지 않는다(4단 대체, `FEATURE-017` v2). 기준은 `domain/policy/inputFreshness.ts`: 시세 30분(`PRICE_STALE_AFTER_MS`) · 단타 1시간봉 지표 3시간 · 장기 일봉 지표 3일(`INDICATOR_STALE_AFTER_MS`)이고 지표는 봉 시작 시각 기준이다. 근거는 2026-10-07 로컬 실측(1시간봉 지표 ≤ 2시간 · 일봉 ≤ 48시간 · 시세 ≤ 1분)이다. 점수 계산은 바꾸지 않는다(사전등록 `rule-ic@1` · `mode-decision@2` 라이브 채점이 화면과 같은 규칙이어야 한다). 시각을 모르는(`null`) 재료는 오래됐다고 하지 않는다(없음은 `missingData`). `GetSymbolCoach` 와 `ExplainCoachDecision`(해설)이 같은 기준을 쓴다. 판단 원장(`PublishJudgmentLedger`)은 신선도와 무관하게 그대로 발행한다(사전등록 표본 선택을 바꾸지 않는다). 시장 심리는 넣지 않았다. 워커가 아니라 market-intelligence API 호출 때만 계산돼 로컬에서 2026-09-30 뒤로 멈춰 있다 |
| 목표 비중의 낡은 시세 (FR-195) | `GetTargetWeights` 는 30분 넘은 시세를 없는 것으로 본다. 그 종목은 `excluded`(`price_unavailable`)이고, 보유 평가가도 같은 시세라 대신 쓰지 않는다 |
| 목표 비중 막힘 사유 (FR-196) | 목표 비중이 하나도 안 나오면 사유를 가른다. 멈춘 시세가 있었거나 σ 배치(`v_realized_vol` 최대 `as_of`, reader 메서드 `volatilityAsOf()`)가 3일 넘게 멈췄으면 `blockedReason: stale_inputs`, 아니면 `no_volatility` 다. `volatilityAsOf` 는 σ 가 하나도 없을 때만 읽는다(정상 경로 쿼리 추가 0) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: 본문은 지금 기준만 남겼다. 수용 기준(Acceptance Criteria) 절은 없앴다 — 내용은 본문 동작 표와 같다. 검증 항목 요지: 5개 모듈 통합 · 점수 엔진 응답 스냅샷 동일 · 게이트 순수 함수 · 우회 플래그 0 · 홈 요약 게이트 · 차단 카운터 · 미국 개별 주식 신규 매수 0 · 지표/ETF 데이터 없으면 거부 · 성적표 쿼리 수 200 → 3 이하 · 익절 계산식 이관 전 · 후 같음 · 익절 `Decimal` · `crypto` 하드코딩 0 · preflight 게이트 · 주문 Port 0 · 잔여 현금 필드 0 · LLM 숫자 주입 · 폴백 · 확신 표현 후처리 · 원문 로깅 0 · 해설 1회 생성 · 5분 안 두 번 재생성 429 · 매핑 표 12행 시드 · 표본 0 `sample: 0`
  - 구현: 원본 표기 보존 — 스냅샷 `InvestmentInsight(kind: symbol_judgment, mode, signalType)` · 응답 `exchangeFlag: { warning, cautions[], fetchedAt } | null` · FR-191 옛 첫 검사 `exchangeWarning` · 수용 기준 `gaugeTrackRecords` · 보유 `zone.kind = held_rule` · 미보유 크립토 `zone.kind = observation` · 미보유 개별 미국 주식 `unavailable(out_of_scope)`
  - 구현: 저장 추천 `renderable` · `blockedReason` 3종 구분 · 차단이 200 · `signalTrackRecord` null → `renderable: false` · `failureCases` 빈 배열 → `renderable: false` · `reasons` 비면 `renderable: false`(저장 추천은 그대로, 종목 판단 `reasons_missing` 은 v2 에서 삭제)
  - 구현: 위 FR-104 · 106 · 137 · 141 · 191 · 194 의 본문은 v2 기준으로 옮겼다. 옛 본문(막힘 `renderable: false` · `blockedReason: insufficient_sample` · 판단 미렌더면 LLM 미호출 · `blockedReason: exchange_warning` · `stale_inputs` 막힘 · 종목 판단 `trackRecord` null → `renderable: false`)은 v2(2026-11-10)로 대체됐다
  - 정정(2026-10-29 전수 조사): FR-140~142(해설 3종 동봉 · `newsSummary` · 미렌더면 LLM 미호출) · FR-150~153(preflight `stopLossRate` · `maxLossOfTotalRate` · 목표가 선택)은 2026-09-22 슬라이스 10 으로 구현됐다(`ExplainCoachDecision.ts` · `domain/policy/preflight.ts`) — 기록이 `SRV-REQ-025` 에만 있었다. FR-107 스냅샷은 `InvestmentInsight(kind: symbol_judgment)` upsert 가 아니라 별도 표 `SymbolJudgmentSnapshot`(`symbol_judgment_snapshots`)이고, 성적 표본도 그 표다. FR-22 "`kr_stock` 은 추천 대상에서 제외"는 저장 추천만 해당한다 — 국내 종목 판단은 F011 슬라이스 4 로 열렸다(`SRV-REQ-040` FR-60~66, `coachDetail.ts`). `resolveZones.ts` 의 "enum 이 crypto · stock 둘뿐" 주석은 낡은 전제다
  - 이전 값: FR-63(거래 단위 라벨러를 `application/api` 로 공개 — F001 `invoice` 가 ACL 로 소비)과 FR-64(기존 판정이 집계 기반이면 라벨러를 새로 쓴다)는 2026-09-21 ADR-002 로 소비처가 삭제돼 무효가 됐다. FR-103 `timeframe` 은 `5m-24h` · `1w-1y` 였고 2026-09-24 C05 로 `24h` · `30d` 가 됐다. FR-108 은 기존 문구("손절 기준 없이 진입하지 마세요")를 행동 서술이라 유지했으나 2026-11-02 명령형 매매 지시였음을 정정했다(공통 수용 기준 4, 검증기가 부정 명령을 몰라 통과 — `SRV-REQ-037` FR-13). 컨텍스트 통합 표의 `behaviorFact` 는 거래 단위 라벨러(F001 소비)였으나 ADR-002 로 소비처가 삭제됐다. FR-32 기본안은 표본 1건 이상이면 통과하고 `lowSample` 로 표시였다(FR-176 으로 폐기)
  - 배경: 선행 `SRV-REQ-006`(DDD) · `DB-REQ-017`~`020` · `SRV-REQ-020`(F003 `IndicatorTrackRecord`). 짝 `DB-REQ-017` FR-50~59 · `DB-REQ-018` FR-60~68(종목 판단 · 게이지). 규칙 `ddd-domain.md` · `i18n-policy.md`(문구 정책). v2 대체 근거 `FEATURE-017` v2 · `ADR-010` v2
  - 결정 대기(Open Questions): `signalType` ↔ 성적표 매핑이 1:1 인지(FR-12 착수 전 선결, `DB-REQ-017` Open Question) · 성적표 표본이 실제로 몇 건 쌓여 있는지 · 지수/ETF 판정 데이터(`DB-REQ-018` Open Question) · 미국주식 추천에 필요한 `TechnicalIndicator` 계산이 크립토 전용인지 · 피드백을 점수 엔진에 반영할지 · 관찰 구간 규칙 파라미터(FR-112 — 기간 · 백분위수)의 확정(20/80 은 이 스펙의 기본값) · 종목 판단 스냅샷의 시간 버킷과 표본 독립성(`DB-REQ-017` Open Question). 닫힘: 종목 판단의 실패 이력 출처(2026-09-21 D11 — `symbol_judgment` 스냅샷 사후 결과, FR-107 · FR-134~137) · Q3(2026-09-21 D12, FR-115) · `behavior-coach` 집계/거래 단위 · 거래 단위 라벨러(ADR-002)
- **2026-12-02**: 코인 판단 입력 셋 짝(`fix/srv-req-067-069-coin-judgment-inputs`) — 이 REQ 머리의 `salt-server/src/market/application/AnalyzeMarketIntelligence.ts` 에 `CalculateSentiment` 가 정기 계산과 같은 함수 `sentimentRecordOf` 를 부름(점수 산술 무변경) · 대형 체결 수집에 코인 판단 유니버스(`SRV-REQ-068` · `069`). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`
- **2026-11-14**: `opsGuards.test` 시험 이름만 정정 — 남길 몫이 배치 순서 셋이 됨(F017 v4 2c `reservedCallsBehind`, 경계는 `factExtraction.test`)
- **2026-11-13**: F017 v4 1f 짝(`SRV-REQ-053` FR-16) — `modeDecision.ts`(머리 주인) `displayName` — 판단 머리말이 이름으로("삼성전자 장기 관점은"). 판정 · 점수 · 원장 변경 0 · 백테스트는 코드 그대로
- **2026-11-12**: F016 단계 D(짝 — 이 REQ 가 머리 주인인 파일): `opsGuards.test.ts` 에 LLM 상한 예약 경계 표 한 줄(`reservedCalls`) — 해설 · 한 줄이 같은 상한을 나눠 쓴다
- **2026-11-11**: (1c): `feat/f017-s1c-collection`: 판단 원장 테스트 가짜 시장에 `dailyBarCounts` — 코인 장기 이력 꼬리표(`SRV-REQ-057` FR-1)가 MA50 없는 코인의 일봉을 센다. 원장 동작 변경 0
- **2026-11-11**: **F017 v2 단계 3**(`feat/f017-s3-explain-always`) — `opsGuards.test.ts` LLM 상한 경계 — 사용자별 상한 삭제에 맞춰 서버 전체 시도 · 토큰 경계만(`SRV-REQ-025` FR-62~64 정리)
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: `coach/application/api/index.ts` 에 의존 `baseRates` · `tradeCheckLedger` 와 유스케이스 `checkTradeOdds` 조립. 기존 유스케이스 무변경. 주인 REQ 는 `SRV-REQ-053` · BFF `BFF-REQ-052` · FE `FE-REQ-064`
- **2026-11-10**: 밤(1b): `RecordSymbolJudgments` — 국내 단타 스냅샷 · 다음 거래일 종가 채점(`SRV-REQ-040` FR-63 v2, `326a0553`)
- **2026-11-10**: — F017 v2 단계 1(`d6105374`) — FR-104 · 106 · 137 · 141 · 191(게이트 부분) · 194 v2 구현: `judgmentCaveats` · 3종 채움 · 해설 막지 않음
  - `salt-server/src/coach/application/GetJudgmentScoreboard.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/coach/application/api/index.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
- **2026-11-10**: v2 대체 표시 — FR-104 · FR-106 · FR-137 · FR-141 · FR-191(게이트 부분) · FR-194 (`FEATURE-017` v2 · `ADR-010` v2)
- **2026-11-02**: 파일만 걸침 — `coach/application/api/index.ts`(이 REQ 가 머리 주석 주인) 조립에 `llmEnabled` 한 칸. 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-11-02**: **FR-108 정정** — 헤드라인 "진입하지 마세요" · "잡으세요" 를 사실 서술로(규칙 버전 무변경 — 점수 · 행동 무관). 같은 날 `behavior.ts` 규칙 문장 4 · `profitPlan.ts` 1 도 사실 서술로(이 REQ 가 아니라 `SRV-REQ-025` 주인 파일 · 주인 없는 파일). F008 해설 근거 슬라이스. 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-10-30**: 파일만 걸침 — 서버 `market/domain/ports.ts` 에 `ExchangeQuotePort.weeklyCandles`. 이 REQ 의 판단 · 설정 무변경. 이 REQ 내용 무변경 — F004 슬라이스 19 차트 1주 탭. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: 파일만 걸침 — `env.ts` · `ports.ts` 에 추적 상한 · `HoldingProbe` 추가. 이 REQ 의 판단 · 설정 무변경 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-27**: F011 슬라이스 6b(호가 · 시간외 · KIS 우선순위) — `env.ts` 국내 호출 속도 주석(값 무변경) — 코치 설정값 무변경(파일만 걸침)
- **2026-10-26**: F011 7f — `BuildMonthlyReview` 에 `market`(시세 자산군) · `GetMonthlyReview` 에 `forecastOwnerEmails` · `market`(`assetLabels`) 조립
- **2026-10-26**: F011 7d 실데이터 수정 — `ListDecisionOutcomes` 에 `market` 주입(국내 종목 이름 · 로고)
- **2026-10-26**: F011 슬라이스 7d — 조립(`createCoachApplication`)에 `getKrBehaviorMirror`(portfolio · forecasts · market · tradePlans · decisionOutcomes · 소유자 목록). 기존 유스케이스 생성자 무변경
- **2026-10-26**: **FR-174 정정(F011 슬라이스 7b, `186876f`)** — 기저율을 그 판단 유형 표본에서 세 후보 · 피하기 초과 적중률이 늘 0 이었다(적중 조건 = 비용 넘겨 오름). 같은 자산군 · 모드 풀(행동 무관)로. 저장 추천도 같은 결함 → 같은 사용자 · 종목 범위 풀. 화면 영향 없었음(방향 판단 그룹 라이브 채점 0). 같은 날 국내 판단 성적 출처 `sampleOrigin` 추가(`SRV-REQ-040` FR-43)
- **2026-10-26**: F011 슬라이스 6(국내 지수 · 투자자 순매수) — `env.ts` 에 국내 지수 설정 한 줄 추가 — 코치 설정값 무변경(파일만 걸침)
- **2026-10-07**: **F010 슬라이스 7 — 재료 신선도 게이트.** FR-194~196 신설 · 구현(`bc2fbf0`). 새 막힘 사유 `stale_inputs`(판단 · 목표 비중 — 소비처 유니온에 추가: `BFF-REQ-039` FR-7 · `BFF-REQ-041` FR-7 · `@repo/core`). 점수 · 원장 무변경. 근거 `reports/checklists/SRV-REQ-024.md` §16
- **2026-09-30**: **F010 슬라이스 6 — 거래소 투자유의.** FR-191~193 신설 · 구현. 새 판정 막힘 사유 `exchange_warning`(소비처 유니온에 추가 필요 — BFF-REQ-039 · FE), 응답 `exchangeFlag`. DVOL(`dvol-sigma@1`)은 채택 없음이라 목표 비중 σ 무변경. 근거 `reports/checklists/SRV-REQ-024.md` §15
- **2026-09-29**: **F010 슬라이스 5 — 목표 비중 안내(확률 없음).** FR-182~186 신설 · 구현. 새 경로 `GET /api/coach/target-weights` · `PUT /api/coach/risk-budget` 에 `investableCapital`. σ 를 게이트 없는 EWMA 로 읽는 `SymbolRisk.ewma` 추가(FR-183). 과거 성적은 사전등록 `target-weight@1` 리포트 상수. 근거 `reports/checklists/SRV-REQ-024.md` §13
- **2026-09-29**: **target-weight@2 — 알트 규칙 밖 · 라이브 원장.** FR-187~190 신설 · 구현(`05a52f3`, BREAKING: 보유 알트가 `rows` 에서 빠지고 `excluded.reason = no_record`, `status` 에 `no_room`). 근거 `reports/checklists/SRV-REQ-024.md` §14
- **2026-09-29**: **FR-179 신설 · 구현 — `mode-decision@2`**(사용자 결정 "베스트 케이스로"). 성적표가 v2 표본만 세므로 판단 블록은 v2 표본 20 이 쌓일 때까지 `insufficient_sample`(단타 약 20일 · 장기 20 × 30일 관찰). 근거 `reports/checklists/SRV-REQ-024.md` §11
- **2026-09-29**: **F010 슬라이스 1 — 예측 원장 + 규칙 IC.** FR-177 · 178 신설 · 구현. 대형 체결이 화면 호출 때만 저장되던 것을 워커 수집으로(4개월 15종목 291행이었다) · 매일 불변 원장. 규칙 IC 결과(단타 총점 반대 · 장기 총점 유지 · 고래 · 공포탐욕 가중 0)는 `salt-forecast` `FC-REQ-008` — **가중 변경은 이 REQ 에 아직 없다**(사용자 결정 대기). 근거 `reports/checklists/SRV-REQ-024.md` §10 · `requirements/specs/in-progress/F010-slice1-prediction-ledger-slice.md`
- **2026-09-28**: **F010 슬라이스 0 — 성적표 신뢰성.** FR-173~176 신설 · 구현. **지표가 한 번도 계산되지 않던 버그**(캔들 `5m` · `1d` 를 지표 이름 `m5` · `h1` 로 조회 → `technical_indicators` 0행) 수정이 포함된다 — 그동안 라이브 판단 전부가 지표 결측 감점을 받았다. FR-32 기본안 폐기. 근거 `reports/checklists/SRV-REQ-024.md` §9 · `requirements/specs/in-progress/F010-slice0-scorecard-integrity-slice.md`
- **2026-09-24**: **F009 슬라이스 0 — C06.** FR-172 신설 · 구현. 저장소가 출처로 거른다(`PrismaSymbolJudgmentStore` 생성자 인자, 조립은 `composition.ts`)
- **2026-09-24**: **F009 슬라이스 0 — C05.** FR-103 개정 · **해설 `timeframe` 주입 구현**(그동안 LLM 이 쓴 기간을 검사만 하고 통과시켰다 — 이제 버리고 `COACH_HORIZON` 을 넣는다). 기간 = 채점 기간(`SRV-REQ-025` FR-56)
- **2026-09-24**: **F009 슬라이스 0 — C04.** FR-30 의 `maxDrawdown` 을 `worstObservedReturn` 으로 개정(`SRV-REQ-025` FR-55). 최저 단일 관찰 수익률이지 MDD 가 아니다
- **2026-09-23**: **슬라이스 11 구현.** 성적표 그룹(FR-30 · 31 · 35 · 36)과 수익률 분포 · 적중/실패 동등(FR-160 · FR-161). 분포 기간은 **그룹의 관찰 기간**이다(`SRV-REQ-025` 코드블록 개정). FR-32~34 는 무인자 경로의 기존 동작이라 범위 밖. 근거 `reports/checklists/SRV-REQ-024.md`
- **2026-09-23**: **슬라이스 12 구현 (코치 상세).** 저장 추천 게이트 `policy/coachDetail.ts` `recommendationGate`(FR-10 — `renderGate.ts` 가 아니고 `judgmentGate` 와 합치지 않았다: 표본 기준과 사유 enum 이 다르다) · FR-11 · 12 · 14 · 15 · 32 · 33 · FR-23(`excluded[]`) · FR-40~43(`gapFromCurrent` — 스마트 바이존과 같은 `priceGap`) · FR-60~62(`toBehaviorFact`) · FR-90 · 91. FR-13 은 게이트 조건만 — 출처 테이블이 없다. 근거 `reports/checklists/SRV-REQ-024.md`
- **2026-09-23**: **슬라이스 13 구현 (쿨다운).** FR-80~84 — 쿨다운 기준을 **받아들인 수동 요청**으로 정했다(거부는 늘리지 않고, 실패는 건다 · 워커는 제외). 쿨다운 초는 env `COACH_REGENERATE_COOLDOWN_SECONDS`. 판정은 `policy/generationCooldown.ts`
- **2026-09-21**: **슬라이스 2 구현 (`requirements/specs/done/F004-zone-gauge-slice.md`).** 신규 FR-138(피하기 근거 = `reasons ∪ risks`, 사용자 확정). 닫힘: FR-110~116(zone — 관찰 구간 최소 표본 = 기대 캔들 수의 절반) · FR-120~123(게이지 — `sentiment`). 남음: FR-115 `excluded_asset`(자산군 enum) · FR-117 · FR-124(Should)
- **2026-09-21**: **슬라이스 1 구현 (`requirements/specs/done/F004-symbol-judgment-slice.md`).** 닫힘: FR-100 · FR-101 · FR-102(신뢰도 제거) · FR-103(`validity.code`) · FR-104~106(게이트 — `renderGate.ts` 대신 `policy/symbolJudgment.ts` 의 `judgmentGate`) · FR-107(스냅샷 — **`InvestmentInsight` 대신 별도 테이블**, `DB-REQ-017` 참고) · FR-131 · FR-132 · FR-134~137. 남음: B절(zone) · C절(게이지) · E~G절 · FR-130 매핑 시드 · FR-133 카운터
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` D11 ~ D13 반영. 신규 FR-134~137(종목 판단 실패 이력 = 스냅샷 사후 결과 · 적중 판정 B39 · 표본 독립성 · `insufficient_sample`). FR-41 · FR-105 · FR-111 · FR-114 · FR-115 개정(D13 · D11 · D12). Open Question 2건 닫음
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 신규 FR-100~171: 종목 판단 경로(두 모드 · 중립 라벨 · **신뢰도 제거**(D3) · 유효시간 단일 표기 · 3종 게이트(B10) · 판단 스냅샷), 스마트 바이존(D2 — 보유 규칙 가격 / 미보유 관찰 구간 / Q3 보수안), 게이지 적중률(B9), **`signalType` 매핑 표**(B18), 해설 뉴스 5줄 · 예상 수익 없음(B3), 주문 전 체크(B1 — 목표가 빈칸 · 총자산 대비 최대손실), 30일 수익률 분포(B17) · 적중/실패 동등(B2), 관심 종목 신호 범위 밖(D4). 개정: FR-50(잔여 현금 제거) · FR-63/64(라벨러 무효 — ADR-002) · 범위 제한 절의 "세금" 삭제
