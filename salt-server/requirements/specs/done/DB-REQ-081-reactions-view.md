---
id: DB-REQ-081
split_from: DB-REQ-045
feature: F008
area: db
kind: MIGRATION
title: 예측 > 에이전트 도구 계약 > 사건 반응 뷰 스키마 정의
priority: medium
labels: [스키마 정의, 예측]
created: 2026-11-18
revised: 2026-12-03
status: done
source: salt-forecast/requirements/specs/in-progress/FC-REQ-023-forecast-agent-tool-contract.md (FR-1 · 2 · 6)
---

## Summary

채점을 통과한 사건 반응 통계를 한 모양으로 보여 주는 뷰를 정의한다.

사건 창, 소식 반응, 신호, 실적 반응이 같은 열로 합쳐지고, 범위는 시장 전체 또는 그 종목이다.

---

## Data Definition

### `forecast.v_agent_event_reactions`

| 컬럼 | 설명 |
|---|---|
| `family` | `event_window`, `news_reaction`, `signal`, `earnings` |
| `event_kind` · `origin` | 사건 종류와 원천 |
| `scope` · `scope_key` | `market` 과 시장 코드, 또는 `symbol` 과 종목 |
| `variant` · `horizon` | 구간(사건 창만 있음)과 지평 |
| `sample` · `up_rate` · `base_up_rate` | 표본 수, 오른 비율, 기준 비율(신호와 실적은 `NULL`) |
| `low` · `mid` · `high` | 분포의 아래, 가운데, 위 값 |
| `source_key` · `as_of` · `window_from` · `window_to` | 근거 키와 시각 |

| `family` | 원천 뷰 | 통과 조건 | `low` / `high` |
|---|---|---|---|
| `event_window` | `v_event_window_stat` | `status = 'ok'` | q10 / q90 |
| `news_reaction` | `v_news_reaction` | `status = 'ok'` | q10 / q90 |
| `signal` | `v_signal_reaction` | `renderable` | q05 / q95 |
| `earnings` | `v_kr_earnings_reaction` | `renderable` | q05 / q95 |

- 업종 범위 통계는 없다.
- 뷰의 행 수는 원천 뷰의 통과 행 수와 같다(가족마다).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2·6 DB-REQ-079 · FR-3·4 DB-REQ-080 · FR-5 DB-REQ-081. 짝 `FC-REQ-023`, 읽는 쪽 `SRV-REQ-059`
- **2026-11-18**: 처음 작성, 이웃 함수 성능 수정(`20261118200100`)
