---
id: SRV-REQ-038
feature: F009
area: server
kind: API
title: 코치 > 매매 크기 계산 API
priority: high
labels: [API 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

사려는 크기가 내 손실 예산에서 얼마인지 계산하는 API 를 정의한다.

서버가 Decimal 로 계산한다. 못 구한 값은 0 이나 기본값으로 채우지 않고 `null` 과 이유를 준다. 주문을 실행하지 않는다.

---

## API Specs

모든 경로는 `/api/coach` 아래이고 로그인이 필요하다. 응답은 `{ success, message, data }` 형식이다. 금액(`*Krw`)은 원 정수, 비율(`*Rate`, `*Weight`)은 소수(0.28 = 28%), 수량은 소수 8자리다.

### POST /api/coach/size-check

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `symbol` | O | 종목 |
| `side` | O | `buy`, `sell` |
| `quantity`, `price` | O | 0 초과 |
| `stopPrice` | X | 손절가 |
| `winRate`, `payoffRatio` | X | 승률(0~1)과 손익비. 함께 보낸다 |
| `hasPlan` | X | 계획이 있는지 |

```json
{ "symbol": "BTC", "side": "buy", "status": "…", "maxLossKrw": 105000, "perTradeBudgetRate": 0.525,
  "monthlyBudgetRemainingKrw": 800000, "referenceMaxQuantity": { "value": 0.00190000, "limitedBy": "…" },
  "unavailable": {}, "orderExecution": false }
```

| 필드 | 설명 |
|---|---|
| `maxLossKrw`, `lossPerUnitKrw` | 최대 손실과 단위 손실 |
| `perTradeBudgetRate`, `monthlyBudgetRemainingRate`, `monthlyBudgetRemainingKrw` | 1회 예산 대비, 월 남은 예산 대비 |
| `referenceMaxQuantity` | 참고 수량 상한(내림)과 무엇에 걸렸는지 |
| `volTargetWeight`, `currentWeight`, `projectedWeight` | 변동성 목표 비중, 현재와 거래 뒤 비중 |
| `consecutiveLoss` | 5번 연속 손절 때 금액 |
| `kelly` | `full`, `half`, `quarter`, `hasEdge`. 추정 오차 안내 코드 `edge_estimate_uncertain` |
| `unavailable` | 필드별 이유 |
| `gapScenarios` | 국내 주식 매수만. 하한가와 과거 갭 두 줄, 안내 코드 `stop_may_not_fill` |
| `assumptions` | 편도 수수료, 매도세, 갭 가정 없음, 목표 변동성, 종목 상한 |
| `volatilityAsOf`, `asOf` | 기준 시각 |
| `behavior` | 저장 전 행동 미리보기 |
| `orderExecution` | 늘 `false` |

| `unavailable` 이유 | 뜻 |
|---|---|
| `stop_price_missing`, `stop_not_below_entry` | 손절가가 없거나 진입가 이상 |
| `budget_not_set` | 예산 미설정 |
| `no_portfolio_value` | 평가금 없음 |
| `monthly_budget_exhausted` | 이번 달 예산 소진 |
| `insufficient_data` | 자료 부족 |
| `not_applicable_sell` | 매도에는 없는 값 |

`behavior` 는 `{ status, candidateTags, chasingUnknown, edgeWarnings, sellFraming, checklist }` 다. 거래가 5,000건을 넘으면 `{ status: "truncated" }` 만 준다.

---

## API Integration

### 1. 계산 규칙

| 항목 | 동작 |
|---|---|
| 최대 손실 | 수량 × ((진입가 − 손절가) + (진입가 + 손절가) × 0.05%). 갭은 가정하지 않는다 |
| 참고 수량 | 1회 예산 ÷ 단위 손실과 한 종목 상한 수량 중 작은 값. 현금은 알 수 없어 넣지 않는다 |
| 월 손익 | 지금 평가금 − 월초 평가금 − 순유입. 월초 종가가 하나라도 없으면 `insufficient_data` |
| 실현 변동성 | 예측의 실현 변동성 값. 막혔거나 3일 넘게 묵으면 `null` |
| 국내 주식 비용 | 수수료 양쪽과 매도 거래세(청산 금액에만, 매도일 기준 세율) |
| 보유 범위 | 코인과 국내 주식. 미국 주식은 뺀다 |
| 스냅샷 | 리스크 예산 게이지와 같은 보유 스냅샷을 읽는다 |
| 반올림 | 응답으로 바꿀 때 한 번 |

### 2. 행동 미리보기

| 항목 | 동작 |
|---|---|
| 매수 | 이 거래가 저장되면 붙을 자동 태그 후보. 그중 이득이 없던 태그만 `edgeWarnings` |
| 매도 | 남은 매수에 연결된 최신 손절가와 현재가. 매입가와 손익률은 주지 않는다 |
| 체크리스트 | 매수만. 손익 합이 음수인 태그를 비용 순 3개까지 질문하고 실패를 미리 상상하는 문장을 더한다 |
| 저장 | 하지 않는다. 미리보기만 실패하면 `behavior` 는 `null` 이고 계산 결과는 그대로 준다 |

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 BFF 거래 기록 · 계획 컨트롤러 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4, FR-8, FR-11, FR-12, FR-10(체크리스트). 국내 확장은 `SRV-REQ-040` FR-38, FR-44, FR-45
- **2026-10-26**: 국내 주식 갭 시나리오와 매도 거래세 반영
- **2026-09-27**: 행동 미리보기와 체크리스트 추가
- **2026-09-24**: 처음 구현
