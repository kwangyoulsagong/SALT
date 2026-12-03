---
id: DB-REQ-074
split_from: DB-REQ-031
feature: F009
area: db
kind: SCHEMA
title: "예측 > 실현 변동성 표 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

종목 실현 변동성을 담는 `forecast.realized_vol` 표와 뷰를 정의한다.

예측 배치가 하루에 한 번 EWMA와 GARCH 값을 쓰고, 서버는 종목별 최신 한 행을 뷰로 읽는다.

---

## Data Definition

### forecast.realized_vol

기본 키는 `(symbol, as_of)`다.

| 칼럼 | 내용 |
|---|---|
| `last_bar_at`, `sample` | 마지막 봉 시각, 표본 수 |
| `ewma`, `garch`, `garch_alpha`, `garch_beta` | 연율 변동성(0.52 = 52%, 365일)과 GARCH 계수 |
| `qlike_ewma`, `qlike_garch`, `qlike_baseline` | 최근 180일 예측 손실. 작을수록 좋다 |
| `method` | `ewma` 또는 `garch` |
| `annualized` | 채택한 값. 0보다 크다 |
| `blocked_reason` | `annualized`가 없을 때의 사유 |
| `computed_at` | 계산 시각 |

- `annualized`가 `NULL`이면 `blocked_reason`이 있고, 값이 있으면 사유가 없다.
- 뷰 `forecast.v_realized_vol`은 종목별 최신 한 행을 주며, 막힌 행도 준다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `DB-REQ-031` 첫 파일의 대응 줄 참고
