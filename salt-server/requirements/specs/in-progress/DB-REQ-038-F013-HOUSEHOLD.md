---
id: DB-REQ-038
feature: F013
area: db
kind: SCHEMA
title: "가계부 > 가계부 household 스키마 정의"
priority: high
labels: [스키마 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-budget.md
---

## Summary

`household` 스키마의 거래 · 봉투 예산 · 반복 템플릿 · 월 마감 · 감정 · 달력 · 챌린지 · 고정비 · 내 분류 · 리볼빙 · 사람 장부 표를 정의한다. 결제 문자 원문을 저장하는 열은 만들지 않는다.

신규 도메인이라 처음부터 Flyway(서버 S1)다. 파일은 `services/household/infrastructure/src/main/resources/db/migration/household/` 아래 `V1`~`V11` 이고, 계정은 `svc_household` 다. 각 표 설명 끝의 FEATURE-013 번호는 기획 서류의 FR 이다.

## Data Definition

### expense — 지출 (FR-1, FEATURE-013 FR-1~5)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `user_id` | 사용자 | 소유자 |
| `amount` | `NUMERIC` | 금액 |
| `spent_on` | `date` | KST 달력 날짜(저축 `deposited_on` 과 같은 뜻) |
| `category` | 문자열 | 분류 키. CHECK 없음(내 분류를 받으려고) |
| `payment_method` | 문자열 | 카드 · 현금 · 이체 · 기타. 카드사 · 번호는 없다 |
| `merchant` | 문자열 | 가맹점 |
| `precision` | 문자열 | `exact` · `approx` |
| `input_kind` | 문자열 | quick · line · paste · template · approx |
| `installment_months` | 숫자 | 할부 개월 수 |
| `memo` | 문자열 | 메모 |

- 인덱스(FR-12): `expense(user_id, spent_on)` · `(user_id, category, spent_on)` · 가맹점 부분 인덱스 · `expense (user_id, spent_on) WHERE installment_months IS NOT NULL`.
- 고정비 후보 표본용 부분 인덱스: `expense (user_id, spent_on) WHERE merchant IS NOT NULL AND precision = 'exact' AND input_kind <> 'template'`. EXPLAIN 0.055ms(행 2만 넣고 롤백), 분류 기준은 기존 `(user_id, spent_on)` 0.037ms.
- 스키마 테스트가 `raw` · `sms` · `message_text` 같은 원문 열 이름 0을 확인한다(FR-13). 종단 테스트가 `information_schema` 로 열 이름을 검사한다.

### 분류 — 기본 분류와 custom_category (FR-2, FR-17)

| 대상 | 내용 |
|---|---|
| 기본 분류 (FR-2) | 코드 표다. 묶음은 needs · wants 이고 savings 는 저축 서비스 몫이다(FEATURE-013 FR-6) |
| `custom_category` (FR-17) | 사용자 분류. Flyway `V6__custom_categories_account_split.sql` |

`custom_category` 열은 다음과 같다.

| 컬럼 | 설명 |
|---|---|
| 사용자 · 키 | 키는 `u_` + 12자리이며 사용자마다 유일하다. UNIQUE `(user_id, category)`, 키 꼴 CHECK |
| 이름 | 1~12자. 이름 길이 CHECK |
| 묶음 | needs · wants. 묶음 CHECK |
| 보관 시각 | 지우기 = 보관이라 행이 남는다 |

- 같은 이름은 보관 안 한 것끼리만 유일하다. 부분 유일 인덱스 `(user_id, lower(name)) WHERE archived_at IS NULL`.
- 지출 원장 열 변경은 0이다. 분류 표는 유일 키 인덱스를 쓰고 월 합은 기존 `(user_id, spent_on)` 을 쓴다. EXPLAIN 0.014ms · 0.084ms.

### budget · budget_envelope — 예산 (FR-3, FEATURE-013 FR-6)

| 표 | 내용 |
|---|---|
| `budget` | 사용자당 "지금 예산" 하나. 달별 이력은 `month_close` 가 맡는다 |
| `budget_envelope` | 봉투 행. 초과 상태 열은 없다(계산값) |

- 방식 라벨은 `50_30_20` · `envelope` · `account_split` 이다. `budget.method` · `month_close.budget_method` CHECK 에 `account_split` 와 소득 있는 방식 둘이 들어 있다.
- `account_split` 의 봉투 행은 통장 키 spending · saving · emergency 이고 급여 통장 몫은 계산한다. 마감 사본도 같은 방식이다.

### recurring_template · recurring_occurrence — 매달 나가는 돈 (FR-4, FEATURE-013 FR-4)

Flyway `V2__recurring_close.sql`.

| 표 | 내용 |
|---|---|
| `recurring_template` | 이름 · 금액 · `confirm_required`. 주기 열 없이 매달 · `starts_month` · 끝내도 행은 남기는 `ended_at`. 다음 예정일은 날짜 규칙으로 계산한다 |
| `recurring_occurrence` | `(template_id, month)` 유일. 확인하면 `expense_id` 가 채워진다 |

- CHECK 둘: 확인 ⇔ 지출 있음, 예정 ⇔ 정한 시각 없음.
- `expense_id` FK 는 막는다. 지우기 유스케이스가 먼저 되돌린다.
- 인덱스: `recurring_occurrence (user_id, month)` · 예정 부분 인덱스 `(due_on) WHERE status='scheduled'`.

### 리볼빙 — revolving_plan (FR-5, FEATURE-013 FR-10)

Flyway `V8__revolving_people.sql`. 리볼빙은 `installment` 표의 "리볼빙 여부"가 아니라 `revolving_plan` 표다. 할부는 S1a 부터 지출 열 `installment_months` 가 맡는다.

| 컬럼 | 설명 |
|---|---|
| 이월 잔액 | 0 초과 CHECK |
| 결제비율 | CHECK 10~100 |
| 수수료율 | `numeric(4,2)`, 0 초과 20 이하 |
| 명세서 달 | 달 첫날 CHECK |
| `ended_on` | 끝낸 날 |

- 월 청구는 계산하고 저장하지 않는다. 인덱스 `(user_id, statement_month)`, 월 띠 `revolving_plan_user_idx` 0.022ms(명세서 2천 행).

### expense_tag — 감정 · 만족도 (FR-6, FEATURE-013 FR-13)

Flyway `V3__feelings_calendar.sql`. 표 주석 `sensitive`(민감 정보 분류 표시, `FEATURE-015` FR-5).

| 컬럼 | 설명 |
|---|---|
| 기본키 `expense_id` | 지출 FK, `ON DELETE CASCADE` |
| 감정 | CHECK 셋. `felt_now` |
| `felt_next` | 다음 날 만족도 1~5 |
| `tagged_on` | 적은 날 |
| `next_decided_at` | 답한 시각. 넘김은 시각만 채운다 |

- 묻기 부분 인덱스 `(user_id, tagged_on) WHERE next_decided_at IS NULL`.

### month_close — 월 마감 (FR-7, FEATURE-013 FR-9)

| 표 | 내용 |
|---|---|
| `month_close` | 답 3열(각 300자) · 닫은 시각. 평가 점수 열은 없다. `(user, month)` 유일 |
| `month_close_envelope` | 닫을 때의 예산 사본 |

### landing_issued — 착지 구간 발행 (FR-8, FEATURE-013 FR-7)

| 컬럼 | 설명 |
|---|---|
| 사용자 · 달 · 발행일 | `(user_id, month, issued_on)` 유일(하루 한 번) |
| `p_low` · `p_high` · 방법 | 구간과 방법 |
| `spent_so_far` | 그날 시작 시점 합 |
| `scheduled` | 기본 0. 예정 개념 전 발행은 0 |

- 불변이다. UPDATE · DELETE 는 트리거로 막는다. 다음 달 같은 날짜 적중 판정의 근거다.
- Flyway `V9` 가 트리거에 계정 삭제 예외 하나를 더했다. `salt.erase` 를 켠 DELETE 만 통과하고 UPDATE 는 그대로 막는다.
- Flyway `V11__forecast_export.sql` 이 export 뷰 `v_landing_outcome_export` 를 더했다. 열은 발행 id · `sha256(user_id)` · 달 · 발행일 · 방법 · 이유 · 남은 날 · 판정 날 · below/inside/above 이고 금액은 없다. 그 달 합은 `monthSummary` 와 같은 식이며 말일 + 7일 뒤만 낸다. `svc_forecast` 에 SELECT 를 준다.

### person_ledger — 사람 장부 (FR-9, FEATURE-013 FR-14)

표 이름은 `person_entry`. 표 주석 `sensitive`.

| 컬럼 | 설명 |
|---|---|
| 이름 | 사용자 입력, 1~20자 |
| 방향 · 어떤 일 | 주고받음과 행사. CHECK |
| 금액 | 0 초과 |
| 메모 | 100자 |
| 날짜 | `happened_on` |

- 인덱스 `(user_id, happened_on)` · `(user_id, person)`. 사람별 합 `person_entry_user_person_idx` 0.100ms · 해 줄 `person_entry_user_day_idx` 0.009ms · 한 사람 0.044ms(사람 장부 2만 행).

### occasion_envelope — 한 해 경조사 봉투 (FR-19)

| 컬럼 | 설명 |
|---|---|
| 기본키 `(user_id, for_year)` | 열 이름은 코드 생성기의 H2 예약어를 피해 `year` 대신 `for_year` |
| 금액 | 0 초과. 해 CHECK 2000~2100 |

- 남은 금액은 계산한다.

### challenge · challenge_saving · challenge_day — 챌린지 (FR-10, FR-11, FEATURE-013 FR-19 · 16 · 20)

Flyway `V4__challenges.sql`.

| 표 | 내용 |
|---|---|
| `challenge` | 이름 1~40 · 기간 CHECK · 상태 `active` · `ended`(실패 상태 없음) · 상태 ⇔ `ended_on` 짝 |
| `challenge_saving` | 아낀 돈 기록. 금액 0 초과 · 메모 100자 · 보탠 목표 `goal_id` ⇔ `contributed_at` 짝. 저축 스키마 FK 없음. 목표에 보탤 때 savings `deposit.source=saved_by_challenge` |
| `challenge_day` | 기본키 `(challenge_id, marked_on)`. 연속 일수 열 없음. 챌린지 날 표시 |

- 인덱스(FR-12): `challenge (user_id, created_at DESC)` · `challenge_day (user_id, marked_on)` · `challenge_saving (challenge_id)`. EXPLAIN 0.2ms 아래.
- 이야기 카드 읽기(FR-18, FEATURE-013 FR-21): 새 표 · 열 0. Flyway `V7` 인덱스 `challenge_saving_user_day_idx (user_id, saved_on)` 하나만 더했다. 카드는 저장하지 않으며 다른 재료는 기존 인덱스(`expense_user_day_idx` · `challenge_day_user_idx` · `calendar_sticker` 기본키)를 쓴다. EXPLAIN 아낀 돈 0.124ms.

### calendar_sticker — 무지출 스티커 (FR-11, FEATURE-013 FR-16 · 20)

| 컬럼 | 설명 |
|---|---|
| 기본키 `(user_id, sticker_on, kind)` | `day` 대신 `sticker_on`(생성기 낱말 충돌 회피). 종류는 `no_spend` |

- 연속 일수 열은 없다.

### household_setting — 근무 시간 환산 (FR-14, FEATURE-013 FR-15)

표 주석 `sensitive`(급여).

| 컬럼 | 설명 |
|---|---|
| 기본키 `user_id` | 사용자당 한 행 |
| 방식 · 금액 · 월 근로시간 | 시급 또는 월급. 월 시간은 월급에만 |

- CHECK 셋: 방식 ⇔ 금액, 켜려면 금액, 월 시간은 월급에만. 끄면 값은 남긴다.

### fixed_cost_hidden · fixed_cost_increase — 고정비 (FR-15, FR-16, FEATURE-013 FR-12 · 21)

Flyway `V5`. 후보 자체는 저장하지 않고 지출에서 계산한다.

| 표 | 내용 |
|---|---|
| `fixed_cost_hidden` | "고정비 아니에요" 가맹점 키. 기본키 `(user_id, merchant_key)`, 키 1~40자. 숨김은 후보와 증가 발행 둘 다에서 뺀다 |
| `fixed_cost_increase` | 증가 발행 기록. UNIQUE `(user_id, merchant_key, month)` 로 `ON CONFLICT` 한 번만. 앞 · 이번 금액 · 분류 · 오른 지출. CHECK `current > previous > 0`. 지출을 지워도 남는다 |

- 이벤트 본문에는 가맹점 키를 싣지 않는다.

### 마이그레이션 파일

| 파일 | 내용 |
|---|---|
| `V1__baseline.sql` | `expense` · `budget` · `landing_issued` 등. 생성기(H2 흉내)가 text 열의 키 · 유일 제약을 못 읽어 `ALTER TABLE` 로 빼고 `[jooq ignore]` 로 감쌌다(`kotlin-platform.md` §4 와 같은 처리) |
| `V2__recurring_close.sql` | 반복 · 월 마감 |
| `V3__feelings_calendar.sql` | 감정 · 달력 · 설정 |
| `V4__challenges.sql` | 챌린지 |
| `V5` | 고정비 · 부분 인덱스 |
| `V6__custom_categories_account_split.sql` | 내 분류 · 통장 쪼개기 |
| `V7` | 이야기 카드 인덱스 |
| `V8__revolving_people.sql` | 리볼빙 · 사람 장부 · 경조사 봉투 |
| `V9` | 발행 원장 계정 삭제 예외 |
| `V11__forecast_export.sql` | 예측 export 뷰 |

### 계약 영향

- 서버 `SRV-REQ-046` · 예측 `FC-REQ-024`

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 슬라이스별 진행 표를 표별 정의로 풀었다
  - 구현: S1a `requirements/specs/done/MONEY-S1-household-entry-slice.md`(Flyway `services/household/infrastructure/src/main/resources/db/migration/household/V1__baseline.sql`)(V1 · FR-1 · 3 · 8 · 12 · 13), S1b `requirements/specs/done/MONEY-S1b-household-month-slice.md`(V2), S1c `requirements/specs/done/MONEY-S1c-household-mirror-slice.md`(V3), S1d `requirements/specs/done/MONEY-S1d-household-challenge-slice.md`(V4), S1e `requirements/specs/done/MONEY-S1e-household-fixed-cost-slice.md`, S1f `requirements/specs/done/MONEY-S1f-household-categories-accounts-slice.md`(V6), S1g `requirements/specs/done/MONEY-S1g-household-story-slice.md`(V7), S1h `requirements/specs/done/MONEY-S1h-household-revolving-people-slice.md`(V8). 로컬 운영 DB 적용은 `household` 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 순서
  - 수용 기준(이전 본문): 결제 문자 원문 열 0 — 완료(스키마 테스트). `challenge` 상태 값에 실패 없음 — 완료(2026-11-04 S1d, CHECK `active` · `ended` · 종단 테스트가 제약 정의와 `failed` INSERT 거절을 본다). `landing_issued` UPDATE · DELETE 실패 — 완료
  - 확인: 스키마 변경이 하나도 없는 정정은 아래 항목에 있다. 모든 슬라이스의 새 쿼리는 EXPLAIN 으로 인덱스 · 1ms 미만을 확인했다
  - 정정: FR-1 날짜는 스펙의 `spent_at` 대신 `spent_on date`, `installment_id` 대신 `installment_months`. FR-2 기본 분류는 코드 표이고 사용자 분류는 FR-17(2026-11-05 S1f). FR-3 은 스펙의 "월" 열 대신 지금 예산 하나이며 `account_split` 는 2026-11-05 S1f 에서 닫음. FR-4 는 스펙의 "다음 예정일" 열 대신 날짜 규칙, `recurring_occurrence(due_on)` 인덱스 대신 사용자 · 달. FR-5 `installment` 표는 만들지 않고 `revolving_plan`(S1h). FR-11 챌린지 스티커는 `calendar_sticker` 종류가 아니라 `challenge_day`(2026-11-04 S1d 판단 3)
  - 스펙 원문의 이름(구현과 다른 것): FR-1 `category_id` · `amount NUMERIC` · 인덱스 `expense(user_id, spent_at)` · `expense(user_id, category_id, spent_at)`. FR-2 `bucket`(needs · wants · savings). FR-6 `expense_tag`. FR-9 `person_ledger`(구현 표 이름 `person_entry`). FR-11 `kind`. FR-14 `household_setting`. FR-19 `occasion_envelope`. FR-17 부분 인덱스 `lower(name)`. FR-18 `challenge_saving (user_id, saved_on)`. 챌린지 달력 인덱스 `(user_id, marked_on)`
  - 정정(진행 순서): FR-2 · 5 · 9 의 닫는 슬라이스는 S1d → S1e → S1f → S1g 로 미뤄졌고 결국 S1g 는 이야기 카드만 닫았다. 사람 장부(FR-9) · 리볼빙(FR-5)은 S1h 에서 닫았다
- **2026-11-18**: FR-8 짝 — Flyway `V11__forecast_export.sql`: export 뷰 `v_landing_outcome_export`(발행 id · `sha256(user_id)` · 달 · 발행일 · 방법 · 이유 · 남은 날 · 판정 날 · below/inside/above — 금액 0. 그 달 합은 `monthSummary` 와 같은 식, 말일 + 7일 뒤만) + `svc_forecast` SELECT. 로컬 운영 DB 적용(household 10 → 11). 루트 `requirements/specs/in-progress/MONEY-O4-personal-projection-scoring-slice.md`
- **2026-11-12**: 서버 S3c 내 데이터(짝 — 루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): Flyway V9 — 발행 원장 `landing_issued` 트리거에 계정 삭제 예외 하나(`salt.erase` 켠 DELETE 만, UPDATE 는 그대로 막음). 이 REQ 몫 기능 변경 0
- **2026-11-05**: 금융 팁 S2d(루트 `requirements/specs/done/MONEY-S2d-tips-my-numbers-slice.md`) — 이 REQ 에 걸린 몫: `household.FixedCostIncreased` 계약 설명 "구독 예정" → **구독**(content, category = housing 만 · 금액 읽지 않음) · `contracts/events/README.md` 구독자 칸. 필드 · 스키마 무변경 (`1a85dd2b`)
- **2026-11-05**: 금융 팁 S2b(루트 `requirements/specs/done/MONEY-S2b-tips-quiz-diff-slice.md`) — 이 REQ 에 걸린 몫: `household.FixedCostIncreased` 계약 설명의 구독 예정 칸 ~~금융 팁 S2b~~ → 금융 팁 S2d. 필드 · 스키마 무변경 (`a1938bb2`)
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`) — 이 REQ 에 걸린 몫: `household.FixedCostIncreased` 계약 설명의 "구독 예정" 정정(금융 팁 S2b — S2a 는 저축 두 이벤트만). 필드 · 스키마 무변경
- **2026-11-05**: 가계부 S1h — FR-5 정정 · done(`revolving_plan`) · FR-9 done · FR-19 신설 · done(V8 `f998f36d`). 로컬 운영 DB 적용(household 7 → 8 — 한 번에, 주석 경로는 루트 슬라이스 이름 그대로). EXPLAIN 넷 0.1ms 아래
- **2026-11-05**: 가계부 S1g — FR-18 신설 · done(V7 `2c31ce55`). 로컬 운영 DB 적용(household 6 → 7 — 주석 경로를 고치느라 push 전 한 번 되돌려 다시 적용). EXPLAIN(행 2만 넣고 롤백 — 아낀 돈 0.124ms)
- **2026-11-05**: 가계부 S1f — FR-17 신설 · FR-2 정정 · FR-3 `account_split`(V6 `96c7c5b4`). 로컬 운영 DB 적용(household 5 → 6 — 슬라이스 경로 주석을 고치느라 push 전 한 번 되돌려 다시 적용)
- **2026-11-04**: 가계부 S1e — FR-15 · 16 신설 · FR-12 부분 인덱스(V5 `98895870`). 로컬 운영 DB 적용(household 4 → 5)
- **2026-11-04**: 가계부 S1d — V4(`8d0e2723`) · FR-10 · FR-11(챌린지 — `challenge_day`) done · 수용 기준 2 충족. EXPLAIN(행 2만 넣고 롤백 — 다섯 쿼리 인덱스 · 0.2ms 아래)
- **2026-11-04**: 가계부 S1c — V3(`dd330297`) · FR-6 · 11(무지출) · FR-14 신설(설정) done. EXPLAIN(행 2만 넣고 롤백 — 네 쿼리 인덱스 · 0.08ms 아래)
- **2026-11-04**: 가계부 S1b — V2(`a32d349e`) · FR-4 · 7 · 12 done · `landing_issued.scheduled`. EXPLAIN 확인(행 넣고 롤백)
- **2026-11-04**: EXPLAIN 확인(행 2만 넣고 롤백 — 다섯 쿼리 인덱스 · 1ms 미만)
- **2026-11-04**: 리뷰 반영 `85512af5` — 스키마 변경 0(착지 계산 · 원 단위 검사는 서비스). `landing_issued.spent_so_far` 의 뜻이 "그날 시작 시점 합"으로
- **2026-11-04**: 가계부 S1a — in-progress. V1(`63146ddf`) · FR-1 · 3 · 8 · 12 · 13. 수용 기준 1 · 3 충족(2 `challenge` 는 S1b)
- **2026-10-30**: 신규(to-do)
