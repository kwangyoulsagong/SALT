---
id: DB-REQ-029
feature: F008
area: db
kind: SCHEMA
title: "전망 > forecast 스키마 정의 (가격 · 예측 · 채점 · 게이트 · 카드 뷰)"
priority: high
labels: [스키마 정의, 전망, db, forecast, schema, sql-migration]
created: 2026-09-23
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

`salt-forecast`(Python)가 쓰고 `salt-server` 가 읽는 `forecast` 스키마를 정의한다. 가격 봉 · 예측 · 채점 · 게이트 · 카드 뷰와 그 뒤 슬라이스가 더한 일정 · 신호 · 국면 · 뉴스 · 점검 표를 담는다.

Prisma 모델 없이 SQL 전용 마이그레이션으로 만들고, 서버는 뷰만 `$queryRaw` 로 읽는다. 온톨로지(`entity` · `relation` · `fact`)와 DB 역할 분리는 범위 밖이다.

## Data Definition

### 결정 — Prisma 모델 없이 SQL 마이그레이션으로

| 항목 | 내용 |
|---|---|
| `multiSchema` 를 켜지 않는다 | 켜면 기존 모델 전부에 `@@schema("public")` 가 붙는다(판단 하나에 40여 모델 diff) |
| SQL 전용 마이그레이션 | `prisma migrate dev --create-only` 로 만든 마이그레이션에 `CREATE SCHEMA forecast` 와 표를 넣는다. Prisma 는 `schemas` 목록 밖이라 이 스키마를 드리프트로 보지 않는다. 마이그레이션 이력은 한 벌이다 |
| 서버 읽기 | `$queryRaw` 로 뷰만 읽는다(`v_forecast_card`) |
| 쓰기 | `salt-forecast` 만 쓴다 |

### 가격 · 작업 · 모델 (FR-1 · FR-2 · FR-3)

| 항목 | 내용 |
|---|---|
| 가격 봉 (FR-1) | `forecast.price_bar(source, symbol, interval, open_time, close_time, available_at, o/h/l/c numeric, volume, ingested_at)` PK `(source, symbol, interval, open_time)` |
| 작업 기록 (FR-2) | `forecast.job_run` · `forecast.source_status` |
| 모델 (FR-3) | `forecast.model(model_version PK, name, params jsonb, created_at)` |

### 예측 · 채점 · 게이트 · 카드 (FR-4 ~ FR-8 · FR-18)

| 항목 | 내용 |
|---|---|
| 예측 (FR-4) | `forecast.prediction(symbol, horizon_weeks, as_of, model_version, kind, base_close, q05…q95, p_up)` PK `(symbol, horizon_weeks, as_of, model_version)`, `kind ∈ {backtest, live}` |
| 채점 (FR-5) | `forecast.score` — 같은 키 + 실현 r · 커버리지 90/80 적중 · 구간 폭 · pinball 합 · 방향 판정(`up`/`down`/`abstain`) · 적중 |
| 게이트 (FR-6) | `forecast.gate(symbol, horizon_weeks)` — `renderable` · `blocked_reason` · 26주 지표(커버리지 · 폭 · 기준 폭 · pinball skill · 판정 수 · 적중 수 · 항상 오른다 비율 · 표본 · `score_kind`) |
| 카드 뷰 (FR-7) | `forecast.v_forecast_card` — gate + 최신 live 예측 + 최근 빗나간 3건 |
| 인덱스 (FR-8) | `prediction(symbol, horizon_weeks, as_of desc)` · `score(model_version, horizon_weeks, as_of)` |
| 빗나간 건 종류 (FR-18) | `v_forecast_card` 의 `recent_misses` 가 게이트가 판정한 kind 만 본다 — `score.kind = gate.score_kind` 로 거르고 `prediction` 과 kind 까지 포함해 붙인다. 백테스트 · 라이브 빗나감이 섞이거나 같은 as_of 가 두 번 붙던 것을 막는다. 컬럼 목록 · 순서 무변화(2026-09-28, `20260928100000_forecast_card_misses_kind`, F010 슬라이스 0) |
| 성적 4요소 판정 창 (FR-25) | F009 FR-33 — `forecast.gate` + `window_from` · `window_to`(timestamptz) · `miss_count`(int), `forecast.event_reaction_stats` + `window_from` · `window_to` · `miss_count` · `miss_judged`(int, 앞 사건이 MIN_SAMPLE 개 이상인 판정 대상 수). `v_forecast_card` · `v_event_card` · `v_signal_reaction` 끝에 열 추가(`CREATE OR REPLACE`). 이전 행은 NULL — 서버가 `not_recorded` 로 읽는다. 쓰기 `salt-forecast` 만 — `FC-REQ-019`(2026-10-07, `20261007120000_forecast_claim_window`, 추가만 · 롤백 = 열 삭제 + 이전 뷰 정의 `20260928100000` · `20260924120000` · `20260927130000`) |
| 일봉 종가 뷰 (FR-13) | `forecast.v_daily_close` — `price_bar` 의 업비트 1d 와 국내 주식(`source = 'kis'`)(symbol · open_time · available_at · close). 차트 과거 선(2026-09-24 SQL 전용 마이그레이션 `20260924100000` · 국내 주식은 2026-10-09 `20261009100000_forecast_daily_close_kr_stock`) |

### 일정 · 사건 반응 (FR-14 · FR-15)

| 항목 | 내용 |
|---|---|
| 표 (FR-14) | `forecast.scheduled_event` · `event_reaction` · `event_reaction_stats` — 거시 일정 · 사건별 반응 · 워크포워드 통계(2026-09-24, `20260924120000`, FC-REQ-005) |
| 뷰 (FR-15) | `forecast.v_event_card` — 앞으로 35일 일정 × 종목 · 기간별 최신 통계. 서버가 읽는 계약 · 실측 0.58ms |

### 쏠림 신호 (FR-16 · FR-17)

| 항목 | 내용 |
|---|---|
| 표 (FR-16) | `forecast.market_signal(symbol, as_of)` · `forecast.signal_event(kind, symbol, event_at)` — 쏠림 신호 지금 상태 · 사건 × 반응. 반응 통계는 기존 `event_reaction_stats` 에 kind 4개로(그 표엔 kind CHECK 가 없다)(2026-09-27, `20260927130000`, FC-REQ-007) |
| 뷰 (FR-17) | `forecast.v_market_signal`(종목별 최신 한 행) · `forecast.v_signal_reaction`(종목 × 종류 × 기간 최신 통계) — 서버가 읽는 계약 · 실측 0.028 · 0.034ms |

### 판단 장부 · 시장 국면 · 목표 비중 (FR-19 · FR-20 · FR-21)

| 항목 | 내용 |
|---|---|
| 사전등록 · 규칙 IC (FR-19) | `forecast.preregistration`(key PK · 등록일 · 기록 시각 · git sha · 원문 sha256 · 내용 jsonb, UPDATE 트리거 금지) · `forecast.rule_ic`(사전등록 키 FK · 실행 as_of · source backtest/live · 항목 · 모드 scalp/long_term/market/any · 지평 · 라벨 fixed/barrier · 국면 · IC 종류 · 창 · 날짜 수 · 평균 종목 · IC · CI · t · 판정 · 1차 여부, 실행마다 쌓음). 쓰기 `salt-forecast` 만. 서버는 아직 읽지 않는다(뷰 없음) — `FC-REQ-008`(2026-09-29, `20260929100000_judgment_ledger_rule_ic`, F010 슬라이스 1) |
| 시장 국면 (FR-20) | `forecast.market_regime`((symbol, as_of) PK · 종가 · 200일선 · trend_open · HMM p_high(0~1) · 적합 월 · 상태별 연 σ · 365일 낙폭(≤ 0) · EWMA 연 σ · 채택 게이트 · gate_open(게이트 없으면 참 — CHECK) · 이벤트 계수(0~1] · 다음 이벤트 · 사전등록 키) · 뷰 `forecast.v_market_regime`(종목별 최신) · `realized_vol.btc_beta` + `v_realized_vol` 끝에 열 추가. 쓰기 `salt-forecast` 만, 서버는 뷰만 — `FC-REQ-010`(2026-09-29, `20260929110000_forecast_market_regime`, F010 슬라이스 2, 추가만) |
| 목표 비중 라이브 (FR-21) | `forecast.target_weight_live_weight`((prereg_key, universe, target, rebalance_at) PK · 비중 · σ jsonb · 노출 · recorded_at, UPDATE 트리거 금지) · `forecast.target_weight_live_outcome`(같은 PK · FK → 비중 · 주 끝 · status ok/late/missing_bar · 종목별 주간 수익 jsonb · 전략 · BTC 로그수익 · 비용, UPDATE 트리거 금지, missing_bar 가 아니면 수익 NOT NULL CHECK) · `forecast.target_weight_live_summary`(+ as_of PK · n_weeks · n_excluded · 누적 · MDD · σ · 포착 · 하위 3주 jsonb, 결정적 요약이라 덮어도 됨) · 뷰 `forecast.v_target_weight_live`(키 · 묶음 · 목표별 최신). 쓰기 `salt-forecast` 만, 서버는 뷰만 — `FC-REQ-013`(2026-09-29, `20260929130000_forecast_target_weight_live`, 추가만 · 롤백 = 뷰 → 요약 → 결과 → 비중 DROP) |

### 시장 경고 · 뉴스 · 운영 점검 (FR-22 · FR-23 · FR-24)

| 항목 | 내용 |
|---|---|
| 시장 경고 (FR-22) | `forecast.market_warning_snapshot`((symbol, fetched_at) PK · warning boolean · cautions text[] 켜진 주의 종류, UPDATE 트리거 금지 — 이력 없는 원천이라 받을 때마다 불변으로 쌓는다) · 뷰 `forecast.v_market_warning`(종목별 최신 한 행). 쓰기 `salt-forecast` 만, 서버는 뷰만 — `FC-REQ-014`(2026-09-30, `20260930100000_forecast_market_warning`, F010 슬라이스 6, 추가만 · 롤백 = 뷰 → 표 DROP) |
| 뉴스 (FR-23) | `forecast.news_item`(item_id = 정규화 URL 해시 PK · source · lang · 제목 · 요약 500자 · url · title_key · published_at(observed) · fetched_at(available, 처음 받은 시각), UPDATE 트리거 금지, 본문 없음) · `forecast.news_score`((item_id, model_version) PK · FK → item · symbols text[] · event_kinds text[] · negated · p_pos/neu/neg · score · scored_at, UPDATE 트리거 금지, symbols GIN). 뷰 없음 — 서버는 아직 읽지 않는다(사전등록 `news-sentiment@1` 라이브 기록). 쓰기 `salt-forecast` 만 — `FC-REQ-016`(2026-10-06, `20261006100000_forecast_news`, F010 슬라이스 6 3차, 추가만 · 롤백 = 점수 → 기사 DROP) |
| 운영 점검 (FR-24) | `forecast.ops_check`((as_of 정시 내림, subject) PK · status CHECK `ok`/`overdue`/`failed`/`never`/`late`/`missing`/`due` · `last_ok_at` · `detail`(오류 타입 · 경과 시간, 원문 없음) · `checked_at`) · 인덱스 `(subject, as_of DESC)`. PK upsert 로 멱등, 보존 90일(`job_run` 과 같이 정리). 뷰 없음 — 서버는 아직 읽지 않는다. 쓰기 `salt-forecast` 만 — `FC-REQ-018`(2026-10-07, `20261007100000_forecast_ops_check`, F010 슬라이스 7, 추가만 · 롤백 = DROP TABLE) |

### 하지 않는 것

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| DB 역할 분리(`salt_forecast` 쓰기 권한) | 클러스터 수준 객체 — 마이그레이션이 아니라 배포 설정 | 배포 환경 확정 시 |
| 온톨로지 테이블 | 슬라이스 20 — 미착수(FEATURE-009 실상: 주식 TBA 가 풀릴 때 재검토) | 주식 TBA 해소 때 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 머리 배너 · 본문 중간에 있던 변경 이력을 Changelog 로 옮겼다
  - 구현: 본문 FR 표를 주제별 소제목으로 다시 묶었다(FR 번호 · 내용은 그대로, FR-13 은 국내 주식 포함 정의로 적었다)
  - 머리 배너(2026-10-29 전수 조사, 당시 본문 기록): FR-13 `v_daily_close` 는 업비트 1d + 국내 주식(`kis`) — 2026-10-09 `20261009100000_forecast_daily_close_kr_stock`. 온톨로지 닫힘 "`DB-REQ-030`" 은 없는 문서라 온톨로지는 미착수(FEATURE-009 실상: 주식 TBA 가 풀릴 때 재검토)로 고쳤다. FR-1~25 전부 마이그레이션이 있고 남은 것은 범위 밖 2건(역할 분리 · 온톨로지)뿐 → done 으로 이동(이후 슬라이스가 열을 더하면 Changelog 로 잇는다)
  - 옛 설명: 슬라이스 16 은 전망 · 채점에 필요한 테이블만 — 온톨로지(`entity` · `relation` · `fact`)는 슬라이스 20
  - 옛 범위 밖 표의 온톨로지 닫는 곳: `DB-REQ-030`(없는 문서)
- **2026-11-18**: O4 — Prisma `20261118100000_forecast_personal_projection`: 표 `personal_projection`(사본 — 해시 · 날짜만) · `personal_projection_score`(판정 · CASCADE) · 뷰 `v_personal_coverage` · `v_price_index` · 서비스 계정 뷰 SELECT(역할 있을 때만). 로컬 운영 적용. 루트 `requirements/specs/in-progress/MONEY-O4-personal-projection-scoring-slice.md`
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝 — `PrismaForecastReader.earningsOutlook` 이 새 뷰 둘(`v_kr_earnings_window` · `v_kr_earnings_reaction`) 읽음(`DB-REQ-034` FR-5 · 8)
- **2026-11-12**: `GET /api/coach/forecast`(주간 변동 범위) 서버 · BFF 경로 삭제 — 화면 소비처 0(F017 v2 단계 5 가 시나리오 카드로 교체) · 코치 도구 · 해설 읽기 0 확인. 서버 `GetSymbolForecast` · `toForecastHorizon` · 리더 `cards` · `recentCloses`, BFF `getForecast` · `forecast.viewmodel` · 라우트. 예측 쪽 생성은 그대로. 서버 test 1238 → 1223 · BFF 456 → 447(지운 기능의 테스트만)
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): `v_event_card` 를 `DB-REQ-034` 가 넓혔다(`event_symbol` 열 · 종목 사건 필터) · `PrismaForecastReader.eventCards` 두 키 조회
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-09**: `v_daily_close` 에 국내 주식(`source = 'kis'`) — 열 그대로, 행만 늘어남. 롤백 = `20260924100000` 정의. 마이그레이션 `20261009100000_forecast_daily_close_kr_stock` · 로컬 적용 · `EXPLAIN` 0.6ms(4키 ANY · 60일) (F011 슬라이스 5b)
- **2026-10-07**: FR-25 추가 — `20261007120000_forecast_claim_window`(추가만, `a24e764`). 로컬 적용 · 스키마 계약 테스트 통과 · `regate` 1168행 · `events` 390행 · `signals` 9531행 재실행으로 새 열 채움
- **2026-10-07**: FR-24 추가 — `20261007100000_forecast_ops_check`(추가만, `59c75db`). 로컬 적용 · 스키마 계약 테스트 통과 · 첫 실행 13행 · 재실행 13행 유지
- **2026-10-06**: FR-23 추가 — `20261006100000_forecast_news`(추가만). 로컬 적용 · 스키마 계약 테스트 통과 · 첫 수집 326건
- **2026-09-30**: FR-22 추가 — `20260930100000_forecast_market_warning`(추가만). 로컬 적용 · 스키마 계약 테스트 통과 · 첫 스냅샷 290행 × 2
- **2026-09-29**: FR-19 추가 — `20260929100000_judgment_ledger_rule_ic`(추가만). 로컬 적용 · 사전등록 1행(해시 커밋 파일과 일치) · `rule_ic` 297행(항목 × 모드 × 지평 × 라벨 × 국면 3). push 전 `mode` CHECK 에 `any` 를 더하도록 원 파일을 고쳤다
- **2026-09-29**: FR-21 추가 — `20260929130000_forecast_target_weight_live`(추가만, `6e9f651`). 로컬 적용 · 스키마 계약 테스트 통과 · 행 0(첫 리밸런스 2026-10-05) · 뷰 EXPLAIN PK Index Scan 0.015ms
- **2026-09-28**: FR-18 추가 — `20260928100000_forecast_card_misses_kind`. 롤백 = `20260923150000_forecast_skill_ci` 의 뷰 정의로 `CREATE OR REPLACE`. 로컬 DB 에 아직 적용하지 않았다
