---
id: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 지출 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

지출을 적고 지우는 API 를 정의한다.

입력은 모두 수동이고 외부 계좌 연동은 없다. 예산을 넘어도 막거나 경고하지 않고 남은 금액만 음수로 보여 준다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### POST /api/household/expenses

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `amount` | O | 원 단위 정수, 0 초과 |
| `spentOn` | X | 쓴 날. 미래 불가 |
| `category` | O | 분류 키 |
| `paymentMethod` | X | 기본 `card` |
| `merchant` | X | 100자까지 |
| `precision` | X | `exact`(기본) 또는 `approx` |
| `inputKind` | X | 기본 `quick` |
| `installmentMonths` | X | 2~36 |
| `memo` | X | 400자까지 |
| `emotion`, `feltNow` | X | 감정 태그와 산 직후 만족 |

```json
{ "expenses": [{ "id": "…", "amount": 12000, "spentOn": "2026-12-03", "category": "food", "precision": "exact" }],
  "savedTotal": 12000, "envelope": { "key": "food", "budget": 300000, "spent": 120000, "remaining": 180000 },
  "monthTotal": 540000, "savedWorkMinutes": null }
```

| 필드 | 설명 |
|---|---|
| `expenses` | 저장한 행 |
| `savedTotal` | 이번에 적은 합 |
| `envelope` | 그 분류의 봉투. 남은 금액은 음수 가능 |
| `monthTotal` | 이번 달 합 |
| `savedWorkMinutes` | 노동시간 환산을 켰을 때만 |

### POST /api/household/expenses/batch

`{ expenses: [...] }` 로 30건까지 한 트랜잭션에 저장한다. 응답 모양은 같다.

### DELETE /api/household/expenses/{id}

본인 지출만 지운다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `EXPENSE_AMOUNT_INVALID`, `EXPENSE_AMOUNT_TOO_LARGE` | 금액 |
| 400 `EXPENSE_DATE_FUTURE`, `EXPENSE_DATE_TOO_OLD` | 날짜 |
| 400 `EXPENSE_CATEGORY_UNKNOWN` | 없거나 보관한 분류 |
| 400 `EXPENSE_PAYMENT_UNKNOWN`, `EXPENSE_INPUT_KIND_INVALID`, `EXPENSE_PRECISION_INVALID` | 결제수단, 입력 방식, 정확도 |
| 400 `EXPENSE_INSTALLMENT_INVALID` | 할부 개월 |
| 400 `EXPENSE_REQUIRED`, `EXPENSE_TOO_MANY` | 묶음 입력 개수 |
| 404 `EXPENSE_NOT_FOUND` | 없거나 남의 지출 |

---

## API Integration

### 1. 저장

| 항목 | 동작 |
|---|---|
| 대략 금액 | `approx` 는 입력 방식 `approx` 에서만 허용한다. 월 통계에서 정확과 대략을 나눈다 |
| 목표 시계 | 저축 서비스를 직접 부르지 않는다. BFF 가 저장 뒤 붙이고, 300ms 안에 못 받으면 `pending` 으로 둔다(`SRV-REQ-045`) |
| 삭제 | 반복 예정을 확인해 만든 지출을 지우면 그 예정 행을 먼저 예정 상태로 되돌린다 |
| 이벤트 | `household.ExpenseRecorded`. 분류 키만 싣고 분류 이름은 싣지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-6, FR-21
- **2026-11-04**: 첫 구현. 삭제 추가
