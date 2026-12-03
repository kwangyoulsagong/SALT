---
id: DB-REQ-037
feature: F012
area: db
kind: SCHEMA
title: "저축 > 저축 목표 savings 스키마 정의"
priority: high
labels: [스키마 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goals.md
---

## Summary

`savings` 스키마의 목표 · 적립 · 구간 발행 · 실물 단위 표를 정의한다. 장면 · 도장 · 엽서 · 공동 목표는 표를 만들지 않거나 뒤로 미룬 것까지 함께 적는다.

목표는 `Goal`(이름 · 금액 · 날짜 · `GoalCategory` travel/first_car/startup/wedding/creative/other)과 `SavingTransaction` 뿐이었다. 이를 `savings` 스키마로 옮기고(`DB-REQ-036`), 계산 · 채점 · 재미에 필요한 표를 더했다. DDL 주인은 Flyway(서버 S1)이며 파일은 `services/savings/infrastructure/src/main/resources/db/migration/savings/V1__baseline.sql` 이다. Prisma `Goal` · `SavingTransaction` 은 옛 Express 삭제 때 같이 지운다(1주 관찰 뒤).

## Data Definition

### goal — 목표 (FR-1, FEATURE-012 FR-1 · 2)

기존 `Goal` 을 옮기고 열을 더했다.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `template` | 문자열 | wedding · housing · first_car · travel · emergency · childbirth · other |
| `legacy_category` | 문자열 | 옛 `GoalCategory` 원래 값. startup · creative 는 `template` 이 other 로 가고 원래 값이 여기 남는다 |
| `monthly_plan` | `NUMERIC` | 월 적립 계획 |
| `include_interest` | bool | 이자 포함 여부 |
| `annual_rate` | 숫자 | 사용자 연 이율(스펙 표에 없던 열) |
| `scene_kind` | 문자열 | 장면 종류. 지금은 비어 있다 |
| `archived_at` | 시각 | 보관 시각 |
| `theme_color` | 문자열 | 옛 값 보존 |

### deposit — 적립 (FR-2, FEATURE-012 FR-3 · F013 FR-19)

기존 `SavingTransaction` 을 옮긴 표다.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `goal_id` | 참조 | 목표 |
| `amount` | `NUMERIC` | 금액 |
| `deposited_on` | `date` | 적립일 |
| `split_group_id` | 식별자 | 여러 목표 나눠 넣기 한 묶음 |
| `source` | 문자열 | `manual` · `saved_by_challenge` · `imported_balance`(옛 `current_amount` 중 거래 없는 몫 한 줄) |
| `source_ref` | `uuid` | 가계부 아낀 돈 id. FK 없음(서비스 간 조인 0) |

- 실제 적립과 챌린지 "아낀 돈"은 `source` 로 구분한다.
- `source_ref` 는 Flyway `V3__deposit_source_ref.sql` 로 더했다. 출처가 있으면 `saved_by_challenge` 여야 하는 CHECK 와 유일 인덱스 `deposit_source_ref_key` 가 있다(NULL 은 서로 안 부딪힌다).

### projection_issued — 구간 발행 (FR-3, FEATURE-012 FR-4 · 5)

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `goal_id` | 참조 | 목표 |
| `issued_at` | 시각 | 발행 시각 |
| `p_low_date` · `p_high_date` | 날짜 | 구간 양 끝 |
| `plan_date` | 날짜 | 계획 날짜 |
| `method` | 문자열 | `empirical_quantile` · `plan_only` |
| `reason` | text | 기록 부족 등. text 라 값 추가에 DDL 이 필요 없다 |

- 불변이다(INSERT 만). 채점 근거다. UPDATE · DELETE 는 트리거로 막고, 정리는 관리자가 트리거를 끄고만 한다.
- 실패한 구간은 쓰지 않는다. 화면은 이 표를 읽지 않는다(채점 보관용).
- Flyway `V4` 가 트리거에 계정 삭제 예외 하나를 더했다. `salt.erase` 를 켠 DELETE 만 통과하고 UPDATE 는 그대로 막는다.
- Flyway `V6__forecast_export.sql` 이 예측 export 뷰 `v_projection_outcome_export` 를 더했다. 열은 발행 id · `sha256(user_id)` · 목표 해시 · 날짜 · 방법 · 이유 · 도달 달 · 보관 달이고, 금액 · 원 id · 목표 이름은 없다. `svc_forecast` 에 SELECT 를 준다.

### item_unit — 실물 환산 단위 (FR-5, FEATURE-012 FR-16)

Flyway `V2__item_unit.sql`.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `user_id` + `goal_id` | 참조 | 사용자 단위. 본인만 본다 |
| `template` + `source` + `as_of` | 문자열 · 날짜 | 템플릿 단위(출처 · 기준일) |
| 이름 · 단가 | 문자열 · `numeric` | 단가는 정밀도 그대로(jOOQ DECIMAL) |
| `created_at` | 시각 | 생성 시각 |

- 사용자 단위와 템플릿 단위 둘 중 하나만 채우도록 CHECK 로 건다.
- 인덱스는 `(user_id, goal_id, created_at)` 이다. 조회 셋이 모두 `user_id` 를 건다.
- 템플릿 단위 행은 0이다(출처 대조 전).

### 만들지 않은 표

| 표 | 처리 |
|---|---|
| `stamp` (FR-6, FEATURE-012 FR-17) | 만들지 않는다. 도장 = 1 + 직접 넣은 적립 건수이고 `deposit` 에서 센다. 표가 있으면 적립과 도장이 갈라질 자리가 생긴다 |
| `postcard` (FR-7, FEATURE-012 FR-18) | 사진 열이 생길 때까지 만들지 않는다. 걸린 일수 · 적립 횟수는 `goal` · `deposit` 에서 계산한다 |
| `projection_score_cache` (FR-4) | 만들지 않는다. 서버가 예측 집계 뷰를 요청 때 읽는다(집계 뷰가 이미 사본이다) |
| `shared_goal_member` · `reaction` (FR-8, FEATURE-012 FR-13 · 19) | 뒤로 미룬다(공동 목표) |
| `policy_param_copy` (FR-9, FEATURE-012 FR-12) | content 의 `PolicyParamChanged` 사본(키 · 값 · 유효 구간). 뒤로 미룬다(제도 사본, S2) |

### 인덱스 (FR-10)

| 표 | 인덱스 |
|---|---|
| `goal` | `(user_id, archived_at)` — 사용자별 목표 목록 |
| `deposit` | `(goal_id, deposited_on)` |
| `projection_issued` | `(goal_id, issued_at desc)` |

### 마이그레이션 (FR-11)

| 항목 | 내용 |
|---|---|
| 가져오기 | 관리자 SQL `salt-platform/db/savings-import.sql` — INSERT 만, 재실행해도 같음, 행 수 · 적립 합 대조(어긋나면 예외로 롤백) |
| 되돌리기 | `savings-import-rollback.sql` — 새 서비스 기록이 생기면 멈춘다 |
| 옛 표 | `public.goals` · `saving_transactions` 는 `20261103120000_drop_legacy_goals` 로 drop 했다. 덤프 `~/salt-backups/2026-11-03-public-goals-before-drop.dump` 로 복원 시험을 통과했다 |
| 되돌리기 원칙 | 열 삭제 · 역이동. 금액 열은 손대지 않는다 |
| 행 수 | `goal` · `deposit` 이동 전후 행 수는 같다 |

### 계약 영향

- 서버 `SRV-REQ-045` · 예측 `FC-REQ-024`

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 진행 표(S1a · S1b)를 표별 정의로 풀었다
  - 구현: S1a 슬라이스 `requirements/specs/done/MONEY-S1a-savings-calculator-slice.md`, S1b 슬라이스 `requirements/specs/done/MONEY-S1b-savings-fun-slice.md`. FR-1 · 2 · 3 · 10 · 11 은 S1a, FR-5 · 6 · 7 은 S1b 에서 끝냈다. FR-4 · 8 · 9 는 범위 밖이다(채점 사본은 `FC-REQ-024`, 공동 · 제도 사본은 S2)
  - 확인(수용 기준 3/3): 기존 목표 · 적립 행 수가 이동 전후 같다 — 가져오기 끝의 대조 블록, 로컬 운영 DB 1 → 1. `projection_issued` UPDATE · DELETE 가 트리거로 실패 — `SavingsEndToEndTest`. `legacy_category` 로 원래 값 복원 — 일회용 DB 왕복(startup → other + legacy startup)
  - 정정(2026-11-03 S1b): FR-6 `stamp` 는 "`goal_id` · `deposit_id`(null = 목표 생성 첫 도장) · `created_at`" 표를 만들려 했으나 만들지 않는다. FR-7 `postcard` 는 "`goal_id` · 사진 키 · 걸린 일수 · 적립 횟수" 표를 사진 열이 생길 때까지 만들지 않는다
- **2026-11-18**: FR-3 짝 — Flyway `V6__forecast_export.sql`: 예측 export 뷰 `v_projection_outcome_export`(발행 id · `sha256(user_id)` · 목표 해시 · 날짜 · 방법 · 이유 · 도달 달 · 보관 달 — 금액 · 원 id · 목표 이름 0) + `svc_forecast` SELECT. **FR-4 정정**: `projection_score_cache` 는 만들지 않는다 — 서버가 예측 집계 뷰를 요청 때 읽는다(집계 뷰가 이미 사본). 로컬 운영 DB 적용(savings 5 → 6). 루트 `requirements/specs/in-progress/MONEY-O4-personal-projection-scoring-slice.md`
- **2026-11-12**: 서버 S3c 내 데이터(짝 — 루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): Flyway V4 — 발행 원장 `projection_issued` 트리거에 계정 삭제 예외 하나(`salt.erase` 켠 DELETE 만, UPDATE 는 그대로 막음). 이 REQ 몫 기능 변경 0
- **2026-11-04**: 가계부 S1d(`MONEY-S1d-household-challenge`) — FR-2 — Flyway `V3__deposit_source_ref.sql`: `deposit.source_ref uuid`(가계부 아낀 돈 id — FK 없음, 서비스 간 조인 0) · CHECK 출처가 있으면 `saved_by_challenge` · 유일 인덱스 `deposit_source_ref_key`(NULL 은 서로 안 부딪힘). 로컬 운영 DB 적용(`savings` 2 → 3)(`8d0e2723`)
- **2026-11-03**: MONEY-S1b — `97c839f3` 종단 테스트(머리) 필터 순서. 저장 무변경
- **2026-11-03**: MONEY-S1b — `38823672` 종단 테스트(머리) 카운터 방식. 저장 무변경
- **2026-11-03**: MONEY-S1b — `b10c9a74` 종단 테스트(머리) 카운터 · 단언. 저장 무변경
- **2026-11-03**: MONEY-S1b — `5640ae7f` 종단 테스트(머리) 쿼리 카운터 정리. 저장 모양 무변경
- **2026-11-03**: MONEY-S1b — `531fdf35` 계약 파일(머리에 이 REQ) · `fba0e7c9` 종단 테스트(머리) — 발행 기록 표 `projection_issued.reason` 은 text 라 값 추가에 DDL 무변경
- **2026-11-03**: MONEY-S1b — `af797be0` 도 이 REQ 머리의 종단 테스트를 바꿨다(대출 칸 단언). 저장 모양 무변경
- **2026-11-03**: MONEY-S1b — `4fda31db` 이 이 REQ 에 걸렸다(종단 테스트 파일 머리): 비상시 `lastPayment` 단언 · 이자 기대값. 저장 모양 무변경
- **2026-11-03**: MONEY-S1b — `item_unit` 실행 계획 확인(1만 8천 행 · 세 조회 모두 인덱스 · 롤백). 저장 모양 무변경
- **2026-11-03**: MONEY-S1b — `9a435627` FR-5 V2 `item_unit`(로컬 운영 DB 적용) · FR-6 · 7 정정(표 없음 — 적립 · 목표에서 계산). `34815177` 단위 조회 셋에 `user_id` 조건(인덱스 앞 열)
- **2026-11-03**: 로컬 DB 에 `20261103120000_drop_legacy_goals` 적용(사용자 허용) — `public.goals` · `saving_transactions` 없음, `savings.goal` 그대로
- **2026-11-03**: `d69c310e` — FR-11: public `goals` · `saving_transactions` drop 마이그레이션(DDL 주인이 Flyway 하나로). 덤프 `~/salt-backups/2026-11-03-public-goals-before-drop.dump` 복원 시험 통과. 로컬 적용은 사용자 실행
- **2026-11-03**: MONEY-S1a — `b1c8ad67` — 종단 테스트가 이 REQ 를 머리에 적는다: `progressRatio` 단언 추가(저장 모양 무변경)
- **2026-11-03**: `c82be47c` — `projection_issued` 를 화면이 읽지 않는다(채점 보관용만). 표 · 열 변경 0
- **2026-11-03**: `2c998117` 이 이 REQ 에 걸렸다(구간 파일 머리) — 저장 모양 변경 0: 실패한 구간은 `projection_issued` 에 쓰지 않는다
- **2026-11-03**: **in-progress** — S1a `e83f7f80`: Flyway V1 savings(FR-1 · 2 · 3 · 10) · 가져오기/되돌리기 SQL(FR-11) · 로컬 운영 DB 적용. 수용 기준 3/3. 열 2개 추가(`annual_rate` · `imported_balance` source)
- **2026-10-30**: 신규(to-do)
