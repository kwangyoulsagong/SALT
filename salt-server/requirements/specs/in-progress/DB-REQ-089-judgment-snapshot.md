---
id: DB-REQ-089
split_from: DB-REQ-017
feature: F004
area: db
kind: SCHEMA
title: "코치 > 종목 판단 스냅샷과 게이지 적중률 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-004-market-preview-coach-feature.md
---

## Summary

종목 판단을 남기는 `symbol_judgment_snapshots` 와 게이지 적중률 표 `gauge_track_records` 를 정의한다.

판단은 종목, 모드, 시각마다 한 행이고 나중에 결과를 채운다.

---

## Data Definition

### symbol_judgment_snapshots

| 컬럼 | 설명 |
|---|---|
| `symbol`, `mode` | `scalp`, `long_term` |
| `action` | `review_short_opportunity`, `review_accumulation`, `wait`, `avoid` |
| `signal_type` | `<mode>.<action>`. 성적표 묶음 키 |
| `score` | int |
| `reasons` | json. 표시용 |
| `entry_price`, `judged_at` | 판단 시점 |
| `sample_origin` | NOT NULL, 기본값 없음. CHECK 로 출처 값을 제한 |
| `rule_version` | NOT NULL. 성적표는 지금 판만 센다 |
| `exit_price`, `return_rate`, `outcome`, `evaluated_at` | 사후 채점. `hit`, `miss` |

| 제약과 인덱스 | |
|---|---|
| 유일 | `(symbol, mode, judged_at)` |
| 성적 | `(rule_version, signal_type, outcome, judged_at DESC)` |
| 채점 | `(evaluated_at, judged_at)` |
| 기저율 풀 | `symbol_judgment_snapshots_pool_idx (sample_origin, signal_type)` |
| 빗나간 사례 | `symbol_judgment_snapshots_recent_cases_idx (signal_type, outcome, judged_at DESC, symbol)` |

- 실측 성적은 `live` 행만 센다.

### gauge_track_records

| 컬럼 | 설명 |
|---|---|
| `symbol`, `gauge` | `sentiment`, `smart_money` |
| `bucket` | `0_20`, `20_40`, `40_60`, `60_80`, `80_100` |
| `horizon_days` | 기본 30 |
| `sample_count` | 표본 |
| `p25_return`, `median_return`, `p75_return` | decimal(9,4) |
| `positive_rate` | decimal(5,4) |
| `window_from`, `window_to`, `computed_at` | |

| 제약 | |
|---|---|
| 유일 | `(symbol, gauge, bucket, horizon_days)` |

- 과거 분포만 담는다. 예상 수익이나 목표가 열은 두지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-50~59, FR-60, FR-64 이 파일
