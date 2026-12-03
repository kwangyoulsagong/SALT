---
id: DB-REQ-013
feature: F003
area: db
kind: SCHEMA
title: "플랜 > 밸류에이션 밴드 > 예측 밴드 표 스키마 정의"
priority: high
labels: [스키마 정의, 플랜]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/to-do/FEATURE-003-monthly-accumulation-amount-feature.md
---

## Summary

이번 주 적립 배수의 근거를 담는 `forecast.accumulation_band` 표와 뷰를 정의한다.

자산(`btc`, `kospi`)마다 이번 주 결정일 한 행에 지표, 밴드, 성적, 실패 사례를 담는다. 쓰기는 salt-forecast만 하고 서버는 뷰를 읽는다.

---

## Data Definition

### forecast.accumulation_band

기본 키는 `(asset, plan_week, prereg_key)`다. 같은 주에 다시 계산하면 덮어쓴다. 원화 금액은 담지 않는다.

| 열 | 내용 |
|---|---|
| `asset` | `btc` 또는 `kospi` |
| `plan_week` | 이번 주 결정일(월요일 00:00 UTC) |
| `prereg_key` | 사전등록 키 |
| `indicator` | `mvrv_z` 또는 `per_percentile` |
| `indicator_value` | `null`이면 이번 주 값이 없다 |
| `percentile` | 0~1 |
| `estimated` | 코스피 월 사이 추정값인지 |
| `basis_observed` | 근거 관측일 |
| `secondary_value` | 코스피 배당수익률(표시용) |
| `band_key` | `extreme_low`, `low`, `neutral`, `high`, `extreme_high` |
| `band_multiplier` | 밴드가 말하는 배수 |
| `gate_passed`, `blocked_reason` | 관문 결과. `insufficient_sample`, `not_better_than_flat`, `stale_inputs` |
| `multiplier` | 화면 배수 0~3. 관문을 못 지나면 1.0 |
| `closed_weeks` | 검산 표본(52주 결과가 나온 결정 주 수) |
| `excess`, `ci_low`, `ci_high` | 정액 적립 대비 초과 수익률과 신뢰 구간. 0.115는 +11.5%p |
| `years_total`, `years_positive`, `window_from`, `window_to` | 검산 기간 |
| `failure_cases`, `failure_count` | 수익률 절댓값이 큰 순 3건과 전체 수 |
| `bands` | 화면 밴드 표(jsonb) |
| `kimchi_premium`, `kimchi_as_of` | BTC만 |
| `computed_at` | 계산 시각 |

### 뷰

| 뷰 | 내용 |
|---|---|
| `forecast.v_accumulation_band` | 자산마다 가장 최근 결정일 한 행 |
| `forecast.v_accumulation_band_week` | 자산과 결정일마다 한 행. 지난 주 마감과 이번 주 기록에 쓴다 |

- 같은 주에 키가 둘이면 나중에 계산한 행을 쓴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3~7, FR-13~14 이 파일(예측 표로 대체) · FR-1, FR-12, FR-15 `DB-REQ-052` · FR-8~11, FR-16 `DB-REQ-053` · 대체 FR-2
  - 관련: `ADR-002`, `DB-REQ-001`, `DB-REQ-002`, `DB-REQ-014`, `DB-REQ-015`, `DB-REQ-016`, `DB-REQ-017`, `DB-REQ-019`, `SRV-REQ-020`, `SRV-REQ-023`, `SRV-REQ-024`
- **2026-11-26**: S4a
- **2026-11-19**: FR 대조 정리 / F003 v2 순서 2 / F003 v2 순서 1
- **2026-10-29**: 전수 조사
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영
