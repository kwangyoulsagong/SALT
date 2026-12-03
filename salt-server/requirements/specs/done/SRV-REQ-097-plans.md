---
id: SRV-REQ-097
split_from: SRV-REQ-038
feature: F009
area: server
kind: API
title: 코치 > 거래 계획 API
priority: high
labels: [API 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

거래 전에 적는 계획의 저장, 수정, 조회 API 를 정의한다.

종목과 방향 외에는 모두 선택이다. 거래에 연결한 뒤에는 채점 기준을 바꿀 수 없고 계획은 지우지 않는다. 매입가 숨김 설정도 함께 다룬다.

---

## API Specs

모든 경로는 로그인이 필요하고 응답은 `{ success, message, data }` 형식이다. 가격은 단가 그대로, 비율은 소수다.

### POST /api/coach/plans

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `symbol`, `side` | O | 종목, `buy` 또는 `sell` |
| `transactionId` | X | 연결할 거래 |
| `stopPrice`, `targetPrice`, `plannedQuantity` | X | 0 초과 |
| `thesis`, `invalidation` | X | 1~200자 |
| `reviewAt` | X | 다시 볼 시각 |
| `probabilityUp` | X | 오를 확률 0~1 |
| `checklist` | X | `{ shown, checked }`. `checked` 는 `shown` 안. 만든 뒤 고치지 않는다 |

201 로 계획을 준다.

| 필드 | 설명 |
|---|---|
| `id`, `transactionId`, `symbol`, `side` | 식별 |
| `stopPrice`, `targetPrice`, `plannedQuantity`, `thesis`, `invalidation`, `reviewAt`, `probabilityUp`, `checklist` | 적은 값 |
| `plannedAt`, `createdAt`, `updatedAt` | 시각 |
| `locked` | 거래에 연결돼 잠겼는지 |
| `adherence` | `{ label, userLabel, evaluatedAt }` |

### GET /api/coach/plans

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `symbol` | X | 종목 |
| `limit` | X | 1~100, 기본 20 |

응답 `{ plans }`.

### PATCH /api/coach/plans/{id}

위 값을 고치거나 `null` 로 지운다. `userAdherenceLabel`(`honored`, `stop_not_honored`, `stop_slipped`, `size_exceeded`)은 잠겨도 바꿀 수 있다.

#### Error

| 코드 | 경우 |
|---|---|
| 404 `COACH_TRADE_PLAN_NOT_FOUND` | 없거나 남의 계획 |
| 404 `COACH_TRADE_PLAN_TRANSACTION_NOT_FOUND` | 연결할 거래 없음 |
| 400 `COACH_TRADE_PLAN_TRANSACTION_SYMBOL`, `COACH_TRADE_PLAN_TRANSACTION_SIDE` | 종목이나 방향이 다름 |
| 409 `COACH_TRADE_PLAN_ALREADY_LINKED` | 이미 연결됨 |
| 409 `COACH_TRADE_PLAN_LOCKED` | 잠긴 값을 바꿈 |

### PATCH /api/ai-coach/profile

`{ hidePurchasePrice }` 로 매입가 숨김을 저장한다. 예산 값은 프로필 응답에 없고 리스크 예산 API 가 준다.

---

## API Integration

### 1. 연결과 잠금

| 항목 | 동작 |
|---|---|
| 연결 | 본인의 같은 종목, 같은 방향 거래에 한 번 |
| 잠금 | 손절가, 계획 수량, 오를 확률. 쓰기 조건으로 걸어 동시 요청도 통과하지 못한다 |
| 국내 주식 | 국내 거래에도 연결한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6, FR-7, FR-10(체크리스트 기록)
- **2026-09-27**: 체크리스트 기록과 준수 라벨 수정 추가
- **2026-09-24**: 처음 구현
