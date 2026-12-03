---
id: DB-REQ-013
feature: F003
area: db
kind: SCHEMA
title: "플랜 > 밸류에이션 밴드 적립 스키마 정의"
priority: high
labels: [스키마 정의, db, prisma, schema, indicator, plan, track-record]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/to-do/FEATURE-003-valuation-band-accumulation.md
---

## Summary

"이번 주에 얼마 넣을지"를 계산하는 데 필요한 데이터를 정의한다.

지표, 밴드, 성적, 실패 사례는 예측 표(`forecast.accumulation_band`)에 있고, 사용자 데이터는 `plan_settings`와 `weekly_plan_executions` 두 표에 있다. 두 표의 구조는 Kotlin `portfolio` 서비스가 관리한다.

## Data Definition

### forecast.accumulation_band

- 쓰기는 salt-forecast만, 서버는 뷰만 읽는다. 원화 금액은 없다. 기본 키 `(asset, plan_week, prereg_key)` — 같은 주 재실행은 덮어쓴다.

| 열 | 내용 |
|---|---|
| `asset` · `plan_week` · `prereg_key` | `btc` \| `kospi` · 이번 주 결정일(월요일 00:00 UTC) · 사전등록 키 |
| `indicator` · `indicator_value` · `percentile` · `estimated` · `basis_observed` · `secondary_value` | `mvrv_z` \| `per_percentile`. 값이 `null`이면 이번 주 값 없음 |
| `band_key` · `band_multiplier` · `bands` | 밴드(`extreme_low`~`extreme_high`) · 밴드 배수 · 화면 밴드 표(jsonb) |
| `gate_passed` · `blocked_reason` · `multiplier` | 관문(`insufficient_sample` · `not_better_than_flat` · `stale_inputs`) · 화면 배수 0~3. 관문 실패면 1.0 |
| `closed_weeks` · `excess` · `ci_low` · `ci_high` · `years_total` · `years_positive` · `window_from` · `window_to` | 검산 성적 |
| `failure_cases` · `failure_count` | 실패 사례(`|r|` 큰 순 3건) · 수 |
| `kimchi_premium` · `kimchi_as_of` · `computed_at` | BTC 김프 · 계산 시각 |

| 뷰 | 내용 |
|---|---|
| `forecast.v_accumulation_band` | 자산마다 가장 최근 결정일 한 행 |
| `forecast.v_accumulation_band_week` | 자산 × 결정일 한 행. 지난 주 마감 · 이번 주 스냅샷 |

### plan_settings

사람마다 한 행. 자산 배분은 설정값이다.

| 열 | 타입 | 내용 |
|---|---|---|
| `user_id` | TEXT, 유일 | 사용자 |
| `monthly_base_krw` (FR-15) | DECIMAL(20,0) | 사용자가 입력한 월 적립액 원값. 양수 · 1,000원 단위 |
| `previous_monthly_base_krw` | DECIMAL(20,0)? | 이전 값 |
| `effective_week` · `started_week` | DATE | 반영 주 · 시작 주. KST 월요일 CHECK |

### weekly_plan_executions

주 × 자산 스냅샷. 유일 키 `(user_id, week_of, asset)` (FR-8), 인덱스 `(user_id, week_of DESC)`.

| 열 | 내용 |
|---|---|
| `week_of` (FR-9, `DB-REQ-002` FR-22) | KST 월요일 |
| `asset` | `btc` \| `kospi` |
| `weekly_base_krw` · `multiplier` · `planned_krw` | 기본액 · 배수(0~3) · 계획액 |
| `band_key` · `gate_passed` · `blocked_reason` · `prereg_key` · `indicator_value` · `fallback` (FR-10) | 그 주 배수의 근거 스냅샷 |
| `status` | `planned` \| `executed` \| `skipped`. `executed`면 금액 · 시각이 있고 아니면 없다(CHECK) |
| `executed_krw` · `recorded_at` (FR-11) | 수동 체크만. 원장 매칭 없음 |

- 이번 달 적립 합계(FR-16)는 `weekOf`의 달에 속한 `executed` 행 `executedKrw` 합이다. 새 컬럼 없이 `(user_id, week_of)` 인덱스로 덮는다.
- 데이터 등급 주석은 두 표 모두 `financial`이다.

### 관련

| 대상 | 내용 |
|---|---|
| 선행 | `DB-REQ-001`(`AssetType`) · `DB-REQ-002`(정책) |
| 짝 | `DB-REQ-014`(불변식) · `DB-REQ-015`(마이그레이션) · `DB-REQ-016`(성능) |
| 소비 | `SRV-REQ-020`~`SRV-REQ-023` · `DB-REQ-017` · `SRV-REQ-024` |
| 월 적립액 원값 | `plan_settings.monthly_base_krw`(`PlanSettings.monthlyBaseKrw`). 설정 화면 · 온보딩 3단계(B12)가 다시 보여 준다 |

### 대체한 설계

| 번호 | 대체 |
|---|---|
| FR-1 | `PlanSettings`는 사람마다 한 행. `bandPresetKey`와 자산별 `@@unique([userId, symbol])` 없음 |
| FR-2 · 13 · 14 | `BandPreset`(`rowsJson`) 없음. 예측 행 `bands` + 실행 행 `prereg_key` 스냅샷 |
| FR-3~7 | `IndicatorSnapshot` · `IndicatorTrackRecord`(`signalTypes` GIN) 없음. `forecast.accumulation_band`로 |
| FR-12 | 사람 표 둘만 `user_id`를 갖는다 |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀. 본문을 v2 마이그레이션 기준으로 정정
  - v1 설계: `PlanSettings`(`symbol` · `assetType` · `weeklyBaseKrw` · `enabled`) · `BandPreset`(`indicator @unique`, `version`) · `IndicatorSnapshot`(`@@unique([indicator, asOf])`, `asOf @db.Date`) · `IndicatorTrackRecord`(`hitsJson` · `missesJson` 시드) · `WeeklyPlanExecution`(`bandPresetVersion` · `indicatorAsOf` · `indicatorStaleDays`)
  - v1 이유: F004 3종 게이트가 `IndicatorTrackRecord`를 읽는다는 전제(`DB-REQ-019` FR-21), 밴드는 전역 읽기 전용(D9)
  - 당시 열린 질문: MVRV Z / Puell / CAPE 소스, 국내주식 지표, 김프 저장 위치
- **2026-11-26**: S4a — plan 표 등급 주석 · DDL 이 Flyway 로. 동작 변경 0. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 남은 FR 없음, done. 근거 `prisma/migrations/20261119300100_plan_weekly/migration.sql` · `src/plan/domain/policy/monthlySummary.ts:23`
- **2026-11-19**: F003 v2 순서 2(`feat/f003-v2-s2-plan-server`) — 사람 표 둘(`20261119300100_plan_weekly`), `bands` 열 + 주별 뷰(`20261119300000_forecast_accumulation_band_week`)
- **2026-11-19**: F003 v2 순서 1 — `forecast.accumulation_band` · `v_accumulation_band`(`20261119200000_forecast_accumulation_band`)
- **2026-10-29**: 전수 조사 — F004 는 판단 · 추천 스냅샷 원장에서 실패사례를 읽는다(`SRV-REQ-024` FR-105 · 134 · 176, `GetCoachDetail.ts`)
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. FR-1 · 2 · 11 개정(D9 · `ADR-002` · B20), FR-13~16 추가
