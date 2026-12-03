---
id: DB-REQ-102
split_from: DB-REQ-034
feature: F008
area: db
kind: DATA
title: 전망 > 주요 사건 > 사건 카드와 다가오는 일정 뷰 스키마 정의
priority: high
labels: [스키마 정의, 전망]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
---

## Summary

서버가 읽는 사건 카드 뷰와 다가오는 일정 뷰를 정의한다.

사건 카드는 시장 일정과 그 종목의 사건만 반응 통계와 함께 보여 주고, 다가오는 일정은 통계 없이 앞 35일 일정을 보여 준다.

---

## Data Definition

### `forecast.v_event_card`

| 항목 | 내용 |
|---|---|
| 기간 | 하루 전부터 35일 뒤까지 |
| 행 조건 | 반응 통계가 있는 것만. `symbol = ''` 이거나 통계의 종목과 같은 일정 |
| 통계 | 종목과 지평마다 최신 1행 |
| 추가 열 | `event_symbol`(시장 사건과 종목 사건 구분) |

### `forecast.v_upcoming_event`

| 열 | 설명 |
|---|---|
| `kind` · `event_at` · `event_symbol` · `source` | 하루 전부터 35일 뒤까지의 일정 |

- 통계와 합치지 않아 막 쌓인 일정도 보인다.
- 국내 요약 응답의 `schedule` 이 이 뷰를 읽는다(SRV-REQ-042).

### 실측

| 쿼리 | 시간 |
|---|---|
| `v_upcoming_event` | 0.10ms |
| `v_event_card` 한 종목 | 0.19ms |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2·4·6 이 파일 · FR-3·7 DB-REQ-102 · FR-5·8 DB-REQ-103. 짝 `SRV-REQ-041`·`042` · `FC-REQ-021`
- **2026-11-17**: 종목 사건 종류, 실적 예상 창, 실적 반응 뷰 구현
- **2026-11-02**: 국내 일정 종류, 종목 키, 다가오는 일정 뷰 구현
- **2026-10-30**: 처음 작성
