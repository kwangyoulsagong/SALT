---
id: DB-REQ-034
feature: F008
area: db
kind: DATA
title: "전망 > forecast 주요 사건 스키마 정의 (국내 일정 종류 · 종목 사건 · 실적 예상 창)"
priority: high
labels: [스키마 정의, 전망, db]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

`forecast.scheduled_event` 에 국내 시장 일정 종류와 종목 사건(실적 공시)을 담고, 실적 예상 창과 반응 통계를 읽는 뷰를 정의한다. 쓰기는 `salt-forecast` 만, 서버는 뷰만 읽는다(`db-contract.md`). SQL 전용 마이그레이션이다.

`scheduled_event` 는 `kind IN ('fomc','cpi','jobs')` CHECK 와 PK `(kind, event_at)` 로 만들어졌다(`DB-REQ-029` FR-14). 국내 시장 일정은 종류만 늘리면 되지만, 종목 실적 공시는 같은 시각에 여러 종목이 낸다 — PK 에 종목이 없으면 두 번째 행이 첫 행을 덮는다. 그래서 PK 에 종목을 넣는다.

## Data Definition

### 일정 종류 · 종목 사건 (FR-1 · FR-2 · FR-3 · FR-4 · FR-6)

1단계(2026-11-02, `20261102140000_forecast_kr_market_events`)와 2단계(2026-11-17)에 걸쳐 만들었다.

| 항목 | 내용 |
|---|---|
| 종류 (FR-1 · FR-4) | `scheduled_event.kind` CHECK 에 `kr_bok_rate` · `kr_cpi` · `kr_trade` · `kr_quad_expiry`(1단계), `kr_earnings` · `kr_ir`(2단계) 추가 |
| 종목 키 (FR-2) | `scheduled_event.symbol text NOT NULL DEFAULT ''` 추가 · PK 를 `(kind, event_at, symbol)` 로. 기존 행은 `''`(시장 일정). `event_reaction` FK 를 `(kind, event_at, event_symbol)` 로 바꾸고 `event_reaction.event_symbol` 열 추가(시장 일정 `''`, 종목 사건 = `symbol` 과 같음) |
| 사건 카드 뷰 (FR-3) | `v_event_card` — `e.symbol = ''` 이거나 `e.symbol = s.symbol` 인 행만. 출력 열에 `e.symbol AS event_symbol` 하나 추가(서버가 시장 · 종목 사건을 가른다) |
| 인덱스 (FR-6) | `scheduled_event (event_at)` 부분 인덱스 없음(행 수 수천). `event_reaction_stats` 기존 PK 그대로 |

### 다가오는 일정 (FR-7)

| 항목 | 내용 |
|---|---|
| 뷰 | `forecast.v_upcoming_event(kind, event_at, event_symbol, source)` — 앞으로 35일(지난 하루 포함) 일정만, 통계와 조인하지 않는다 |
| 이유 | 다가오는 일정 줄(`SRV-REQ-041` FR-5)은 분포가 없어 `v_event_card`(통계가 있어야 행이 나온다)로는 막 쌓인 일정을 못 본다 |
| 소비처 | 웹은 국내 요약 응답 `schedule`(`SRV-REQ-042` FR-5) — 같은 뷰. 서버는 `market/domain/ports.ts` `MarketScheduleReader` 로 읽는다 |

### 실적 예상 창 · 반응 (FR-5 · FR-8)

마이그레이션 `20261117120100_forecast_kr_earnings`(2단계, 추가만). 원천 표는 서버 `20261117120000_dart_earnings_filing`(`SRV-REQ-041` FR-8~10).

| 항목 | 내용 |
|---|---|
| 창 표 (FR-5) | `forecast.kr_earnings_window(symbol, as_of, quarter_lag_min, quarter_lag_median, quarter_lag_max, sample, PRIMARY KEY (symbol, as_of))` — 열 확대: `period_end` · `annual` · `window_from` · `window_to` · `deadline`(법정 기한 — 기준) · `hits` · `judged`(워크포워드 채점) · `misses jsonb` · `confirmed_at` · `confirmed_time_known` · `confirmed_source` · `renderable` · `blocked_reason` · `computed_at` — 3종(표본 · 적중 · 빗나간 사례)과 확정 일정을 한 행에 |
| 창 뷰 (FR-5) | `v_kr_earnings_window`(종목별 최신 1행) |
| 반응 뷰 (FR-8) | `forecast.v_kr_earnings_reaction` — `event_reaction_stats` 의 `kr_earnings` 기간별 최신 1행. 실적은 날짜를 미리 몰라 `v_event_card`(앞 35일 일정과 조인)에 못 탄다 — 창과 같이 읽는다 |

### 롤백

| 단계 | 롤백 |
|---|---|
| 1단계 | FR-2 는 PK 교체라 되돌리려면 `symbol <> ''` 행을 먼저 지워야 한다. 1단계에는 그런 행이 없으므로 되돌릴 수 있다 |
| 2단계(2026-11-17) | 추가만 — 뷰 둘 · 표 하나 DROP, `kind IN ('kr_earnings','kr_ir')` 행 지운 뒤 CHECK 를 7종으로. 서버 원천 표 둘은 DROP(DART 에서 다시 받는다). 2단계 뒤 롤백은 종목 사건 손실을 뜻한다(재수집 가능 — 원천이 공시 목록) |

### 영향

- `salt-server` `ForecastReader.eventCards` 매핑에 `eventSymbol` 1열(`SRV-REQ-041`)
- 예측 `store/events.py` upsert 키 변경(`FC-REQ-021`)

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 머리 배너 · FR 단계 열을 Changelog 로 옮겼다
  - 구현: FR 표를 주제별 소제목으로 다시 묶었다. FR-7 의 2026-11-02 소비처 메모는 본문 현재 형태(국내 요약 응답 `schedule`)로 적었다
  - 머리 배너(2026-11-02 1단계 구현): FR-1 · 2 · 3 + FR-7(새) `20261102140000_forecast_kr_market_events`. 로컬 DB 적용(전 두 표 `pg_dump` · 원장 3종 행 수 동일). 2단계(FR-4 · 5)는 `FC-REQ-021` 2단계와 같이. 검증 `checklists/DB-REQ-034.md`
  - 머리 배너(2026-11-17 2단계): FR-4 · FR-5(열 확대) · FR-8 신규 `20261117120100_forecast_kr_earnings` · 원천 표는 서버 `20261117120000_dart_earnings_filing`(`SRV-REQ-041` FR-8~10). 추가만
  - 단계(옛 열): FR-1 · 2 · 3 · 7 1단계 · FR-4 · 5 · 8 2단계 · FR-6 인덱스 해당 없음
- **2026-11-19**: F003 v2 순서 2 짝(`feat/f003-v2-s2-plan-server`, 파일만 걸침) — `salt-forecast/src/salt_forecast/store/tables.py` `accumulation_band` 에 `bands` 열. 이 REQ 의 동작 변경 0. 루트 `F003-v2-s2-plan-server-slice.md`
- **2026-11-19**: 파일만 걸침(`feat/f003-v2-s1-band-forecast`, `FC-REQ-029`) — 예측 표 선언 파일(`store/tables.py`)에 `accumulation_band` 한 표. 이 REQ 동작 무변경
- **2026-11-18**: 변경 없음 기록 — 이 REQ 가 머리 주인인 예측 `store/tables.py` 끝에 O2 관문 표 선언만 더했다(주인 `FC-REQ-023` · `DB-REQ-045`). 루트 `requirements/specs/done/F008-O3-agent-tools-slice.md`
- **2026-11-18**: 변경 없음 기록 — 이 REQ 가 머리 주인인 예측 `store/tables.py` 에 O4 표 둘 선언만 더했다(주인 `FC-REQ-024` · `DB-REQ-029`). 루트 `requirements/specs/in-progress/MONEY-O4-personal-projection-scoring-slice.md`
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — **FR-4 · 5 · 8 구현** — `kind` 둘 · `kr_earnings_window`(3종 · 확정 일정 열 확대) · `v_kr_earnings_reaction`(신규). 추가만
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`): **DDL 없음** — FR-7 `v_upcoming_event` 의 웹 소비처가 국내 요약 응답 `schedule`(`SRV-REQ-042` FR-5)로 바뀌었다(같은 읽기)
- **2026-11-02**: 1단계 구현 · in-progress — FR-1~3 · FR-7 추가. `EXPLAIN ANALYZE` 0.10ms(`v_upcoming_event`) · 0.19ms(`v_event_card` 한 종목, `event_reaction_stats_latest` 인덱스)
- **2026-10-30**: 신규(to-do)
