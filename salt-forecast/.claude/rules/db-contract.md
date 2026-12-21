# DB 계약 — 누가 무엇을 쓰나

## 1. 한 DB, 두 쓰기 주인

| 스키마 | 쓰기 | 읽기 |
|---|---|---|
| `public` (Prisma 기존) | `salt-server` | `salt-forecast`(시세 · 보유 · 관심 목록 **읽기만**) |
| `forecast` | **`salt-forecast` 만** | `salt-server` `coach`(전망 · 에이전트 도구 — `ontology.md` §6) · `market`(공개 일정 `v_upcoming_event` · 등락 분해 `v_move_beta_export` · 코인 경보 `v_market_warning`, 2026-11-09 F016 단계 C) |

- DB 역할(role)을 나눈다: `salt_forecast` 는 `forecast` 에 쓰기 + `public` 일부 테이블 SELECT 만. 권한으로 강제한다.
- `salt-server` 는 `forecast` 에 SELECT 만.

- `public.collector_run`(서버 실행 원장)은 운영 점검 하나만 읽는다 — 서버가 돈 날(`store/ops.py` `active_dates`, `FC-REQ-067` 2026-12-21)

## 2. DDL 은 한 곳에서

> **주인 이전 예정(`ADR-007` §1-4 · `FC-REQ-025`).** 서버 S5(Flyway 전환)에 `forecast` DDL 은 `salt-forecast/migrations/`(plain SQL + `forecast.schema_version`)로, `public` 직접 읽기 ~~4곳~~ **6개 표 7곳 — 정정 2026-11-03**(보유 ∪ 관심 종목 코드 읽기가 빠져 있었다, `DB-REQ-036` 부록 B9)은 export 뷰(`market.v_*_export` · `coach.v_judgment_ledger_export`)로 옮긴다. **그 전까지는 아래 그대로** — 한 시점에 DDL 위치는 하나다.

- **`forecast` 스키마 DDL 도 `salt-server/prisma/migrations` 로 만든다** — `prisma migrate dev --create-only` 로 빈
  마이그레이션을 만들고 SQL 을 손으로 쓴다. Prisma 모델은 만들지 않는다(`multiSchema` 는 기존 모델 전부에
  `@@schema` 를 요구해서 쓰지 않는다, `DB-REQ-029`). 마이그레이션 이력이 두 벌이면 한쪽만 적용된 DB 가 생긴다.
- 서버는 `forecast` 를 **뷰로만** 읽는다(`$queryRaw`). 테이블을 직접 읽으면 컬럼 변경이 조용히 서버를 깬다.
- Python 은 SQLAlchemy Core `Table` 을 **손으로** 선언한다(리플렉션 금지 — 스키마가 바뀌면 테스트가 깨져야 한다).
- `tests/store/test_schema_contract.py` 가 실제 DB 의 컬럼 · 타입과 Python 선언을 대조한다.

## 3. 테이블 (DB-REQ-029 초안)

| 테이블 | upsert 키 | 비고 |
|---|---|---|
| `job_run` | id | 작업 이력 · 행 수 · 오류 요약 |
| `source_status` | source | 마지막 성공 · 실패 |
| `raw_record` | (source, external_id, version) | |
| `entity` · `entity_alias` · `relation` · `fact` | `ontology.md` §2 | |
| `model` | model_version | 피처 · 파라미터 · 창 · 아티팩트 해시 |
| `prediction` | (symbol, horizon_weeks, as_of, model_version) | q10~q90 · p_up · 규칙 가격 도달 확률 |
| `score` | (symbol, horizon_weeks, as_of, model_version) | 실현 r · 적중 여부 · pinball — 기준 모델도 같은 표 |
| `gate` | (symbol, horizon_weeks) | 최신 판정 · `blocked_reason` · 26주 지표 요약 · 판정 창(`window_from` · `window_to`) · 90% 밖 수(`miss_count`) — 성적 4요소(`FC-REQ-019`) |
| `realized_vol` | (symbol, as_of) | 실현 변동성 EWMA · GARCH 도전자 · QLIKE 채점 · 게이트(`FC-REQ-006`) |
| `scheduled_event` · `event_reaction` · `event_reaction_stats` | (kind, event_at, symbol) · (kind, event_at, symbol, event_symbol) · (kind, symbol, horizon_days, as_of) | 주요 사건 일정(미국 거시 3 · 국내 4 — 시장 일정 `symbol = ''` · 종목 실적 `kr_earnings` · `kr_ir`) · 반응 · 워크포워드 통계(`FC-REQ-005` · `FC-REQ-021`, `DB-REQ-034`) |
| `kr_earnings_window` | (symbol, as_of) | 다음 실적 공시 예상 창 · 워크포워드 적중 · 빗나간 결산 · 법정 기한 · 확정 일정. 서버는 `v_kr_earnings_window` · 반응 `v_kr_earnings_reaction`(`FC-REQ-021` FR-14, `DB-REQ-034` FR-5 · 8) |
| `market_signal` · `signal_event` | (symbol, as_of) · (kind, symbol, event_at) | 쏠림 신호 상태 · 사건. 반응 통계는 `event_reaction_stats` 에 kind 로(`FC-REQ-007`) — 표본 창 · 빗나간 수 · 판정 대상 수 포함(`FC-REQ-019`) |
| `preregistration` | key | 사전등록 — 한 번만, UPDATE 트리거 금지(`FC-REQ-008`) |
| `rule_ic` | (prereg_key, run_as_of, source, item, mode, horizon_days, label_kind, regime) | 규칙 항목별 IC · 실행마다 쌓음. 서버는 아직 읽지 않는다 |
| `market_regime` | (symbol, as_of) | BTC 국면 한 행 · 채택 게이트 · 이벤트 계수(`FC-REQ-010`). `realized_vol.btc_beta` 도 같은 슬라이스 |
| `move_beta` | (symbol, as_of) | 등락 분해 β(지수 · 업종) · 평소 변동 σ60 — 국내 · 코인, as_of 마다 쌓음(`FC-REQ-027`) |
| `market_warning_snapshot` | (symbol, fetched_at) | 업비트 유의 · 주의 스냅샷 — 불변(UPDATE 트리거 금지), 받을 때마다 쌓음(`FC-REQ-014`) |
| `news_item` · `news_score` | item_id · (item_id, model_version) | 뉴스 RSS 원장(fetched_at = available) · 로컬 금융 감성 · 사건 태그 — 둘 다 불변, 뷰 없음(`FC-REQ-016`) |
| `ops_check` | (as_of 정시, subject) | 운영 점검 — 정기 작업 · 주간 비중 · 매일 판단 원장. 같은 시간 재실행은 덮어쓴다, 뷰 없음(`FC-REQ-018`) |
| `short_horizon_test` · `short_horizon_prediction` · `short_horizon_outcome` | (prereg_key, market, horizon, run_as_of) · (symbol, horizon, as_of, model_version) · 같은 키 | 단타 방향 확률 시험(실행마다 칸마다 — 안 한 칸도 `not_tested`) · 통과 칸만 매시 예측 · 만료 뒤 결과 한 줄(`FC-REQ-028` FR-1 · FR-4, `DB-REQ-043` FR-2). 서버는 `v_short_horizon_cell` · `v_short_horizon_card` |
| `news_kind_dict` · `news_reaction_stat` · `news_pre_move` | prereg_key · (prereg_key, market, origin, kind, horizon, as_of) · (market, symbol, bar_at) | 소식 측정 태그 — 사전(서버가 새 제목을 같은 사전으로 분류) · 같은 종류 초과 반응 서술 · 종목 봉마다 선반영(`FC-REQ-028` FR-3, `DB-REQ-043` FR-4). 서버는 `v_news_kind_dict` · `v_news_reaction` · `v_news_pre_move` · 원천은 export 뷰 `public.v_kr_news_title_export` · `v_news_article_export` |
| `entity` · `relation` · `fact` · `cause_candidate` · `evidence` · `outcome` · `cause_explain_test` | id · (subject, predicate, object, valid_from) · (entity, attribute, valid_from, available_at) · (entity, trade_date, fingerprint, rank[, ord]) · (entity, trade_date, horizon) · (prereg_key, market, horizon, run_as_of) | 온톨로지 네 층 · 원인 설명 채점(`FC-REQ-022`, `DB-REQ-043` FR-15). 원천 `public.v_cause_snapshot_export`(서버 coach 원인 스냅샷). 서버 읽기 0 — as-of 함수 셋 |
| `personal_projection` · `personal_projection_score` | issuance_id · issuance_id | 개인 재무 구간 채점(`FC-REQ-024`) — 해시 · 날짜 · 판정만(금액 0), 원천 뷰에서 사라지면 지움. 서비스(savings · household)는 `v_personal_coverage` · `v_price_index`(ECOS 소비자물가)만 |
| `accumulation_band` | (asset, plan_week, prereg_key) | 밸류에이션 밴드 적립 — 자산(btc · kospi) × 이번 주 결정일 한 행: 지표 · 밴드 · 관문(52주 검산) · 화면 배수(관문 실패면 1.0) · 실패 사례 · 김프(`FC-REQ-029` · `band-accumulation@2`). 행마다 사전등록 밴드 표 `bands`. 서버 plan 은 `v_accumulation_band`(자산마다 최신) · `v_accumulation_band_week`(주별 — 지난 주 마감)만 — 원화 금액 0 |
| `ontology_quality_gate` | (checked_at, market) | O2 관문 — `ontology_quality` 회차마다 시장별 정밀도 · 재현율 · 통과(`FC-REQ-022` FR-11). 서버 에이전트 도구가 `f_agent_mentions_ok` 로 읽는다 — 계약 함수 · 뷰 `f_agent_neighbors` · `f_agent_documents` · `f_agent_recent_events` · `v_agent_event_reactions`(`FC-REQ-023` · `DB-REQ-045`) |
| (읽기만) `public.v_move_explanation_export` | — | 오늘 등락 한 줄(③) 시도 — 주인 서버 coach(`DB-REQ-041` FR-8). 주간 운영 리포트 `move-explain-*.md` 만 읽는다(`FC-REQ-027` FR-4~6, F016 단계 D) |
| ~~`v_entity_asof` · `v_neighbors`~~ → 함수 `f_fact_asof` · `f_relation_asof` · `f_neighbors`(2026-11-16 — 서버는 아직 안 읽음, `FC-REQ-022` FR-4 정정) · `v_forecast_card` · `v_realized_vol` · `v_market_signal` · `v_signal_reaction` · `v_market_regime` · `v_market_warning` · `v_event_card`(사건 종목 `event_symbol` — `DB-REQ-034`) · `v_upcoming_event` · `v_move_beta_export`(F016) | 뷰 | **서버가 읽는 계약** |

- 수치는 `numeric`(금액) · `double precision`(수익률 · 확률). 금액을 float 로 저장하지 않는다.
- 시각은 전부 `timestamptz`, UTC 저장. 표시 시간대는 서버 · 프론트 몫.
- 인덱스: 조회 경로(`symbol, as_of desc`)마다. 새 쿼리는 `EXPLAIN (ANALYZE, BUFFERS)` 를 체크리스트에(서버 `performance-database.md` §3 과 같은 기준).

## 4. 서버가 읽는 계약

`v_forecast_card` 는 화면 경로가 읽지 않는다 — 소비처(`GET /api/coach/forecast`)를 2026-11-12 삭제했다. **2026-11-18 에이전트 도구 `get_forecast_card` 가 측정 경로에서 다시 읽는다**(`SRV-REQ-059` — `renderable` 행만 · `horizon_weeks` · `p_up` · `q05` · `q95` · `direction_calls` · `direction_hits` · `always_up_rate` · `miss_count` · `model_version` · `as_of`). 아래는 옛 초안 모양이다.

```
symbol, horizon_weeks, as_of, model_version,
q10, q25, q50, q75, q90, p_up,
renderable, blocked_reason,
direction_hit_rate, coverage_80, pinball_vs_baseline, sample, ci_low, ci_high,
recent_misses jsonb   -- [{as_of, realized, q10, q90}] 최근 3건
drivers jsonb         -- 피처 중요도 상위 5
```

- 뷰 컬럼을 바꾸는 PR 은 `SRV-REQ-037` 과 **같은 PR** 이다(계약 변경 — `pr-convention.md` §5).
- **원화 금액은 뷰에 없다.** 보유 수량 × 가격은 서버가 계산한다(공통 수용 기준 3).

## 5. 보존

- `raw_record` 1년, `prediction` · `score` 영구(채점 근거), `job_run` · `ops_check` 90일(`ops_monitor` 가 지운다).
- 삭제 작업도 `jobs/` 의 작업이다(`--dry-run` 포함).
