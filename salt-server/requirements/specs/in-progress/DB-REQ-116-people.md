---
id: DB-REQ-116
split_from: DB-REQ-038
feature: F013
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
title: "가계부 > 사람 장부 · 경조사 봉투 스키마 정의"
priority: high
labels: [스키마 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

사람에게 주고받은 돈과 한 해 경조사 예산 표를 정의한다.

사람 이름과 금액은 민감 정보로 표시한다.

---

## Data Definition

### person_entry

| 컬럼 | 설명 |
|---|---|
| `person` | 이름 1~20자 |
| `direction` | `gave`, `received` |
| `amount` | 0 초과 |
| `occasion` | `wedding`, `funeral`, `first_birthday`, `birthday`, `housewarming`, `holiday`, `other` |
| `happened_on` | 날짜 |
| `memo` | 100자 |

- 인덱스 `(user_id, happened_on)`, `(user_id, person)`

---

### occasion_envelope

| 컬럼 | 설명 |
|---|---|
| `user_id`, `for_year` | 기본키. 해는 2000~2100 |
| `amount` | 0 초과 |

- 남은 금액은 계산한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-038 의 Changelog 에 대응표가 있다
