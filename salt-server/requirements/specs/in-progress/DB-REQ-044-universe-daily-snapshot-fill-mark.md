---
id: DB-REQ-044
feature: F017
area: db
kind: MIGRATION
title: "시세 > 수집 > 추적 목록 일별 스냅샷 표 스키마 정의"
priority: high
labels: [스키마 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md (v2 FR-8)
---

## Summary

하루마다의 추적 종목 목록을 담는 `market_universe_snapshot` 표를 정의한다.

과거 검산이 그때 있던 종목으로 표본을 고를 수 있게, 하루 한 번 찍고 고치지 않는다.

---

## Data Definition

### market_universe_snapshot

| 칼럼 | 타입 | 내용 |
|---|---|---|
| `(as_of_date, asset_type, symbol)` | 기본 키 | 날짜, 자산군, 종목 |
| `source` | TEXT, CHECK | `active_market`, `top_market_cap`, `holding`, `watch` |
| `rank` | 선택 | 국내 시총 순위 행만 |
| `captured_at` | timestamptz | 찍은 시각 |

- 인덱스: `(asset_type, as_of_date)`
- UPDATE는 트리거가 막는다.
- 다시 실행하면 `ON CONFLICT DO NOTHING`이다.
- 코인은 원화 마켓 활성 종목, 국내는 시총 상위, 보유, 관심 종목이다.

### 예측의 읽기

| 항목 | 내용 |
|---|---|
| 쓰기 | market |
| forecast 읽기 | `market` 스키마가 생기면 뷰 `market.v_universe_snapshot_export`로만 읽는다. 그때까지 표는 `public`에 있다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-3 이 파일 · FR-2 `DB-REQ-134` · 짝 `SRV-REQ-057`, `FC-REQ-028`
  - 관련: `DB-REQ-036`
- **2026-11-11**: to-do → in-progress
- **2026-11-10**: 신규(to-do)
