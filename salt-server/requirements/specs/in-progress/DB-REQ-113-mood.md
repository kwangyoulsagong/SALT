---
id: DB-REQ-113
split_from: DB-REQ-038
feature: F013
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
title: "가계부 > 지출 감정 · 달력 · 설정 스키마 정의"
priority: high
labels: [스키마 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

지출에 붙인 감정, 무지출 스티커, 근무 시간 환산 설정 표를 정의한다.

감정과 급여 설정은 민감 정보로 표시한다.

---

## Data Definition

### expense_tag

| 컬럼 | 설명 |
|---|---|
| `expense_id` | PK. 지출을 지우면 함께 지워진다 |
| `emotion` | `stress`, `reward`, `boredom` |
| `felt_now` | 1~5 |
| `tagged_on` | 적은 날 |
| `felt_next` | 다음 날 만족도 1~5 |
| `next_decided_at` | 답하거나 넘긴 시각 |

- 아직 묻지 않은 것만 담는 부분 인덱스 `(user_id, tagged_on)`.

---

### calendar_sticker

| 컬럼 | 설명 |
|---|---|
| `user_id`, `sticker_on`, `kind` | 기본키. `kind` 는 `no_spend` |

- 연속 일수 열은 없다.

---

### household_setting

| 컬럼 | 설명 |
|---|---|
| `user_id` | 기본키 |
| `work_hours_on` | 켜짐 여부 |
| `wage_basis` | `hourly`, `monthly` |
| `wage_amount` | 0 초과 |
| `wage_monthly_hours` | 1~400. 월급일 때만 |

- 켜려면 금액이 있어야 한다. 끄면 값은 남는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-038 의 Changelog 에 대응표가 있다
