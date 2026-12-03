---
id: DB-REQ-115
split_from: DB-REQ-038
feature: F013
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
title: "가계부 > 고정비 스키마 정의"
priority: high
labels: [스키마 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

고정비에서 숨긴 가맹점과 금액 증가 기록 표를 정의한다.

고정비 후보는 저장하지 않고 지출에서 계산한다.

---

## Data Definition

### fixed_cost_hidden

| 컬럼 | 설명 |
|---|---|
| `user_id`, `merchant_key` | 기본키. 키 1~40자 |
| `hidden_at` | `고정비 아니에요` 를 누른 시각 |

- 숨긴 가맹점은 후보와 증가 알림에서 모두 뺀다.

---

### fixed_cost_increase

| 항목 | 값 |
|---|---|
| 유일 | `(user_id, merchant_key, month)`. 달마다 한 번 |
| 컬럼 | `previous`, `current`, `category`, `expense_id`, `detected_at` |
| 제약 | `current > previous > 0` |
| 지출 삭제 | 기록은 남는다 |
| 이벤트 | 가맹점 키는 싣지 않는다 |

---

### 후보 계산용 인덱스

`expense (user_id, spent_on)`, 가맹점이 있고 `exact` 이며 템플릿 입력이 아닌 행만. 실측 0.055ms.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-038 의 Changelog 에 대응표가 있다
