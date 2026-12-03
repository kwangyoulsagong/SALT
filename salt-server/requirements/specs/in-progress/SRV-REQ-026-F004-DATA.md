---
id: SRV-REQ-026
feature: F004
area: srv
kind: DATA
title: "코치 > F004 AI 코치 추천 — 컨텍스트 · 워커 · LLM 연동 스키마 정의"
priority: critical
labels: [스키마 정의, 코치, ddd, infrastructure, worker, llm, gemini, projection]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

`coach` 컨텍스트의 구조, LLM 연동, 성적표 조회, 외부 컨텍스트 연결(ACL), 워커, 저장값 읽기 규칙을 정의한다.

기존 5개 모듈을 `coach` 하나로 합치고, LLM 클라이언트를 따로 떼어 두고, 성적표 N+1 을 Projection 으로 없앤다. 종목 판단은 숨기지 않는다 — 판단 · 관측 · 성적 · 실패사례는 늘 나가고 예전 막힘 사유는 꼬리표 `caveats[]` 로 붙는다. 3종은 늘 다 있어야 하고, 비면 막지 않고 과거 검산으로 채운다(`FEATURE-017` v2 · `ADR-010` v2).

## Data Definition

### 컨텍스트 구조

```
src/coach/
├── domain/
│   ├── Recommendation · SignalTrackRecord VO · ExitPlan VO · PreflightResult VO
│   ├── RecommendationStore · FeedbackStore · GenerationLogStore
│   ├── SignalPerformanceProjection(Port) · IndicatorTrackSource(Port)
│   ├── HoldingSource(Port) · TransactionSource(Port) · IndicatorSource(Port) · ExplainerPort
│   └── policy/{renderGate,recommendationScope,score,signalPerformance,exitPlan,preflight,behaviorFact}
├── application/
│   ├── GenerateRecommendation · GetCoachDetail · GetScoreboard
│   ├── SubmitFeedback · UpdateCoachProfile · RunPreflight · GetGenerationStatus
│   └── api/{RecommendationQuery, RecommendationView}      # BiasLabelQuery 는 ADR-002 로 삭제
├── infrastructure/
│   ├── PrismaRecommendationStore · PrismaFeedbackStore · PrismaGenerationLogStore
│   ├── PrismaSignalPerformanceProjection · IndicatorTrackAdapter(indicator ACL)
│   ├── HoldingAdapter(portfolio ACL) · TransactionAdapter(portfolio ACL — PortfolioTransaction) · IndicatorAdapter(indicator ACL)
│   ├── GeminiExplainerClient · RuleExplainer
│   └── mappers/
└── presentation/    coach.routes · ai-coach.routes(기존 경로 유지) · controller · dto/
```

| 항목 | 내용 |
|---|---|
| 모듈 통합 (FR-1) | 기존 5개 모듈(`ai-coach` · `signal-performance` · `profit-plan` · `trade-preflight` · `behavior-coach`)을 `coach` 로 통합한다 |
| 도메인 import (FR-2) | `domain` 이 `@prisma/client` · `express` · `axios` 를 import 하지 않는다 |
| 다른 컨텍스트 (FR-3) | `coach` 가 `portfolio` · `indicator` 를 ACL 로만 부른다. `ledger` 컨텍스트는 만들지 않는다(ADR-002) — 거래 입력은 `portfolio` 의 기존 `PortfolioTransaction` 이다 |
| `BiasLabelQuery` (FR-4) | 공개하지 않는다. 소비처가 삭제됐다(ADR-002) |
| HTTP 경로 (FR-5) | 기존 경로를 유지한다 — `/api/ai-coach` · `/api/profit-plan` · `/api/signal-performance` · `/api/trade-preflight` · `/api/behavior-coach` |
| 저장소 export (FR-6) | `infrastructure/index.ts` 가 Store 클래스를 export 하지 않는다 |

### LLM 연동 — 격리와 폴백

| 항목 | 내용 |
|---|---|
| 해설 Port (FR-10) | `ExplainerPort` 를 `domain` 에 선언한다. 구현은 `GeminiExplainerClient` 와 `RuleExplainer` 둘이다 |
| 폴백 (FR-11) | LLM 이 실패하면 `RuleExplainer` 로 돌아간다. `application` 이 두 구현을 순서대로 시도한다 |
| `Port` 시그니처 (FR-12) | Gemini 타입이 드러나지 않는다. 드러나면 그 Port 는 이미 어댑터다 |
| 숫자 (FR-13) | 프롬프트에 숫자를 넣어 준다. LLM 이 계산하지 않는다 |
| 로깅 (FR-14) | 프롬프트 · 응답 원문을 남기지 않는다. `CoachGenerationLog` 에는 `llmSource` · `durationMs` · `errorCode` 만 남긴다 |
| 식별자 (FR-15) | 프롬프트에 계좌 식별자 · 거래소 키를 넣지 않는다 |
| 후처리 검사 (FR-16) | 응답에 확신 표현("확실" · "무조건" · "보장" · "100%")이나 목표주가 표현이 있으면 규칙 문장으로 바꾼다 |
| 트랜잭션 (FR-17) | LLM 호출은 트랜잭션 밖이다. Port 주석에 적는다 |
| 시간 제한 (FR-18) | 타임아웃과 재시도 상한(지수 백오프 2회)을 둔다. LLM 은 수 초에서 수십 초 걸린다 |
| 해설 저장 (FR-19) | 해설을 생성할 때 한 번 만들어 `InvestmentInsight.payload.explanation` 에 저장한다. 요청마다 부르지 않는다 |
| 즉석 해설 (FR-20) | `explain` 엔드포인트는 5분 캐시를 유지하고(기존 동작) rate limit 을 둔다 |

### Projection — 성적표 N+1 제거

예전에는 `signal-performance.service` 가 insight 100건마다 `PriceHistory` 를 2회 조회했다(200 쿼리).

| 항목 | 내용 |
|---|---|
| Port (FR-30) | `SignalPerformanceProjection` 을 `domain` Port 로 선언하고 `infrastructure` 가 구현한다 |
| 심볼별 조회 (FR-31) | insight 의 심볼을 모아 `PriceHistory` 를 심볼별 1회 조회한다 |
| 최신가 (FR-32) | 심볼별 최신가(`latest`)는 심볼당 1회다 |
| 진입가 (FR-33) | `entry`(insight 시점 이후 첫 가격)는 범위 조회 1회로 여러 insight 를 덮는다 |
| 쿼리 수 (FR-34) | 쿼리 수를 측정해 기록한다 |
| 집계 (FR-35) | `signalType` 별 그룹 집계를 DB 에서 한다 |
| 필터 (FR-36) | `kind != 'coach_feedback'` 필터를 컬럼 조건으로 한다. `payload` JSON 조건은 0건이다 |

### ACL

| ACL | 감싸는 것 | 우리 Port |
|---|---|---|
| `IndicatorTrackAdapter` | `indicator/application/api` (`IndicatorTrackQuery`) | `IndicatorTrackSource` — 실패사례 |
| `IndicatorAdapter` | `indicator/application/api` (`IndicatorSnapshotQuery`) | `IndicatorSource` — RSI · MVRV 등 |
| `HoldingAdapter` | `portfolio/application/api` | `HoldingSource` — 보유 · 비중 |
| `TransactionAdapter` | `portfolio/application/api` (기존 `PortfolioTransaction` — `ledger` 없음) | `TransactionSource` — 행동 분석 입력 |
| `PriceDistributionAdapter` | `market/application/api` (`PriceHistory`) | `PriceDistributionSource` — 관찰 구간 백분위수 |
| `SentimentHistoryAdapter` | `market/application/api` (`MarketSentiment` 이력) | `SentimentHistorySource` — 게이지 적중률 집계 입력 |

| 항목 | 내용 |
|---|---|
| 이름 (FR-40) | ACL 이름에 컨텍스트를 쓰지 않고 무엇을 가져오는지를 쓴다 |
| `indicator` 두 번 (FR-41) | `indicator` 를 두 번 감싸므로 이름이 겹칠 수 있다. `IndicatorTrackAdapter`(실패이력)와 `IndicatorAdapter`(스냅샷)로 구분한다 |
| ACL 이유 (FR-42) | ACL 이 없으면 상대 컨텍스트의 모양이 우리 유스케이스로 새어 들어온다 |

### 워커

| 워커 | 주기 | 하는 일 | 중복 방지 |
|---|---|---|---|
| `investment-insight.worker` | 기존 주기 유지 | 추천 생성 | `@@unique([userId, type, dedupeKey])` upsert |
| `symbol-judgment-snapshot` | 1시간(기본값) | 추적 자산(≤10 + 보유) × 2모드 판단 + 구간 스냅샷 기록 | `dedupeKey = symbol_judgment:<symbol>:<mode>:<시간 버킷>` |
| `gauge-track-record` | 일 1회 | `GaugeTrackRecord` 다시 집계 | `@@unique([symbol, gauge, bucket, horizonDays])` upsert |

| 항목 | 내용 |
|---|---|
| 유스케이스 호출 (FR-50) | 기존 워커를 유지하고 `application/GenerateRecommendation` 을 부르게 한다. 워커가 직접 계산하지 않는다 |
| 쿨다운 (FR-51) | 워커 생성은 쿨다운 대상이 아니다 |
| 생성 로그 (FR-52) | 생성 결과를 `CoachGenerationLog` 에 `source: 'worker'` 로 남긴다 |
| 자산군 (FR-53) | `assetType` 을 3자산군으로 넓힌다. 단 `kr_stock` 은 추천 생성 대상이 아니다 |
| 큐 (FR-54) | LLM 을 부르므로 다른 워커와 같은 큐에 넣지 않는다. 수십 초를 잡으면 뒤의 작업이 밀린다 |
| 실패 (FR-55) | 지수 백오프 2회. 끝내 실패하면 마지막 insight 를 유지하고 로그에 남긴다 |
| 주기와 만료 (FR-56) | 워커 주기와 `staleHours` 임계(24h)가 맞는지 확인한다 |

### 종목 판단 · 바이존 · 게이지 적중률 연동

근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` D2 · D3 · D8 · B3 · B9 · B18.

| 항목 | 내용 |
|---|---|
| 도메인 정책 (FR-70) | 도메인에 `policy/observationZone.ts`(순수 함수: 백분위 결과 → `Zone`) · `policy/gaugeTrackRecord.ts`(구간 분류 · 30일 수익률 분포 요약)를 둔다. 입력은 숫자이고 Prisma 타입은 0건이다 |
| 백분위수 (FR-71) | 계산은 DB 에서(`percentile_cont`) 하고 어댑터가 결과 3개만 올린다. 도메인은 경계 검증(`lower ≤ mid ≤ upper`)과 `unavailable` 판정만 한다 |
| 종목 판단 조립 (FR-72) | `GetSymbolCoach` 가 두 모드 × (판단 · 게이트 · 성적표 · 실패 이력 · 구간)과 게이지 적중률을 병렬로 조립한다. 하나가 실패하면 그 필드만 빈다(`zone.kind = unavailable` · 게이지 항목 제외). 성적표 · 실패 이력 조회가 실패해도 판단은 나가고 꼬리표 `track_record_unavailable` 이 붙는다(결함으로 센다) |
| 해설 입력 (FR-73) | `CoachExplanationInput.confidence` 를 지운다(D3). 프롬프트에 신뢰도를 넣지 않는다. `validity.code` 를 넣고 `CoachExplanation.timeframe` 은 그 값을 그대로 돌려준다 — LLM 이 기간을 만들지 않는다 |
| 해설 대체 (FR-74) | 해설은 판단에 걸리지 않는다. 최신 AI → 직전 AI + 시각 → 사실 표 틀 문장 → "특이 소식 없음" + 판정 근거, 이 4단으로 대체한다 |
| 뉴스 요약 (FR-75) | `newsSummary` 는 입력 기사(`NewsProbe`)만 요약하고 최대 5줄로 자른다. 후처리 검사(FR-16)를 `newsSummary` 에도 건다 |
| 스냅샷 워커 (FR-76) | `symbol-judgment-snapshot` 워커가 추적 자산 목록(D8 — 사용자당 최대 10, 보유 종목은 상한과 무관하게 포함)을 읽고 `GetSymbolCoach` 유스케이스를 불러 스냅샷을 남긴다. 워커가 직접 계산하지 않는다(FR-50 원칙) |
| 스냅샷 워커와 LLM (FR-77) | 스냅샷 워커는 LLM 을 부르지 않는다. 판단은 규칙 계산이라 초 단위다 — LLM 큐(FR-54)와 나눌 필요가 없지만 종목 단위로 커밋한다 |
| 게이지 워커 (FR-78) | `gauge-track-record` 워커가 종목마다 `MarketSentiment` 이력과 `PriceHistory` 일봉을 범위 조회 각 1회로 읽어 구간별 30일 수익률 분포를 계산하고 upsert 한다. 최근 30일 시점은 표본에서 뺀다 |
| 워커 실패 (FR-79) | 두 워커는 실패하면 지수 백오프 2회 뒤 이전 값을 유지한다. 스냅샷이 한 시간 비는 것은 표본이 하나 줄 뿐이다 |
| 관심 종목 (FR-80) | 관심 종목 조회(`watchlist`)가 `coach` 를 부르지 않는다(D4) |

### 저장값 매핑

| 항목 | 내용 |
|---|---|
| 승격 컬럼 (FR-60) | `payload` 에서 승격된 컬럼(`kind` · `action` · `score` · `signalType` · `generatedAt`)을 읽는다. JSON 을 다시 파싱하지 않는다 |
| `payload` (FR-61) | `payload` 는 표시용 필드(`reasons` · `risks` · `candidates` · `topCandidateFactors` · `explanation`)만 읽는다 |
| `Float` (FR-62) | `Float` 컬럼(`profit-plan` 입력인 `PortfolioHolding.*`)을 읽을 때 `Decimal` 로 올린다 |

### 연관 문서

| 항목 | 내용 |
|---|---|
| 선행 | `SRV-REQ-006`(DDD) · `SRV-REQ-024`(도메인) · `DB-REQ-017`~`020` · `SRV-REQ-022`(F003 `indicator` 컨텍스트) |
| 짝 | 추적 자산 목록(D8)은 `FEATURE-000` 소관 — 스냅샷 워커가 읽기만 한다 |
| 규칙 | `ddd-infrastructure.md` · `workers-external.md` · `performance-server.md` |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 옮긴 것: 머리 블록 두 개(v2 대체 · 2026-10-29 전수 조사), 취소선 FR-4, FR-72 · FR-74 의 v1 문구, Acceptance Criteria, Open Questions 를 이 Changelog 로
  - v2 대체(2026-11-10, `FEATURE-017` v2 · `ADR-010` v2): 이 문서에서 바뀐 FR 은 FR-72 · FR-74. 저장 추천 카드 게이트 · 전망 게이트는 그대로
  - 2026-10-29 전수 조사: 5개 경로가 `coach` 컨텍스트에 있다 · 게이지 워커(`investment-insight.worker.ts`) · 판단 스냅샷(`RecordSymbolJudgments.ts`, 10분) · 생성 로그 — `SRV-REQ-024` · `025` · F004 슬라이스가 구현해 to-do → **in-progress**. 실패사례 출처 `IndicatorTrackAdapter` · FR-30~36 의 N+1 · `payload` fallback 은 지난 일(스냅샷 원장)
  - FR-4 옛 문구: `coach/application/api` 로 `BiasLabelQuery` 를 공개한다(F001 의 `invoice` 가 소비). 2026-09-21 개정(ADR-002) — 소비처 삭제로 공개하지 않는다. 선행 문서의 "공개 소비" 항목도 ADR-002 로 삭제
  - FR-72 v1: 판단 게이트는 실패 쪽으로 닫힌다(성적표 · 실패 이력 조회 실패 → `renderable: false`). v2(11-10): 판단은 나가고 꼬리표 `track_record_unavailable`
  - FR-74 v1: 해설 요청 전에 판단 게이트를 먼저 보고 `renderable: false` 면 `CoachExplainer` 를 부르지 않는다(B3 · `SRV-REQ-025` FR-50). v2(11-10): 4단 대체
  - FR-34 옛 문구: 목표 쿼리 3회 이하, 개선 전/후 쿼리 수를 측정해 기록
  - 수용 기준(옛 체크 목록): `coach` 가 5개 모듈을 통합한 4층 구조 · `grep -rn "@prisma/client\|express\|axios" src/coach/domain` = 0 · `portfolio` · `indicator` · `market` 을 ACL 로만 부르고 `ledger` 참조 0건 · 기존 5개 HTTP 경로 동작(스냅샷 테스트) · `ExplainerPort` 에 Gemini 타입 0건 · LLM 실패 주입 3케이스 폴백 · 프롬프트에 숫자 주입 · 프롬프트 · 응답 원문 로깅 0건(grep) · 프롬프트에 계좌 식별자 · 키 0건 · 확신 표현 대체(합성 응답 테스트) · LLM 호출 트랜잭션 밖 · 타임아웃 · 재시도 상한 · 해설 생성 시 1회(호출 카운터) · `explain` 5분 캐시 + rate limit · 성적표 쿼리 수 200 → 3 이하(개선 전/후 측정값 기록) · `latest` 심볼당 1회 · `signalType` 집계 DB · `payload` JSON 조건 쿼리 0건 · ACL 6개 이름에 컨텍스트 이름 0건 · 워커가 `application` 유스케이스를 부름 · 워커 생성은 쿨다운 대상 아님 · `CoachGenerationLog` 에 남음 · `kr_stock` 추천 생성 0건 · LLM 워커 별도 큐 · 백오프 2회 뒤 마지막 insight 유지 · 주기와 `staleHours` 정합 · 승격 컬럼 읽기 · `Float` → `Decimal` · `policy/observationZone.ts` · `policy/gaugeTrackRecord.ts` 순수 함수(Prisma import 0건) · 백분위수 DB 계산 · 종목 판단 조립 병렬 · `CoachExplanationInput` 에 `confidence` 0건 · 해설 `timeframe` 이 주입값과 같음 · `newsSummary` 5줄 이하 · 스냅샷 워커가 추적 자산 + 보유 종목을 덮음 · 게이지 워커 종목당 범위 조회 각 1회 · 워커 실패 시 이전 값 유지 · `watchlist` 가 `coach` 를 부르지 않음. 종목 판단 조립의 실패 처리와 해설 미렌더 항목은 v2 로 대체
  - 열린 질문(당시): `investment-insight/` 12개 서비스 배치(`SRV-REQ-006` Open Question) — `market-regime` · `news-analysis` · `whale-signal` 을 `market` 으로 옮기면 ACL 이 4개에서 7개로 늘어난다 · `entry` 조회를 범위 1회로 합칠 수 있는가(`DB-REQ-020`) · 워커 주기가 현재 얼마인지(`staleHours` 24h 와 맞아야 함) · `explain` 의 5분 캐시를 인메모리로 둘지(사용자 ≤10명이면 충분) · `PriceHistory` · `MarketSentiment` 를 `market` 의 `application/api` 로 노출하는 모양 · 스냅샷 워커 주기(1시간 기본값)와 표본 독립성(1시간 간격 스냅샷의 30일 뒤 수익률은 서로 겹친다)
- **2026-11-10**: F017 v2 단계 1(`d6105374`) — FR-72 구현: 성적 조회 실패 → 판단 그대로 + 결함 꼬리표 `track_record_unavailable`
- **2026-11-10 밤(1b)**: 성적 출처 — 과거 검산 채움이 자산군 · 모드 무관(`backtestUsable` — 국내 장기 판단 달 ≥ 12 · 나머지 판단 날 ≥ 10, `signal-skill@1`, `f38ca6ae`). 라이브와 합산 0 그대로
- **2026-11-10 밤(1b 확인 2회차)**: 결함 — 성적표가 국내만 · 옛 규칙(`krTrackOrigin`)으로 출처를 골라 카드와 갈림(코인 단타 피하기 카드 1,496 · 성적표 10). 카드와 같은 함수로(`9ae64b24`), `krTrackOrigin` 삭제
- **2026-11-10**: v2 대체 표시 — FR-72 · FR-74 (`FEATURE-017` v2 · `ADR-010` v2)
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 신규 FR-70~80(관찰 구간 · 게이지 적중률 도메인 정책, 해설 입력 `confidence` 삭제(D3) · `validity` 주입 · 미렌더 시 LLM 미호출 · 뉴스 5줄(B3), 종목 판단 스냅샷 워커 · 게이지 집계 워커(B9 · B18), 관심 종목 분리(D4)). ACL 2개 추가. 개정: FR-3(`ledger` 없음) · FR-4(`BiasLabelQuery` 무효) · `TransactionAdapter` 가 `portfolio` 를 감싼다 — ADR-002
