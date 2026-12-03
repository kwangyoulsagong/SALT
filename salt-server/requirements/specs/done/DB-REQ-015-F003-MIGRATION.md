---
id: DB-REQ-015
feature: F003
area: db
kind: MIGRATION
title: 적립 > 밸류에이션 밴드 > 예측 표 스키마 정의
priority: high
labels: [스키마 정의, 적립]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

밸류에이션 밴드 적립이 읽는 예측 쪽 표와 뷰의 마이그레이션을 정의한다.

비트코인과 코스피의 주마다 한 행에 지표 값, 밴드, 배수, 관문 결과, 과거 검산, 실패 사례가 담기고 서버는 뷰만 읽는다. 원화 금액은 담지 않는다. 모두 추가만 하는 마이그레이션이다.

---

## Data Definition

### 마이그레이션

| 이름 | 내용 | 되돌리기 |
|---|---|---|
| `20261119200000_forecast_accumulation_band` | `forecast.accumulation_band` 표와 `v_accumulation_band` 뷰 | 뷰와 표 drop |
| `20261119300000_forecast_accumulation_band_week` | `bands` 열과 `v_accumulation_band_week` 뷰 | 뷰 drop, 원래 뷰 정의 복원, 열 drop |

---

### `forecast.accumulation_band`

| 컬럼 | 설명 |
|---|---|
| `asset` · `plan_week` · `prereg_key` | 기본 키. `btc` 또는 `kospi`, 결정일(월요일 00:00 UTC), 사전등록 키 |
| `indicator` | `mvrv_z` 또는 `per_percentile` |
| `indicator_value` · `percentile` | 지표 값(없으면 `null`)과 백분위(0~1) |
| `estimated` · `basis_observed` · `secondary_value` | 추정 여부, 근거 관측 시각, 코스피 배당수익률 |
| `band_key` | `extreme_low`, `low`, `neutral`, `high`, `extreme_high` |
| `band_multiplier` | 밴드가 말한 배수(관문과 무관) |
| `gate_passed` · `blocked_reason` | 관문 결과. 사유는 `insufficient_sample`, `not_better_than_flat`, `stale_inputs` |
| `multiplier` | 화면에 쓰는 배수. 0~3 |
| `closed_weeks` · `excess` · `ci_low` · `ci_high` | 검산 표본 수, 정액 대비 52주 초과 수익률, 신뢰 구간 |
| `years_total` · `years_positive` · `window_from` · `window_to` | 검산한 해와 기간 |
| `failure_cases` · `failure_count` | 크게 어긋난 사례 3건과 전체 수 |
| `kimchi_premium` · `kimchi_as_of` | 비트코인 전용 |
| `bands` | 화면 밴드 표(jsonb, 기본 `[]`) |
| `computed_at` | 계산 시각 |

| 제약 | 내용 |
|---|---|
| 관문과 사유 | 통과하면 사유가 없고, 실패하면 사유가 있다 |
| 실패한 관문 | `multiplier = 1.0`(정액) |
| 같은 주 재실행 | 덮어쓴다 |

---

### 뷰

| 뷰 | 행 |
|---|---|
| `v_accumulation_band` | 자산마다 가장 최근 결정일 한 행 |
| `v_accumulation_band_week` | 자산과 결정일마다 한 행. 지난 주를 그 주 밴드로 마감할 때 쓴다 |

- 같은 주에 사전등록 키가 둘이면 나중에 계산한 행을 쓴다.
- 쓰기는 `salt-forecast` 만 한다. 읽기 권한은 `svc_portfolio` 에 준다(`20261126100000`). 뷰를 drop 하고 다시 만들면 권한이 사라진다.

---

### 성적과 실패 사례

| 항목 | 내용 |
|---|---|
| 출처 | 예측이 사전등록 규칙으로 뽑은 산출만. 손으로 만든 사례는 없다 |
| 시드 | 지표 적중 기록 시드를 쓰지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3·4 이 파일과 DB-REQ-015-02 · FR-17 이 파일 · FR-20·23 DB-REQ-015-02. 스키마 `DB-REQ-013`, 예측 `FC-REQ-029`
- **2026-11-26**: 사람 표 둘을 portfolio 스키마로 옮김(S4a)
- **2026-11-19**: 옛 v1 마이그레이션 M1~M5 와 시드(FR-1·2·5·10~16·21·22·24·25·30~32)를 v2 마이그레이션과 예측 산출로 대체(`WEB-perf-req-close-slice.md`)
- **2026-09-21**: 밴드 프리셋 표 추가(이후 대체)
- **2026-09-09**: 처음 작성
