---
id: DB-REQ-112
split_from: DB-REQ-038
feature: F013
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
title: "가계부 > 매달 나가는 돈 · 리볼빙 스키마 정의"
priority: high
labels: [스키마 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

반복 지출 템플릿, 그 달의 예정 건, 리볼빙 명세 표를 정의한다.

템플릿은 매달 반복되고, 달마다 예정 한 건이 생긴다. 확인하면 지출과 이어진다.

---

## Data Definition

### recurring_template

| 컬럼 | 설명 |
|---|---|
| `name` | 1~40자 |
| `amount`, `category`, `payment_method` | 금액 0 초과 |
| `day_of_month` | 1~31 |
| `confirm_required` | 확인 필요 여부 |
| `starts_month` | 시작 달 |
| `ended_at` | 끝내도 행은 남는다 |

- 주기 열 없이 매달이다. 다음 예정일은 날짜 규칙으로 계산한다.

---

### recurring_occurrence

| 항목 | 값 |
|---|---|
| 유일 | `(template_id, month)` |
| `status` | `scheduled`, `confirmed`, `skipped` |
| 제약 | `confirmed` 이면 `expense_id` 가 있고, `scheduled` 이면 `decided_at` 이 없다 |
| 지출 삭제 | 예정 건을 먼저 되돌린다 |
| 인덱스 | `(user_id, month)`, 예정 건의 `due_on`, `expense_id` |

---

### revolving_plan

| 컬럼 | 설명 |
|---|---|
| `label` | 1~20자 |
| `balance` | 이월 잔액. 0 초과 |
| `pay_ratio` | 결제 비율 10~100 |
| `annual_rate` | 수수료율. 0 초과 20 이하 |
| `statement_month` | 명세서 달의 첫날 |
| `ended_on` | 끝낸 날 |

- 월 청구액은 계산하고 저장하지 않는다. 인덱스 `(user_id, statement_month)`.
- 할부는 지출의 `installment_months` 가 담당한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-038 의 Changelog 에 대응표가 있다
