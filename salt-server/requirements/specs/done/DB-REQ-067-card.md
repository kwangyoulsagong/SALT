---
id: DB-REQ-067
split_from: DB-REQ-029
feature: F008
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
title: "전망 > forecast 스키마 > 예측 · 채점 · 게이트 · 카드 뷰 스키마 정의"
priority: high
labels: [스키마 정의, 전망]
created: 2026-09-23
revised: 2026-12-03
---

## Summary

예측, 채점, 게이트 표와 전망 카드 뷰를 정의한다.

종목과 기간마다 게이트 한 행이 있고, 카드 뷰는 게이트에 최신 실시간 예측과 최근 빗나간 3건을 붙여 내놓는다.

---

## Data Definition

### prediction

| 컬럼 | 설명 |
|---|---|
| `symbol`, `horizon_weeks`, `as_of`, `model_version` | 기본키 |
| `kind` | `backtest` 또는 `live` |
| `base_close` | 기준 종가 |
| `q05` … `q95`, `p_up` | 분위수와 오를 확률 |

- 인덱스: `(symbol, horizon_weeks, as_of desc)`

---

### score

| 항목 | 값 |
|---|---|
| 키 | `prediction` 과 같은 키 |
| 값 | 실현 수익률, 90 · 80 구간 적중, 구간 폭, pinball 합 |
| 방향 판정 | `up`, `down`, `abstain` 과 적중 여부 |
| 인덱스 | `(model_version, horizon_weeks, as_of)` |

---

### gate

| 항목 | 값 |
|---|---|
| 키 | `(symbol, horizon_weeks)` |
| 판정 | `renderable`, `blocked_reason` |
| 26주 지표 | 커버리지, 폭, 기준 폭, pinball skill, 판정 수, 적중 수, 항상 오른다 비율, 표본, `score_kind` |
| 판정 창 | `window_from`, `window_to`(timestamptz), `miss_count`(int) |

---

### v_forecast_card

| 항목 | 값 |
|---|---|
| 구성 | `gate` + 최신 `live` 예측 + 최근 빗나간 3건(`recent_misses`) |
| 빗나간 건 | 게이트가 판정한 종류(`gate.score_kind`)만 본다. 예측과는 종류까지 맞춰 붙인다 |
| 판정 창 | 뷰 끝에 `window_from`, `window_to`, `miss_count` |
| 열이 생기기 전 행 | 판정 창이 NULL 이다. 서버는 `not_recorded` 로 읽는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-029 의 Changelog 에 대응표가 있다
