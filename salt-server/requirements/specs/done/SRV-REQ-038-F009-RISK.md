---
id: SRV-REQ-038
feature: F009
area: server
kind: API
title: "코치 > 사이즈 계산 · 거래 계획 · 리스크 예산 · 판정 · 미러 API 정의"
priority: high
labels: [API 정의, API 연동, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-coach.md
---

## Summary

F009 코치가 내려주는 사이즈 계산 · 거래 계획 · 리스크 예산 · 판정 결과 · 미러 · 복기 API를 정의한다. "이 크기가 내 예산에서 몇 %인가"를 서버 Decimal 로 계산하고, 계획을 저장하고, 예산 게이지 5개(`btcBeta` · `portfolioVolatility` 포함)와 측정 2개(FR-17)를 준다.

화면은 없다(슬라이스 3 `BFF-REQ-038` · `FE-REQ-039`). 판정 배치 · 미러 · 복기는 슬라이스 4 · 6 에서 FR 을 더했고, 연승 · 시간대는 슬라이스 7 이다.

## API Specs

### 사이즈 계산 — `POST /api/coach/size-check` (FR-1 · FR-2 · FR-3 · FR-4 · FR-12)

- 요청: `{symbol, side, quantity, price, stopPrice?, winRate?, payoffRatio?}` (FEATURE-009 FR-4~8)
- 응답: 최대 손실(원) · 단위 손실 · 1회 예산 대비 · 월 잔여 대비 · 참고 수량 상한(`limitedBy`) · 변동성 타깃 비중 · 현재/거래 후 비중 · 5연속 손절 · 켈리(풀 · ½ · ¼, `hasEdge`) · `unavailable` 사유 · `assumptions` · `orderExecution: false`
- 최대 손실 = 수량 × ((진입 − 손절) + (진입 + 손절) × 0.05%). 갭 가정 없음을 응답에 밝힌다. 손절 ≥ 진입이면 `stop_not_below_entry` (FR-2)
- 참고 수량 상한 = min(1회 예산 ÷ 단위 손실, 한 종목 상한 수량). 가용 현금은 모른다(현금 기록 없음) — 식에서 뺐다 (FR-3)
- 못 구한 값은 `null` + `unavailable.<필드>` 사유: `stop_price_missing` · `stop_not_below_entry` · `budget_not_set` · `no_portfolio_value` · `monthly_budget_exhausted` · `insufficient_data` · `not_applicable_sell`. 0 · 기본값 채움 0건 (FR-4)
- 입력 중 행동 미리보기 `behavior`(요청 `hasPlan?`) (FR-12, FEATURE-009 FR-19 · 시나리오 5)
  - 매수: 이 거래가 저장되면 붙을 자동 태그 후보(가상의 매수 한 건을 장부 끝에 붙여 배치와 같은 `replayLedger` · `isChasing` 규칙) + 그중 엣지 없음(`tagCosts.noEdge`)만 `edgeWarnings`
  - 매도: 아직 남은 매수에 연결된 최신 계획 손절가 vs 현재가(`sellFraming`) — 매입가 · 손익률 없음
  - 저장하지 않는다(추격 판정 입력 시점 저장 안 함 — 2026-09-27 사용자 결정). 미리보기만 실패하면 `behavior: null` · 사이즈 결과는 그대로
  - 매수만 `behavior.checklist`(FR-10c)
- 국내 주식 매수에는 `gapScenarios` 를 더한다(정책 `krGapScenarios` 는 `sizing.ts`, `SRV-REQ-040` FR-45). 코인 응답은 같다

### 리스크 예산 — `GET · PUT /api/coach/risk-budget` (FR-5 · FR-10a · FR-10d · FR-15 · FR-17)

- 예산 설정(원 · 비율, `null` 은 지움) · 게이지: 이번 달 낙폭(KST 월) · 종목 집중도 · 최근 365일 회전율 · 올해 수수료. 넘어도 막지 않는다(`exceeded`) (FEATURE-009 FR-1~3 · 17 · 23 · 24)
- IPS 3문항(FR-10d) — `PUT` 에 `maxSingleAssetWeight`(0.05~1, `null` = 기본 0.6) · 응답 `settings.maxSingleAssetWeight`. 월 · 1회 예산의 % 단위는 슬라이스 1 그대로 (FEATURE-009 FR-2 · FR-31 의 3문항 몫)
- 시나리오(`policy/scenario`, FR-10a) — 응답 `scenarios`: 코인 보유 −10 · −30 · −50% 손실(원) · 남는 평가금 · 종목별 몫 + 과거 구간 `2022-11-ftx`(업비트 일봉 11-05 → 11-21 종가 수익률을 지금 보유에 얹음, 서버 상수). 그 구간 일봉이 없는 종목이 있으면 그 구간만 `insufficient_data` + `missingSymbols`, 구간 일봉 조회가 실패해도 게이지는 나간다. 확률 필드 없음 (FEATURE-009 FR-25)
- BTC 베타 합 · 국면 라벨(F010 슬라이스 2, FR-15) — `gauges.btcBeta`(`betaSum` = Σ 평가금 비중 × 90일 BTC 베타 · `btcEquivalentKrw` · `coveredWeight` · `missingSymbols`, 모르는 베타는 1 로 채우지 않는다, 예산 없음 → `exceeded` 없음) · `market`(`forecast.v_market_regime` BTC 한 행 — 200일선 · HMM 고변동 확률 · 365일 낙폭 · `gate{key, open}` · `eventFactor` · 다음 FOMC/CPI · 사전등록 키. 3일 넘으면 `null`). `regime-gate@1` 이 게이트 · 이벤트 축소를 채택하지 않아 아무것도 막거나 줄이지 않는다. 읽기 실패는 그 칸만
- 흔들림 몫 · 나빴던 날 평균(F009 FR-26, 2026-10-29, FR-17) — `gauges.portfolioVolatility` 에 `contributions[]`(`{symbol, assetType, name, logoUrl, weight, share}` — 실현 공분산 분산의 오일러 분해 wᵢ(Σw)ᵢ ÷ wᵀΣw, 합 1, 음수 = 줄임, 몫 큰 순. 이름 · 로고는 국내만 `assetLabels`) · `tail`(`{fraction 0.05, days, averageRate, averageKrw, worstRate, worstOn}` — 지금 비중을 창 250 축 날짜마다 얹은 단순 하루 수익률 아래 5%(올림) 평균 = 과거 CVaR 95%, 금액은 값을 낸 평가금 × 비율). FR-46 과 같은 행렬 · 같은 축(국내 보유면 KRX 거래일). 확률 필드 없음. `ok` 가 아니면 `[]` · `null`
- 보유 합산 변동성 범위 게이지 `portfolioVolatility`(`SRV-REQ-040` FR-46) — 일봉 조회 하나 추가(최근 400일), 실패는 그 칸만

### 거래 계획 — `POST · GET /api/coach/plans` · `PATCH /api/coach/plans/:id` (FR-6)

- 종목 · 방향 외 전부 선택. 거래 연결은 본인 · 같은 종목 · 같은 방향 · 한 번
- 연결 뒤 채점 기준 잠금(409). 삭제 없음 (FEATURE-009 FR-9~10)
- `PATCH` 에 `userAdherenceLabel`(잠금 대상 아님)
- `POST /coach/plans` 에 `checklist{shown, checked}`(checked ⊆ shown, 만든 뒤 수정 없음) → `trade_plans.checklist` 기록만 (FR-10c, FEATURE-009 FR-30)

### 프로필 — `PATCH /api/ai-coach/profile` (FR-7)

- `hidePurchasePrice`. 프로필 응답에서 예산 3필드는 뺀다(`/coach/risk-budget` 이 준다) (FEATURE-009 FR-27 저장)

### 판정 · 결과 · 태그 (FR-9 · FR-9a · FR-9b · FR-9c)

- 준수 판정 배치 · `DecisionOutcome` 생성 · 자동 태그 · `mirror.ts` · `GET /coach/mirror` (FEATURE-009 FR-11~22)
- 준수 판정(`policy/adherence`, FR-9a) — 연결된 매수 계획마다 4라벨 또는 판정 불가(`null`). 원본은 배치만 쓰고, 사용자 수정은 `PATCH /api/coach/plans/:id` `userAdherenceLabel` (FEATURE-009 FR-11)
- 결정 결과(`policy/decisionOutcome`, FR-9b) — 매도 1건 = 1행: FIFO 원가(매수 수수료 포함) · 순손익 · 수수료 · 순수익률 · 보유일(수량 가중) · R(계획 손절가 있을 때) · 청산 30일 뒤 보유 수익률 · 계획 라벨 (FR-14)
- 자동 태그 4종(`chasing` · `averaging_down` · `revenge` · `off_plan`) + 사용자 확정 `PUT /api/coach/outcomes/:id/tags`(덮어쓰기, 빈 배열 = 실수 없음, 자동 후보 보존) · `GET /api/coach/outcomes` (FR-9c, FR-18)
- 국내 목록: `ListDecisionOutcomes` 가 국내 목록에만 종목 `name` · `logoUrl`(`assetLabels`). 코인 목록은 같다

### 미러 — `GET /api/coach/mirror` (FR-9e · FR-14a · FR-14b · FR-16)

- 준수율 · 준수/위반 평균 수익률(FR-12) · PGR/PLR · 익절/손절 보유일(FR-15) · 실제 TWR vs 보유 · 수수료 몫(FR-16) · 회전율 + 기준선 서버 상수(FR-17) · 태그 비용 · 엣지 없음(FR-18 · 19). 각 `{value, sampleSize, status}`, 표본 < 20 이어도 값을 준다 (FR-9e)
- 연승 · 연패(`policy/streak`, 슬라이스 7) — 응답 `streak`: 지금 이어지는 연속(`current{kind, length}`, 마지막 청산이 0 이거나 청산이 없으면 `null`) · 최장 연승 · 최장 연패 · 표본(청산 수). 순손익 0 청산은 연속을 끊는다. 사이즈 비교 — 매수마다 그 매수 전에 닫힌 청산만으로 상태를 보고(같은 시각 청산은 아직 모른다), 연속 `STREAK_MIN_LENGTH`(3) 건 이상 뒤 매수 금액 평균 ÷ 그 밖의 매수 평균(`afterWins` · `afterLosses`, 금액 = `totalAmount` 수수료 제외). `observed` 는 비율 ≥ 1.2 이고 연속 뒤 매수 ≥ 20(`MIRROR_MIN_SAMPLE`)일 때만 — 표본이 모자라도 값은 준다(미러 규칙). 자본 증가를 가르지 않는다 — 응답 `basis: buy_amount_excl_fee_not_capital_adjusted`. 원장이 잘리면(`truncated`) 사이즈 비교만 `null` (FEATURE-009 FR-20, FR-14a)
- 시간대 · 요일(`policy/tradeTiming`, 슬라이스 7) — 응답 `timing`: 청산을 진입 시각(결과 `openedAt`, KST)으로 묶는다 — 4구간(`dawn` 0~6 · `morning` 6~12 · `afternoon` 12~18 · `evening` 18~24시) · 요일 7개(`mon`…`sun`). 칸마다 `{key, count, winRate, avgReturn, netPnlKrw, status}`(표본 기준 20). KST 00:00:00.000 정각 진입은 "날짜만 적은 거래"(거래 폼이 지난 날을 KST 0시로 보낸다 · 오늘 거래는 서버 지금 시각)로 보고 시간대에서 뺀다(`untimedCount`) — 요일은 날짜만으로 알아서 전부 센다. 시각이 있는 청산이 없으면 `bands: null`. `timeZone: "Asia/Seoul"` (FEATURE-009 FR-22, FR-14b)
- 손실 비대칭(F010 슬라이스 2, FR-16) — 응답 `lossAsymmetry`: 최근 20건 청산(결과 `closedAt` 순)의 가장 큰 손실 ÷ 가장 큰 이익(순손익 원) `{value, sampleSize, status}` · `maxLossKrw` · `maxGainKrw` · `window`. 이익 · 손실 중 하나라도 없으면 `null`. 저장된 결과로 세서 원장이 잘려도 나간다. 판정 문구 없음
- "오를 확률" Brier(`policy/brier`, FR-10b) — `brier`(전 기간). 아래 복기와 같은 규칙
- 국내 미러는 별도 유스케이스(`GetKrBehaviorMirror`)로, 코인 미러는 같다(`SRV-REQ-040` FR-47)

### 월간 복기 — `GET /api/coach/review/monthly?month=YYYY-MM` (FR-10e · FR-10b · FR-10c)

- 월간 복기(`policy/monthlyReview` · `BuildMonthlyReview` · `GetMonthlyReview`) — 없으면 KST 지난달. 그달 거래 수 · 준수율(그달 체결 거래에 연결된 계획) · 처분효과(그달 매도) · 보유 대비(구간 TWR — 구간 전날 보유가 출발점) · 회전율(대금 ÷ 2 ÷ 월말 평가금) · 태그 비용 · 비용 최대 태그 · IPS 이탈 일수(지금 설정 기준, 비율 예산은 월초 평가금 대비) · Brier · "이번 달 한 가지"(템플릿, 금액 없음) (FEATURE-009 FR-28)
- 끝난 달만 · 한 번 만들고 고치지 않는다(`monthly_reviews`, 이미 있으면 읽기만). 워커 매일 06:40 + 부팅 1회가 지난달 것을 채우고, 없으면 첫 조회가 만든다
- 월간 복기·Brier·체크리스트·코치 대화 3문항·시나리오 (FEATURE-009 FR-13 · 25 · 28~31, FR-10) — "내 미러 보여줘" 대화 질의는 대화 화면이 없어 범위 밖
- Brier(`policy/brier`, FR-10b) — 계획의 `reviewAt`(없거나 적은 시각 이전이면 30일) 뒤 첫 닫힌 종가 vs 적기 전 마지막 닫힌 종가, 같으면 오르지 않음. 평균 · 기준선 0.25 · 실력(1 − 평균 ÷ 기준선) · 빗나간 수 · 만기 전 · 채점 불가 · 최근 빗나간 3건. 저장하지 않는다 — `GET /coach/mirror` `brier`(전 기간)와 월간 복기(만기가 그달)가 센다. live 계획만. 포트 `TradePlanStore.listForecasted` (FEATURE-009 FR-13)
- 진입 전 체크리스트(`policy/entryChecklist`, FR-10c) — size-check `behavior.checklist`(매수만): 손익 합이 음수인 태그를 비용 순 3개까지 질문(서버 템플릿, 사용자 정의 태그는 이름을 넣은 공통 질문) + 프리모템 문장
- 월간 복기는 자산군마다 한 벌: `BuildMonthlyReview`/`GetMonthlyReview` `assetType`(기본 코인), `buildMonthlyReview` `kr` 옵션(KST 벽시계 · 거래일 · 거래일 보유), `ipsDeviation`/`benchmarkMirror` `tradingDays` 옵션. 코인 · 국내 거래가 다 있는 달은 두 자산군 합산(`ipsDeviation.scope`, `combinedIpsSource`) — 리스크 예산 게이지와 같은 범위. 월초 배치가 두 자산군 (`SRV-REQ-040` FR-48)

## API Integration

### 1. 계산 결정

| 항목 | 내용 |
|---|---|
| 정책 위치 | `preflight` 와 나란히 새 정책(`sizing.ts`)을 뒀다. `preflight` 는 금액 입력 · `number` 산술의 특성화 이관 코드이고 테스트가 반올림까지 고정했다. 합치면 그 고정을 깨야 한다 |
| 월 손익 | 평단 없이 시가 평가로 — 지금 평가 − 월초 평가(지금 수량에서 이번 달 거래를 되감음 × 월초 종가) − 순유입. 월초 보유 종목의 월초 종가가 하나라도 없으면 합을 만들지 않는다(`insufficient_data` + `missingCloses`) |
| 스냅샷 | 게이지와 사이즈 계산이 같은 스냅샷(`loadRiskSnapshot`)을 읽는다 — 두 화면이 다른 월 잔여를 말하지 않는다 |
| 계획 잠금 | 거래에 연결된 계획은 손절가 · 계획 수량 · 오를 확률을 잠근다(409). 결정 뒤 기준을 옮기면 준수 판정이 자기 채점이 된다. 잠금은 쓰기 문장의 조건(`transaction_id IS NULL`)이라 검사 · 쓰기 사이 경합이 뚫지 못한다 |
| 실현 변동성 | `forecast.v_realized_vol` 에서 읽는다(슬라이스 2) — 막힌 행 · 3일 넘은 행은 `null` → `insufficient_data`. 0 이 아니다. `ForecastReader.realizedVolatility` 를 이 뷰로(`KRW-` 접두 · `annualized` null 또는 `as_of` 3일 초과면 `null`, FR-11) |
| 응답 비율 이름 | `*Rate`(소수, 0.28 = 28%) — 기획서 초안의 `*Pct` 대신 기존 계약(`maxLossOfTotalRate`)과 같은 규칙 |
| 금액 · 반올림 (FR-8) | 금액 · 비율은 도메인에서 `Money` · `Decimal`, 원 반올림은 응답 변환(`presentation/dto/riskView`) 한 곳 |
| 되감기 (슬라이스 4) | 되감기 한 번을 판정 · 결과 · 미러가 같이 본다(`policy/tradeLedger`). 원가는 `portfolio` 와 같은 FIFO 에 매수 수수료를 넣는다 — 결과 순손익이 "수수료 포함"이라서. 그래서 결과 순손익은 `portfolio.realizedProfit` 보다 매수 수수료만큼 작다. 매수 기록 없는 매도는 원가 0 으로 치지 않고 결과를 만들지 않는다(`unmatchedSells`) |
| 준수 판정 기준 (슬라이스 4) | 업비트 일봉 종가(KST 09:00 = UTC 00:00 경계), 손절가 아래로 닫힌 뒤 24시간 유예 안에 이 매수분을 팔지 않았으면 `stop_not_honored`. 라벨 칸이 하나라 우선순위 `stop_not_honored` > `stop_slipped` > `size_exceeded` > `honored`. 사용자 결정 2026-09-27("KST 09:00") |
| 자동 태그 (슬라이스 4) | 조각 수량 과반일 때만 — 조각 하나가 추격이었다고 청산 전체 손익을 추격 비용으로 돌리지 않는다. 추격은 5분봉(30일 보관)이 있어야 판정하고, 모르면 직전 회차 판정을 잇는다 |
| 미러 계산 시점 (슬라이스 4) | 요청 때 센다 — 저장할 표가 없고(`DB-REQ-031` 은 결과 · 계획만) 재료 쿼리가 다섯이라 싸다(로컬 14ms). 결과 · 라벨 · 태그만 배치(6시간마다 `:35`, 멱등)가 저장한다. 기획서의 "미러 집계 일 1회 → 읽기 뷰"에서 바꿨다 |
| "그냥 들고 있었으면" (슬라이스 4) | 둘이다 — 포트폴리오 단위는 첫 거래일 구성 보유 vs 실제 TWR(순입금은 같은 날 같은 비중 매수 가정, 사용자 결정 2026-09-27 — TWR 은 입출금에 불변이라 식이 단순해진다), 결과 단위(`benchmarkReturn`)는 청산 30일 뒤 종가. 결과 단위를 "지금 종가"로 하면 매일 값이 바뀐다 |
| `market` 공개 API (FR-9f) | `highestCloseBetween(symbol, from, to)` — 추격 판정 재료(5분봉 구간 최고 종가) |

### 2. 배치

| 위치 | 내용 |
|---|---|
| `EvaluateTradeDecisions` (FR-9d) | 사용자별 · 멱등 · 지운 매도 결과 정리 · 거래 5,000건 초과면 쓰지 않음(`truncated`) · 사용자 한 명 실패가 다른 사용자를 막지 않음. `investment-insight.worker` 6시간마다 `:35` + 부팅 1회. 코인 · 국내를 따로 되감는다(`DecisionOutcomeStore` 자산군 인자, `loadTradeHistory(…, assetType)` 계획은 그 자산군 거래 연결분만, `SRV-REQ-040` FR-47) |
| 월간 복기 | 매일 06:40 + 부팅 1회가 지난달 것을 채운다 |

### 3. 행동 측정 (FR-13)

| 항목 | 내용 |
|---|---|
| 저장하지 않는 측정 | 행동 3규칙(과매매 · 패닉 · 추격)을 저장하지 않는 측정으로 — `AnalyzeTradingBehavior` 가 판정만 돌려준다. 행동 코치 · 코치 상세(`behaviorFacts`) · 추천 점수 행동 감점이 요청 때 같은 판정을 본다. 남은 행은 TTL 6시간으로 피드 · 대시보드에서 사라진다 (FEATURE-009 FR-21) |

### 4. 자산군 · 국내 주식

| 항목 | 내용 |
|---|---|
| 리스크 스냅샷 · 사이즈 · 계획 연결 | 보유 · 거래는 코인 + 국내 주식(미국 주식 제외 · 국내 주식 수수료 env 절반씩). 응답 모양은 같다(`SRV-REQ-040` FR-38) |
| 사이즈 비용 (`sizingCosts`) | 국내 주식 손실은 수수료 양쪽 + 매도 거래세(청산 금액에만, 매도일 표). `calculateSizing` 에 `sellTaxRate`(없으면 0 — 코인 같음) · 응답 `assumptions.sellTaxRate` (`SRV-REQ-040` FR-44) |
| 공용 규칙 옵션 | `walkPortfolioDays(…, tradingDays)`(주어지면 그 날만 걷는다) · `dispositionMirror(…, { carryForward })`(그날 봉이 없으면 직전 거래일 종가). 기본값이 기존 동작 |
| 행동 미리보기 | `PreviewTradeBehavior` 자산군 · 편도 수수료. "오를 확률" 계획은 시세 자산군으로 가른다(코인판이 국내 계획을 더는 채점하지 않는다) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. FR 표 · 결정 목록을 API Specs · API Integration 으로 옮겼다
  - 2026-10-29 전수 조사 정정: Summary "예산 게이지 3개"는 슬라이스 1 당시 — 지금 게이지 5(+ `btcBeta` · `portfolioVolatility`) + 측정 2(FR-17)
  - 옛 표기: 사이즈 계산 · 입력 중 미리보기는 `POST /coach/size-check`, 예산은 `GET /api/coach/risk-budget` · `PUT /coach/risk-budget`. FR-13 은 워커 단계 · `behavior_analysis` 쓰기(`saveBehavior` · `findActiveBehavior`)를 지웠다
  - 완료 상태(옛 표): FR-1 완료(슬라이스 1) · FR-9 완료(슬라이스 4) — FR-9a~9f, FR-21(알림 끄기)은 FR-13 · FR-20 · 22 는 FR-14a · 14b(슬라이스 7) · FR-12 · FR-13 완료(슬라이스 5) · FR-14a · FR-14b 완료(슬라이스 7) · FR-15 · FR-16 완료(F010 슬라이스 2) · FR-17 완료(슬라이스 9) · FR-10 완료(슬라이스 6) — FR-10a~10e · FR-11 완료(슬라이스 2)
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/rest/controllers/trade-risk.controller.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `salt-server/src/coach/application/ManageMonthlyReview.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/coach/application/__tests__/monthlyReview.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
- **2026-10-30**: 파일만 걸침 — 웹 `@repo/core` `tradeRisk.ts`(이 REQ 를 언급) 설정 타입 추가. 서버 무변경
- **2026-10-29**: F009 슬라이스 10(FR-27 매입가 숨김 화면) — **변경 없음.** S1 저장(`hidePurchasePrice` · PATCH 검증 `z.boolean()`)을 그대로 쓴다
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-29**: 슬라이스 9 FR-17(FEATURE-009 FR-26) — risk-budget `portfolioVolatility.contributions` · `tail` **추가만**. 계산은 `policy/portfolioVolatility`(FR-46 행렬 재사용), 국내 이름 · 로고는 `MarketProbe.assetLabels`(실패해도 게이지 나감). DDL 없음. 근거 `reports/checklists/SRV-REQ-038.md` §슬라이스 9
- **2026-10-26**: F011 슬라이스 7(`SRV-REQ-040` FR-45) — `CheckTradeSize` 가 국내 주식 매수에 `gapScenarios` 를 더한다(정책 `krGapScenarios` 는 `sizing.ts`). 코인 응답 무변경 · `calculateSizing` 무변경
- **2026-10-26**: F011 슬라이스 7c(`SRV-REQ-040` FR-44) — `sizingCosts`: 국내 주식 손실은 수수료 양쪽 + 매도 거래세(청산 금액에만, 매도일 표). `sizingFeeRatePerSide` 삭제 · `calculateSizing` 에 `sellTaxRate`(없으면 0 — 코인 무변경) · 응답 `assumptions.sellTaxRate`
- **2026-10-26**: F011 슬라이스 7d(`SRV-REQ-040` FR-47) — 국내 미러는 별도 유스케이스(`GetKrBehaviorMirror`)로, 코인 미러는 무변경. 공용 규칙에 옵션 두 개만: `walkPortfolioDays(…, tradingDays)`(주어지면 그 날만 걷는다) · `dispositionMirror(…, { carryForward })`(그날 봉이 없으면 직전 거래일 종가). 둘 다 기본값이 기존 동작
- **2026-10-26**: F011 슬라이스 7d 후속(`SRV-REQ-040` FR-47) — `EvaluateTradeDecisions` 가 코인 · 국내를 따로 되감는다 · `DecisionOutcomeStore` 자산군 인자(기본 코인) · `loadTradeHistory(…, assetType)` 계획은 그 자산군 거래 연결분만(그전엔 코인 회차가 국내 연결 계획 라벨을 `null` 로 덮었다) · `PreviewTradeBehavior` 자산군 · 편도 수수료 · `ListDecisionOutcomes` 자산군. 코인 숫자 무변경
- **2026-10-26**: F011 슬라이스 7e(`SRV-REQ-040` FR-46) — `GetRiskBudget` 게이지 `portfolioVolatility`(보유 합산 변동성 범위). 일봉 조회 하나 추가(최근 400일) · 실패는 그 칸만
- **2026-10-26**: F011 7d 실데이터 수정 — `ListDecisionOutcomes` 가 국내 목록에만 종목 `name` · `logoUrl`(`assetLabels`). 코인 목록 무변경
- **2026-10-26**: F011 슬라이스 7f(`SRV-REQ-040` FR-48) — 월간 복기(FR-10)가 자산군마다 한 벌: `BuildMonthlyReview`/`GetMonthlyReview` `assetType`(기본 코인 — 기존 의미 그대로) · `buildMonthlyReview` `kr` 옵션(KST 벽시계 · 거래일 · 거래일 보유) · `ipsDeviation`/`benchmarkMirror` `tradingDays` 옵션 · "오를 확률" 계획을 시세 자산군으로 가름(코인판이 국내 계획을 더는 채점하지 않는다) · 월초 배치가 두 자산군
- **2026-10-26**: F011 7f 후속 — 월간 복기 IPS 이탈(FR-10)이 코인 · 국내 거래가 다 있는 달은 두 자산군 합산(`ipsDeviation.scope`, `combinedIpsSource`) — 리스크 예산 게이지와 같은 범위. 한 자산군만이면 그대로
- **2026-10-08**: F011 슬라이스 4 — 리스크 스냅샷 · 사이즈 · 계획 연결에 국내 주식(보유 · 거래 코인 + 국내 주식, 미국 주식 제외 · 국내 주식 수수료 env 절반씩). 응답 모양 무변경. 근거 `SRV-REQ-040` FR-38
- **2026-09-27**: 슬라이스 4 FR-9(9a~9f) — 판정 배치 · 결정 결과 · 자동 태그 · 미러 · 태그 확정. 새 경로 3(`GET /mirror` · `GET /outcomes` · `PUT /outcomes/:id/tags`) + `PATCH /plans/:id` 에 `userAdherenceLabel`. 마이그레이션 없음(슬라이스 1 스키마). 근거 `reports/checklists/SRV-REQ-038.md` §슬라이스 4
- **2026-09-27**: 슬라이스 5 FR-12 · FR-13 — size-check `behavior`(태그 후보 · 엣지 없음 · 매도 프레이밍, 요청 `hasPlan`) · 행동 알림을 요청 시 측정으로(워커 단계 · `behavior_analysis` 쓰기 삭제). 마이그레이션 없음. 근거 `reports/checklists/SRV-REQ-038.md` §슬라이스 5
- **2026-09-27**: 슬라이스 6 FR-10(10a~10e) — 시나리오 · Brier · 진입 전 체크리스트 · 한 종목 상한 입력 · 월간 복기. 새 경로 1(`GET /review/monthly`) · risk-budget 응답 `scenarios` · `settings.maxSingleAssetWeight` · PUT `maxSingleAssetWeight` · mirror 응답 `brier` · size-check `behavior.checklist` · plans `checklist`. 마이그레이션 2(`DB-REQ-031` FR-11 · 12, 추가만). `benchmarkMirror` 를 일별 평가금 흐름(`portfolioSeries`)으로 옮겨 복기와 같은 규칙을 쓴다(값 불변 — 슬라이스 4 테스트 그대로). 근거 `reports/checklists/SRV-REQ-038.md` §슬라이스 6
- **2026-09-27**: 슬라이스 7 FR-14a · 14b — 미러 응답 `streak` · `timing`(`GET /coach/mirror` 필드 추가만, 새 경로 없음). 이미 읽은 결과 · 거래에서 세서 쿼리가 늘지 않는다. 저장 · 마이그레이션 없음. 기획 정정: FEATURE-009 FR-22 "시각이 없으면 섹션 없음" → 요일은 늘 보이고 시간대만 뺀다. 번호 정정 — 커밋 `5d3e5db` 메시지는 FR-12 로 적혀 있지만 FR-12 는 슬라이스 5(입력 중 미리보기)의 번호다. 비어 있던 FR-14 로 옮기고 코드 주석도 같이 고쳤다(push 전 히스토리를 다시 쓰지 않았다). 근거 `reports/checklists/SRV-REQ-038.md` §슬라이스 7
- **2026-09-24**: 슬라이스 3 — **서버 변경 없음.** BFF(`BFF-REQ-038`)가 FR-1 · 5 · 6 · 7 과 `POST /portfolio/transactions` 를 그대로 소비. 거래 + 계획은 BFF 가 순서대로 두 번 부른다 — 한 트랜잭션으로 옮길지는 슬라이스 4 전에 결정
- **2026-09-24**: 슬라이스 2 FR-11 — 실현 변동성 읽기(`FC-REQ-006`). 메서드 하나 · 응답 계약 변경 없음
- **2026-09-24**: 신설 · 슬라이스 1 FR-1~8 구현. 근거 `reports/checklists/SRV-REQ-038.md`
