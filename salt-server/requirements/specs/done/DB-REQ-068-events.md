---
id: DB-REQ-068
split_from: DB-REQ-029
feature: F008
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
title: "전망 > forecast 스키마 > 일정 · 사건 반응 · 쏠림 신호 스키마 정의"
priority: high
labels: [스키마 정의, 전망]
created: 2026-09-23
revised: 2026-12-03
---

## Summary

거시 일정, 사건 반응, 쏠림 신호를 담는 표와 뷰를 정의한다.

서버는 앞으로 35일 일정 카드와 종목별 최신 신호를 뷰로 읽는다.

---

## Data Definition

### 사건

| 표 | 내용 |
|---|---|
| `scheduled_event` | 거시 일정 |
| `event_reaction` | 사건별 가격 반응 |
| `event_reaction_stats` | 지난 데이터로 앞을 검산한 통계. `window_from`, `window_to`, `miss_count`, `miss_judged`(판정 대상 수) |

- `miss_judged` 는 앞선 사건이 최소 표본 이상인 사건 수다.

---

### v_event_card

| 항목 | 값 |
|---|---|
| 대상 | 앞으로 35일 일정 × 종목, 기간별 최신 통계 |
| 국내 확장 | `event_symbol` 열과 종목 사건 거르기(`DB-REQ-034`) |

---

### 쏠림 신호

| 표 · 뷰 | 내용 |
|---|---|
| `market_signal` | 키 `(symbol, as_of)`. 지금 상태 |
| `signal_event` | 키 `(kind, symbol, event_at)`. 사건과 반응 |
| `event_reaction_stats` | 신호 종류 4개의 반응 통계도 여기에 둔다 |
| `v_market_signal` | 종목별 최신 한 행 |
| `v_signal_reaction` | 종목, 종류, 기간별 최신 통계 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-029 의 Changelog 에 대응표가 있다
