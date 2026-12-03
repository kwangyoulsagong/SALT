---
id: DB-REQ-018
feature: F004
area: db
kind: FUNC
title: "투자 > AI 코치 추천 데이터 불변식 스키마 정의"
priority: high
labels: [스키마 정의, db, invariant, render-gate, cooldown, feedback]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

AI 코치 추천에서 데이터가 항상 지켜야 하는 규칙을 정의한다.

근거, 과거 적중률, 실패 사례가 모두 있어야 추천을 보여준다. 실패 사례는 지난 판단과 추천을 기록해 둔 표(`symbol_judgment_snapshots`, `coach_recommendation_snapshots`)에서 읽는다.

## Data Definition

### 추천을 보여주는 조건 (FR-1~5)

| 필요한 것 | 어디서 오나 |
|---|---|
| 근거 | 추천에 저장한 이유(`reasons`)와 주요 요인(`topCandidateFactors`) |
| 적중률, 실패 사례 | 지난 기록을 채점한 결과(`SRV-REQ-024` FR-105, FR-134, FR-176) |

- 신호 종류(`signalType`)가 없으면 성적을 찾을 수 없으므로 보여주지 않는다.
- 신호 종류와 성적의 연결은 코드가 아니라 데이터로 관리한다.
- 표본이 20건 미만이면 표본 부족(`insufficient_sample`)으로 본다.
- 성적 데이터가 없을 때 카드가 안 보이는지 테스트한다.
- 보여주지 않는 것은 오류가 아니다. `renderable: false`와 이유(`blockedReason`)를 돌려준다.

### 피드백 (FR-10~14)

- 추천 하나에 피드백은 하나다. 다시 남기면 덮어쓴다.
- 추천을 지우면 피드백도 지운다.
- 이유(`reasonCode`)는 정해진 4가지 중 하나이거나 비어 있다. 메모는 500자까지다.
- 피드백을 점수에 반영할지는 정하지 않았다. 지금은 기록만 한다.

### 다시 만들기 대기 시간 (FR-20~24)

- 추천 다시 만들기는 5분에 한 번이다. 이 시간은 설정값이다.
- 실패한 요청과 거절한 요청(`cooldown_rejected`)도 기록한다.
- 서버가 주기적으로 만드는 것(`worker`)에는 적용하지 않는다.

### 값의 범위 (FR-30~33)

- 점수(`score`)는 0~100이다. 확률이 아니며 응답에 설명(`scoreNote`)을 함께 보낸다.
- 행동(`action`)은 `buy`, `sell`, `hold`, `rebalance` 중 하나다.
- 종류(`kind`)는 `recommendation`, `coach_feedback`, `behavior`, `risk`, `symbol_judgment` 중 하나다.
- 신뢰도(`confidence`)는 새 코드에서 읽지도 쓰지도 않고 응답에도 넣지 않는다.

### 저장하지 않는 것 (FR-40~43)

- AI에 보낸 지시문과 AI의 원래 답은 저장하지 않는다. 해설 문장만 저장한다.
- 생성 기록에는 AI를 썼는지와 걸린 시간만 남긴다.
- 지시문에 계좌 정보나 거래소 키를 넣지 않는다.

### 추천하지 않는 것 (FR-50~53)

- 보유하지 않은 미국 개별 종목은 새로 사라고 추천하지 않는다.
- 이 판정에는 자산 종류, 행동, 보유 여부, 지수/ETF인지가 필요하다. 지수/ETF를 가려낼 데이터는 아직 없다.
- 국내 주식은 저장하는 추천에서만 뺀다. 실시간 시세, 판단, 가격 구간은 소유자에게 보여준다.

### 종목 판단 (FR-60~62)

- 신호 종류는 `<mode>.<action>` 모양이다. 예: `scalp.review_short_opportunity`.
- 같은 종목, 같은 모드, 같은 시간대에는 판단 기록이 하나만 남는다.

### 가격 구간 (FR-63 · FR-64 · FR-67 · FR-68)

- 요청할 때 서버가 계산한다. 보유 중이면 익절·손절 3단계 가격, 아니면 지난 종가의 낮은 값, 중간값, 높은 값이다.
- 수익률, 목표가, 도달 예상 시점은 만들지 않는다.
- 데이터가 부족하면 구간을 만들지 않고 이유를 알려준다.
- 보유하지 않은 미국 개별 종목에는 구간을 만들지 않는다.
- 보유 여부는 거래 기록으로 계산한 보유 내역을 따른다.

### 게이지 적중률 (FR-65 · FR-66)

- 표본이 20건 미만이면 표본이 적다고 표시한다(`lowSample`). 숨기지 않는다.
- 30일 뒤 가격이 아직 없는 최근 기록은 계산에서 뺀다.

### 관련 문서와 남은 질문

- 먼저 읽을 문서는 `DB-REQ-017`, `DB-REQ-013`이고, 구현은 `SRV-REQ-024`가 맡는다. 신호 종류 연결은 `DB-REQ-019` FR-20~24를 따른다.
- 지수/ETF를 구분하는 칼럼을 둘지, 허용 목록(`VOO`, `SPY`, `QQQ`)을 둘지 정해야 한다.

## Changelog

- 구현: `generationCooldown.ts` · `GetCoachDetail.ts` · `@@unique([userId, insightId])` · `score` CHECK · `DB-REQ-017` FR-50
- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전: 실패사례 출처 `IndicatorTrackRecord.missesJson`, 적중률 `signal-performance` 계산(`InvestmentInsight` + `PriceHistory`), FR-2 · FR-4 는 `IndicatorTrackRecord.indicator` 기준. `kind` 4종
- **2026-10-29**: 전수 조사 — 실패사례 출처는 원장(`src` 에 `IndicatorTrack*` 0건). FR-3 "표본 1건 + `lowSample`"(B18, `SRV-REQ-024` FR-32) 폐기. FR-20~24 · 60~66 구현 확인, to-do → in-progress
- **2026-09-21**: 갭 감사 D11 ~ D13 — INV-14 · FR-67 확정, Q3 닫음
- **2026-09-21**: 갭 감사 — INV-10~14 · FR-60~68 추가(D2 · D3 · B9 · B10 · B18 · D11 · D12), FR-32 개정. 근거 `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
