---
id: DB-REQ-131
split_from: DB-REQ-043
feature: F017
area: db
kind: MIGRATION
title: "코치 > 판단 등급과 점검 원장 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-11-10
revised: 2026-12-03
status: in-progress (2026-11-10 FR-6 출처 라벨 · 2026-11-11 FR-3 기저율 · FR-7 점검 원장 · FR-1 해설 스냅샷 · FR-6 등급 · FR-2 단타 확률(단계 5) · 2026-11-12 FR-4 소식 태그(단계 6) — 나머지 to-do)
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

판단 등급, 과거 검산 출처 라벨, 점검 원장과 채점 표, 서비스 사이 읽기 권한을 정의한다.

코치는 예측 뷰를 읽기만 하고, 예측은 export 뷰로만 코치 데이터를 읽는다.

---

## Data Definition

### 출처 라벨

| 항목 | 내용 |
|---|---|
| 표 | `public.symbol_judgment_snapshots` |
| 허용 값 | `live`, `backtest`, `synthetic`, `backtest_full`, `backtest_price_only`, `backtest_seen` |
| 마이그레이션 | `20261110200000_judgment_backtest_labels` |

### forecast.judgment_tier

| 컬럼 | 설명 |
|---|---|
| 시장, 모드, 규칙 판, `as_of` | 실행과 조합마다 한 행 |
| `tier` | CHECK. 참고면 출처 없음, 검증됨과 주의는 출처 있음 |
| `live_effective_n`, `spread_ci_low`, `spread_ci_high`, `regimes` | 근거 |

| 뷰 | 내용 |
|---|---|
| `forecast.v_judgment_tier` | 조합마다 최신 |
| `public.v_judgment_outcome_export` | 채점된 판단. 사용자 열 없음 |

| 실측 | 서버 읽기 0.45ms, 배치 읽기 16만 행 67ms |
|---|---|

### 점검 원장

| 이름 | 내용 |
|---|---|
| `public.trade_check_ledger` | `prereg_key`, `symbol`, `market`, `side`, `condition_id`, `horizon`, `ref_at`, `status`, `up_rate`, `sample_eff`, `price_at_check`, `checked_at`. 사용자 열 없음 |
| 유일 | `(prereg_key, symbol, side, condition_id, horizon, ref_at)` |
| 조건 없음 | `condition_id = NONE` |
| `public.v_trade_check_ledger_export` | 예측이 읽는 뷰 |
| `forecast.trade_check_outcome` | 원장 한 줄에 결과 한 줄 |

### 권한

| 대상 | 권한 |
|---|---|
| 코치 | forecast 뷰 SELECT 만 |
| 예측 | 코치 표 권한 없음 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5, FR-6, FR-7 이 파일
