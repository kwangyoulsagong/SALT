---
id: DB-REQ-056
split_from: DB-REQ-015
feature: F003
area: db
kind: MIGRATION
title: 적립 > 밸류에이션 밴드 > 주간 계획 표 스키마 정의
priority: high
labels: [스키마 정의, 적립]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

사용자의 월 적립액과 주간 계획을 담는 표의 마이그레이션을 정의한다.

표는 처음 서버 마이그레이션(`20261119300100_plan_weekly`)으로 만들었고, 지금 주인은 portfolio 서비스 스키마다. 사용자 행은 시드가 아니라 첫 저장이 만든다.

---

## Data Definition

### 이동

| 단계 | 내용 |
|---|---|
| 1 | `salt-platform/db/portfolio-plan-import.sql` 로 `public` 에서 `portfolio` 로 복사하고 행 수를 대조한다 |
| 2 | `20261126100100_plan_tables_moved_to_portfolio` 로 옛 표를 drop 한다 |
| 되돌리기 | 원래 CREATE 문을 다시 돌리고 `portfolio-plan-import-rollback.sql` 을 실행한다 |

---

### `portfolio.plan_settings`

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` · `user_id` | text | `user_id` 는 유일 |
| `monthly_base_krw` | numeric(20,0) | 마지막에 넣은 월 적립액. 1,000원 단위 양수 |
| `previous_monthly_base_krw` | numeric(20,0) | 적용 주 전에 쓰는 값. 첫 저장이면 `null` |
| `effective_week` · `started_week` | date | 새 금액이 쓰이기 시작하는 주와 첫 저장 주. KST 월요일 |
| `created_at` · `updated_at` | timestamptz | 시각 |

### `portfolio.weekly_plan_executions`

| 컬럼 | 설명 |
|---|---|
| `user_id` · `week_of` · `asset` | 유일. `week_of` 는 월요일, `asset` 은 `btc` 또는 `kospi` |
| `weekly_base_krw` · `planned_krw` | 주간 기본액과 계획액. 0 이상 |
| `multiplier` | numeric(6,3). `0 <= multiplier <= 3` |
| `band_key` · `gate_passed` · `blocked_reason` · `prereg_key` · `indicator_value` | 그 주 예측 밴드. 예측 행이 없으면 `null` |
| `fallback` | 예측 행이 없어 1.0배로 둔 주 |
| `status` | `planned`(기본), `executed`, `skipped` |
| `executed_krw` · `recorded_at` | `executed` 일 때만 둘 다 있다 |

- 원장과 자동으로 맞추지 않고 직접 체크만 기록한다(ADR-002).
- 두 표의 데이터 등급 주석은 `financial` 이다.

---

### 사용자 행

| 항목 | 내용 |
|---|---|
| 만드는 때 | 온보딩에서 월 적립액 하나를 묻고 `PATCH /api/plan/settings` 를 처음 부를 때(SRV-REQ-021) |
| 중복 저장 | `INSERT … ON CONFLICT (user_id) DO UPDATE` 한 문장이라 동시에 첫 저장해도 한 행이다 |
| 시드 | 없다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3·4 이 파일과 DB-REQ-056 · FR-17 이 파일 · FR-20·23 DB-REQ-056. 스키마 `DB-REQ-013`, 예측 `FC-REQ-029`
- **2026-11-26**: 사람 표 둘을 portfolio 스키마로 옮김(S4a)
- **2026-11-19**: 옛 v1 마이그레이션 M1~M5 와 시드(FR-1·2·5·10~16·21·22·24·25·30~32)를 v2 마이그레이션과 예측 산출로 대체(`WEB-perf-req-close-slice.md`)
- **2026-09-21**: 밴드 프리셋 표 추가(이후 대체)
- **2026-09-09**: 처음 작성
