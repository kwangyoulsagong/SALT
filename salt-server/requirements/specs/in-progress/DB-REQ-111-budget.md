---
id: DB-REQ-111
split_from: DB-REQ-038
feature: F013
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
title: "가계부 > 예산 · 월 마감 · 착지 예상 스키마 정의"
priority: high
labels: [스키마 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

예산, 월 마감, 이번 달 지출 예상 기록 표를 정의한다.

예산은 사용자당 하나이고, 마감할 때 그때 예산이 복사된다. 예상 기록은 고칠 수 없다.

---

## Data Definition

### budget · budget_envelope

| 표 | 내용 |
|---|---|
| `budget` | 사용자당 지금 예산 하나. `method`, `income`, `updated_at` |
| `budget_envelope` | `envelope_key`, `amount`(0 초과). 초과 상태는 계산한다 |

| `method` | 소득 | 봉투 키 |
|---|---|---|
| `50_30_20` | 필수 | |
| `envelope` | 없음 | 봉투마다 |
| `account_split` | 필수 | `spending`, `saving`, `emergency`. 급여 통장 몫은 계산한다 |

---

### month_close · month_close_envelope

| 항목 | 값 |
|---|---|
| 유일 | `(user_id, month)` |
| 답 | `answer_satisfied`, `answer_try_next`, `answer_known_next`. 각 300자 |
| 예산 사본 | `budget_method`, `budget_income`, 봉투 행 |
| 시각 | `closed_at`, `updated_at` |
| 점수 열 | 없다 |

---

### landing_issued

| 컬럼 | 설명 |
|---|---|
| `user_id`, `month`, `issued_on` | 하루 한 번(유일) |
| `p_low`, `p_high` | 구간. 둘 다 있거나 둘 다 없다 |
| `method` | `empirical_window`, `month_over` |
| `spent_so_far` | 그날 시작 시점의 지출 합 |
| `scheduled` | 예정 금액. 기본 0 |
| `reason`, `days_of_history` | 이유와 기록 일수 |

- UPDATE, DELETE 는 트리거가 막는다. 계정 삭제 때(`salt.erase`)만 DELETE 가 통과한다.
- 예측용 뷰 `v_landing_outcome_export`: 발행 id, `sha256(user_id)`, 달, 발행일, 방법, 이유, 남은 날, 판정 날, `below`/`inside`/`above`. 금액은 없고 말일 7일 뒤에만 판정이 나온다. `svc_forecast` 만 읽는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-038 의 Changelog 에 대응표가 있다
