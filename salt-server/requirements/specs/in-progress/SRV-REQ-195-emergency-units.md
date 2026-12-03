---
id: SRV-REQ-195
split_from: SRV-REQ-045
feature: F012
area: server
kind: API
title: 저축 > 비상시 비교와 실물 단위 API
priority: high
labels: [API 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
---

## Summary

목표에서 꺼내기와 빌리기를 비교하는 API 와 실물 단위 API 를 정의한다.

비교는 저장하지 않고 사용자가 넣은 금리만 쓴다. 상품이나 링크는 주지 않는다. 실물 단위는 모은 돈이 몇 개에 해당하는지 보여 주는 사용자 정의 값이다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 목표만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### POST /api/savings/goals/{id}/emergency-compare

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `amount` | O | 원 단위 정수, 모은 돈 이하 |
| `loanRate` | O | 연 0~30 |
| `loanMonths` | O | 1~120 |

```json
{ "amount": 1000000,
  "withdraw": { "planMonthBefore": "2027-11", "planMonthAfter": "2028-01", "delayMonths": 2, "reason": null },
  "loan": { "months": 12, "annualRate": "7", "firstPayment": 86527, "firstMonths": 4, "restPayment": 86526, "restMonths": 8, "totalInterest": 38316 },
  "loanReason": null, "assumptions": ["loan_paid_outside_goal"] }
```

| 필드 | 설명 |
|---|---|
| `withdraw` | 꺼냈을 때 계획 도달 달의 이동 |
| `loan` | 원리금 균등. 총액을 달 수에 원 단위로 나누고 앞 `firstMonths` 개월에 1원을 더한다 |
| `loanReason` | 총액이 달 수보다 작으면 `loan` 은 `null` 이고 `amount_too_small` |
| `assumptions` | 상환은 목표 적립과 따로 낸다고 본다 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `EMERGENCY_AMOUNT_INVALID` | 금액이 0 이하 |
| 400 `EMERGENCY_AMOUNT_NOT_WHOLE` | 원 단위가 아님 |
| 400 `EMERGENCY_AMOUNT_OVER_SAVED` | 모은 돈 초과 |
| 400 `EMERGENCY_RATE_INVALID` | 금리 범위 밖 |
| 400 `EMERGENCY_MONTHS_INVALID` | 개월 범위 밖 |
| 404 `GOAL_NOT_FOUND` | 없거나 남의 목표 |

### POST /api/savings/goals/{id}/units

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `name` | O | 1~30자 |
| `unitPrice` | O | 0 초과 |

201 로 갱신된 상세를 준다.

### DELETE /api/savings/goals/{id}/units/{unitId}

본인 단위만 지우고 갱신된 상세를 준다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `UNIT_NAME_INVALID` | 이름 길이 |
| 400 `UNIT_PRICE_INVALID` | 단가가 0 이하 |
| 404 `UNIT_NOT_FOUND` | 없는 단위 |
| 409 `UNIT_LIMIT` | 목표당 3개 초과 |

---

## API Integration

### 1. 계산과 환산

| 항목 | 동작 |
|---|---|
| 반올림 | 대출 총액에서 한 번만 |
| 실물 환산 | 모은 돈 나누기 단가, 내림 |
| 동시 요청 | 목표 행을 잠가 상한을 넘지 않게 한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-12, FR-16
- **2026-11-03**: 비상시 비교와 실물 단위 구현. 상환액 올림 방식에서 총액을 달에 나누는 방식으로 바꿈. 원 단위가 아닌 금액은 거절
