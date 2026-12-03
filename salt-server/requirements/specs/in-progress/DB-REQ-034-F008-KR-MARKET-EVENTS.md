---
id: DB-REQ-034
feature: F008
area: db
kind: DATA
title: 전망 > 주요 사건 > 일정 표 스키마 정의
priority: high
labels: [스키마 정의, 전망]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

국내 시장 일정과 종목 사건을 담는 일정 표를 정의한다.

일정은 종류, 시각, 종목으로 구분한다. 시장 전체 일정은 종목이 빈 문자열이라, 같은 시각에 여러 종목이 낸 실적 공시도 따로 남는다.

---

## Data Definition

### `forecast.scheduled_event`

| 항목 | 내용 |
|---|---|
| `kind` | `fomc`, `cpi`, `jobs`, `kr_bok_rate`, `kr_cpi`, `kr_trade`, `kr_quad_expiry`, `kr_earnings`, `kr_ir` |
| `symbol` | text, 필수, 기본 `''`(시장 일정) |
| 기본 키 | `(kind, event_at, symbol)` |

### `forecast.event_reaction`

| 항목 | 내용 |
|---|---|
| `event_symbol` | 시장 일정은 `''`, 종목 사건은 `symbol` 과 같다 |
| 기본 키 | `(kind, event_at, symbol, event_symbol)` |
| 외래 키 | `(kind, event_at, event_symbol)` → `scheduled_event`, 함께 삭제 |

### 마이그레이션과 되돌리기

| 마이그레이션 | 내용 | 되돌리기 |
|---|---|---|
| `20261102140000_forecast_kr_market_events` | 국내 일정 4종, 종목 키 | `symbol <> ''` 행이 없을 때만 기본 키를 되돌린다 |
| `20261117120100_forecast_kr_earnings` | `kr_earnings`, `kr_ir`(추가만) | 두 종류의 행을 지우고 CHECK 를 7종으로. 원천에서 다시 받을 수 있다 |

- 쓰기는 `salt-forecast` 만 한다. 인덱스는 더하지 않는다(행 수천).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2·4·6 이 파일 · FR-3·7 DB-REQ-034-02 · FR-5·8 DB-REQ-034-03. 짝 `SRV-REQ-041`·`042` · `FC-REQ-021`
- **2026-11-17**: 종목 사건 종류, 실적 예상 창, 실적 반응 뷰 구현
- **2026-11-02**: 국내 일정 종류, 종목 키, 다가오는 일정 뷰 구현
- **2026-10-30**: 처음 작성
