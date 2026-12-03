---
id: DB-REQ-129
split_from: DB-REQ-043
feature: F017
area: db
kind: MIGRATION
title: "예측 > 단타 확률 스키마 정의"
priority: high
labels: [스키마 정의, 예측]
created: 2026-11-10
revised: 2026-12-03
status: in-progress (2026-11-10 FR-6 출처 라벨 · 2026-11-11 FR-3 기저율 · FR-7 점검 원장 · FR-1 해설 스냅샷 · FR-6 등급 · FR-2 단타 확률(단계 5) · 2026-11-12 FR-4 소식 태그(단계 6) — 나머지 to-do)
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

단타 방향 확률의 시험, 예측, 결과 표와 읽기 뷰를 정의한다.

시험을 통과한 조합의 지나지 않은 예측만 화면에 낼 수 있다.

---

## Data Definition

### 표

| 표 | 내용 |
|---|---|
| `short_horizon_test` | 실행과 조합마다 한 행. 안 한 조합은 `not_tested`. 성적 출처 `backtest`, `live` 중 하나 |
| `short_horizon_prediction` | PK `(symbol, horizon, as_of, model_version)`. `p_up`, `q10`, `q50`, `q90`, `invalidation`, `available_at`, `ref_price`, `expires_at` |
| `short_horizon_outcome` | 예측 한 줄에 결과 한 줄 |

- CHECK: 분위 순서, 0 ≤ p ≤ 1.

### 뷰

| 뷰 | 내용 |
|---|---|
| `v_short_horizon_cell` | 조합 |
| `v_short_horizon_card` | 종목의 최신 예측, 시험 통과 여부, 성적, 빗나간 사례. `renderable` 은 통과, 같은 모델, 만료 전 |

| 실측 | 조합 2.5ms, 종목 0.3ms |
|---|---|

| 마이그레이션 | `20261111170000_short_horizon` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2 이 파일
