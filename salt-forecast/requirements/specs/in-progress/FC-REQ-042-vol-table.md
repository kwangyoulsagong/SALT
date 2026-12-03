---
id: FC-REQ-042
split_from: FC-REQ-006
title: 예측 > 실현 변동성 > 변동성 스키마 정의
feature: F009
area: forecast
kind: DATA
priority: high
created: 2026-09-24
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
labels: [스키마 정의, forecast]
revised: 2026-12-03
---

## Summary

실현 변동성 표와 서버 계약 뷰를 정의한다.

서버는 종목별 최신 한 행 뷰를 읽는다.

---

## Data Definition

### forecast.realized_vol

| 컬럼 | 설명 |
|---|---|
| `symbol`, `as_of` | 키 |
| `last_bar_at`, `sample` | 마지막 봉, 표본 |
| `ewma`, `garch`, `garch_alpha`, `garch_beta` | 값과 GARCH 모수 |
| `qlike_ewma`, `qlike_garch`, `qlike_baseline` | 채점 |
| `method`, `annualized`, `blocked_reason` | `annualized` 가 NULL 이면 `blocked_reason` 이 있다(CHECK) |
| `computed_at`, `btc_beta` | 계산 시각, BTC 베타 |

---

### v_realized_vol

- 종목별 최신 한 행.
- 마이그레이션은 `20260924170000_forecast_realized_vol`(추가만)이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7, FR-9(GARCH 승격은 26주 라이브 뒤 판단) 이 파일 · FR-8 이 파일과 FC-REQ-042 · 데이터 계약 FC-REQ-042 (DB-REQ-031 FR-8)
