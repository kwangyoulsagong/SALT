---
id: DB-REQ-038
feature: F013
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-013-household-budget.md
title: "가계부 > 지출 · 분류 스키마 정의"
priority: high
labels: [스키마 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

지출 한 건과 사용자 분류를 저장하는 `expense`, `custom_category` 표를 정의한다.

지출은 금액, 날짜, 분류, 결제 수단을 담는다. 결제 문자 원문을 담는 열은 없다.

---

## Data Definition

### 공통

| 항목 | 값 |
|---|---|
| 스키마 | `household` |
| 계정 | `svc_household` |
| 마이그레이션 | Flyway `V1`~`V11` |

---

### expense

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | text | 소유자 |
| `amount` | numeric | 0 초과 |
| `spent_on` | date | 한국 달력 날짜 |
| `category` | text | 분류 키. CHECK 없음 |
| `payment_method` | text | `card`, `cash`, `transfer`, `other`. 카드사와 번호는 없다 |
| `merchant` | text, null | 가맹점 |
| `precision` | text | `exact`, `approx` |
| `input_kind` | text | `quick`, `line`, `paste`, `template`, `approx` |
| `installment_months` | smallint, null | 2~36 |
| `memo` | text, null | |
| `created_at` | timestamptz | |

- `precision` 이 `approx` 이면 `input_kind` 도 `approx` 다.
- 원문 열(`raw`, `sms`, `message_text`)이 없는지 테스트가 확인한다.

---

### 인덱스

| 인덱스 | 쓰임 |
|---|---|
| `(user_id, spent_on)` | 달 목록 |
| `(user_id, category, spent_on)` | 분류별 |
| `(user_id, created_at DESC)` 가맹점 있는 행 | 최근 가맹점 |
| `(user_id, spent_on)` 할부 행 | 할부 |

---

### 분류

- 기본 분류는 코드에 있고 묶음은 `needs`, `wants` 다. 저축은 저축 서비스 몫이다.

| `custom_category` 컬럼 | 설명 |
|---|---|
| `category` | `u_` + 16진수 12자리. 사용자마다 유일 |
| `name` | 1~12자 |
| `bucket` | `needs`, `wants` |
| `archived_at` | 지우면 보관 처리되고 행은 남는다 |

- 보관하지 않은 분류끼리만 이름이 유일하다(대소문자 구분 없음).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 2 · 13 · 17 이 파일 · FR-3 · 7 · 8 DB-REQ-038-02 · FR-4 · 5 DB-REQ-038-03 · FR-6 · 11(스티커) · 14 DB-REQ-038-04 · FR-10 · 11(날 표시) · 18 DB-REQ-038-05 · FR-15 · 16 DB-REQ-038-06 · FR-9 · 19 DB-REQ-038-07 · FR-12(인덱스)는 각 파일
- **2026-11-18**: 착지 예상 export 뷰 추가(`MONEY-O4-personal-projection-scoring-slice`)
- **2026-11-12**: 발행 원장의 계정 삭제 예외(`MONEY-S3c-identity-my-data-slice`)
- **2026-11-05**: 분류, 통장 쪼개기, 이야기 카드, 리볼빙, 사람 장부(`MONEY-S1f-household-categories-accounts-slice`, `MONEY-S1g-household-story-slice`, `MONEY-S1h-household-revolving-people-slice`), 팁 짝 계약 설명 정정
- **2026-11-04**: S1a~S1e 구현과 EXPLAIN 확인(`MONEY-S1-household-entry-slice`, `MONEY-S1b-household-month-slice`, `MONEY-S1c-household-mirror-slice`, `MONEY-S1d-household-challenge-slice`, `MONEY-S1e-household-fixed-cost-slice`)
- **2026-10-30**: 처음 씀(`FEATURE-013`, `SRV-REQ-046`, `FC-REQ-024`)
- 참조: `FEATURE-015`, `MONEY-S2d-tips-my-numbers-slice`, `MONEY-S2b-tips-quiz-diff-slice`
