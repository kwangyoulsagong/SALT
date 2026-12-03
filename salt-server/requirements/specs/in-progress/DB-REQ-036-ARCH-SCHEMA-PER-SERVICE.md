---
id: DB-REQ-036
area: db
kind: ARCH
title: "플랫폼 > 서비스별 스키마 · DB 계정 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

테이블 하나에 주인 하나가 되도록, 서비스별 스키마 9개와 서비스별 DB 계정의 구조를 정의한다. 테이블 주인 표(부록 A), 주인 경계를 넘는 참조 목록(부록 B), export 뷰, Prisma → Flyway 주인 이전 순서를 담는다.

지금은 `public` 하나에 Prisma 모델 41개, `forecast` 스키마(테이블 24 · 뷰 13)가 같은 DB 계정으로 섞여 있다. MSA(`ADR-006`)의 전제는 테이블 하나에 주인 하나다. 물리 DB 는 하나로 두고 스키마와 계정으로 먼저 가른다.

## Data Definition

### 스키마와 DB 계정 (FR-1)

| 항목 | 내용 |
|---|---|
| 스키마 9개 | `identity` · `savings` · `household` · `content` · `market` · `portfolio` · `coach` · `notification` · `forecast` |
| DB 계정 | 서비스마다 하나. 자기 스키마만 쓰고 다른 스키마 권한은 없다 |
| 정의 파일 | `salt-platform/db/roles.sql` — 스키마 9 + `ping`, 계정 `svc_<service>`, 스키마 주인은 서비스 계정, `REVOKE ALL FROM PUBLIC`. 아직 안 옮긴 서비스는 `NOLOGIN` |
| 되돌리기 | `salt-platform/db/roles-rollback.sql` — 빈 스키마만, `CASCADE` 없음, 기존 `forecast` 유지 |
| `ping` 스키마 | 플랫폼 점검용(`SRV-REQ-043` FR-13). 주인 표 밖 |
| `forecast` 스키마 | 이미 따로라 주인 표 밖(`salt-forecast` — `ADR-007`) |

### 테이블 주인 표 (FR-2)

- Prisma 모델 41개 전부에 주인을 붙인다. 주인 없는 테이블 0, 주인 둘 0.
- 동면 모듈(mission · dashboard · feed) 테이블은 "옮기지 않음"으로 표시한다.
- 자세한 표는 부록 A.

### 다른 스키마를 넘는 참조 (FR-3)

- 다른 스키마를 조인하는 쿼리 목록을 grep 근거로 만든다(부록 B).
- 각각 이벤트 · 프로젝션(`SRV-REQ-044`) 또는 export 뷰로 바꾼다. 이전 단계 S 번호를 붙인다.

### 주인 이전 순서 (FR-4)

- 경로가 Kotlin 으로 넘어가는 단계(S1~S6)에 그 테이블의 DDL 주인도 Prisma 에서 Flyway 로 옮긴다.
- 한 테이블이 두 도구의 마이그레이션에 동시에 있지 않다.

### Flyway baseline (FR-5)

- 이전 시점 Prisma 마이그레이션 마지막 상태를 `prisma migrate diff` 로 SQL 로 뽑아 서비스별 `V1__baseline.sql` 로 만든다.
- 아웃박스 · 멱등 · ShedLock 표 셋이 모든 서비스 스키마 공통이다. 형태는 `ping` 에서 확정했다.

### 스키마 이동 (FR-6)

| 항목 | 내용 |
|---|---|
| 방법 | `ALTER TABLE ... SET SCHEMA` 와 옛 이름 호환 뷰(1단계 동안) |
| 되돌리기 | 역방향 `SET SCHEMA` |

### export 뷰 (FR-7)

예측(forecast)은 이 뷰만 읽는다(`FC-REQ-025`).

| 뷰 | 설명 |
|---|---|
| `market.v_daily_close_export` | 일 종가 |
| `market.v_holidays_export` | 휴장일 |
| `market.v_kr_stock_master_export` | 국내 종목 마스터 |
| `coach.v_judgment_ledger_export` | 판정 원장 |
| `market.v_tracked_symbols_export` | 보유 ∪ 관심 국내 종목 코드. 사용자 열 0(부록 B9) |

### 판정 원장 불변 (FR-8)

- 판정 원장 불변 트리거(UPDATE 차단)는 스키마 이동 뒤에도 남는다.
- 이동 마이그레이션 테스트가 UPDATE 실패를 확인한다.

### 금액 열 (FR-9)

- 금액 열은 NUMERIC 정밀도 그대로다(Kotlin `BigDecimal`). 이동 중 타입 변경 0.

### 부록 A — 테이블 주인 표 (`salt-server/prisma/schema.prisma` 모델 41)

근거는 Express 코드의 Prisma 호출 위치(`prisma.<model>.` 를 컨텍스트별로 셈, 테스트 제외)와 `ADR-006` §1 서비스 표다. 한 줄에 주인 하나.

| 서비스(스키마) | 단계 | 모델(테이블) |
|---|---|---|
| `identity` | S3 | `User`(users) · `InviteCode`(invite_codes) · `InviteCodeAttempt`(invite_code_attempts) |
| `savings` | S1 | `Goal`(goals) · `SavingTransaction`(saving_transactions) |
| `notification` | S2 | `notification.notification` · `notification_pref`(Flyway). 옛 `InvestmentNotification` 표는 S2c(2026-11-06) 이동을 끝내고 drop |
| `portfolio` | S4 | `PortfolioTransaction`(portfolio_transactions) · `PortfolioHolding`(portfolio_holdings) · `PlanSettings`(plan_settings) · `WeeklyPlanExecution`(weekly_plan_executions) — 2026-11-19 F003 v2 `plan` 컨텍스트 |
| `market` | S5 | `InvestmentWatchlist`(investment_watchlist) · `NewsArticle`(news_articles) · `NewsBookmark`(news_bookmarks) · `MarketAsset`(market_assets) · `MarketSentiment`(market_sentiments) · `WhaleTransaction`(whale_transactions) · `PriceHistory`(price_history) · `TechnicalIndicator`(technical_indicators) · `KrStockMaster`(kr_stock_master) · `KrStockQuote`(kr_stock_quotes) · `KrIndexQuote`(kr_index_quotes) · `KrIndexTick`(kr_index_ticks) · `KrStockInvestorFlow`(kr_stock_investor_flows) · `ExternalApiToken`(external_api_tokens) · `MarketHoliday`(market_holidays) · F016 단계 A~C 표와 기사 본문: `kr_vi_event` · `kr_market_action` · `kr_news_title` · `kr_news_title_symbol` · `kr_sector_index_quote` · `kr_sector_index_daily` · `kr_flow_intraday` · `kr_index_name` · `news_article_body`(`DB-REQ-042`) · F017: `MarketUniverseSnapshot`(market_universe_snapshot) · `PriceFillMark`(price_fill_mark)(`DB-REQ-044`) |
| `coach` | S6 | `UserInvestmentProfile`(user_investment_profiles) · `TradePlan`(trade_plans) · `MonthlyReview`(monthly_reviews) · `DecisionOutcome`(decision_outcomes) · `CoachGenerationLog`(coach_generation_logs) · `LlmCallLog`(llm_call_logs) · `InvestmentInsight`(investment_insights) · `CoachRecommendationSnapshot`(coach_recommendation_snapshots) · `SymbolJudgmentSnapshot`(symbol_judgment_snapshots) · `JudgmentLedgerEntry`(judgment_ledger) · `GaugeTrackRecord`(gauge_track_records) · `ExplanationSnapshot`(explanation_snapshot — `DB-REQ-043` FR-1, 사용자 열 0, 남의 테이블 참조 0) |
| 옮기지 않음 — 동면 | — | `DailyMission`(daily_missions) · `UserMissionProgress`(user_mission_progress) · `UserAchievement`(user_achievements) · `PointTransaction`(point_transactions) — `modules/mission` · `modules/user` 의 포인트 · 업적(410) |
| 옮기지 않음 — 사용처 0 · 행 0(drop 후보) | S2 전 | `SentimentAlert`(sentiment_alerts) · `SmartMoneyAlert`(smart_money_alerts) · `ExecutionLog`(execution_logs) — 코드 호출 0, 로컬 DB 행 0(2026-11-03). `ExecutionLog`("투자 실행 기록")는 주문 코드 경로 0 원칙과도 맞지 않는다. drop 은 `DB-REQ-003` 과 같은 절차(덤프 · 원장 3종 행 수 대조)로 따로 한다 |

합계는 identity 3 · savings 2 · notification 1 · portfolio 4 · market 15 · coach 11 · 동면 4 · drop 후보 3 = 43 이다. 이중 주인 0.

### 부록 B — 주인 경계를 넘는 참조 (grep 근거)

지금은 전부 `public` 한 스키마라 "다른 스키마 조인"은 없다. 스키마를 가르는 순간 깨질 참조를 센다. 각 줄이 그 단계에서 무엇으로 바뀌는지 적는다.

| # | 참조 | 근거 | 바꾸는 방식 | 단계 |
|---|---|---|---|---|
| B1 | 모든 서비스 표 → `users.id` FK(`onDelete: Cascade`) — savings 2 · market 2 · portfolio 2 · notification 1 · coach 8 · drop 후보 3 · 동면 3(`daily_missions` 는 FK 없음) | `schema.prisma` `@relation(... references: [id])` | FK 를 끊고 `user_id` 는 그냥 열로 둔다. 탈퇴 연쇄 삭제는 `identity.UserDeletionRequested` 구독(`SRV-REQ-044` FR-4) | 각 서비스 이전 단계(S1 savings 부터) |
| B2 | `trade_plans` · `decision_outcomes` → `portfolio_transactions` FK | `schema.prisma` | coach 쪽 거래 프로젝션(`portfolio.TransactionRecorded`) | S4 · S6 |
| B3 | `modules/user` → `goal.count` · `savingTransaction` · `investmentWatchlist` · 포인트 · 업적 | `modules/user/user.service.ts` | 프로필 통계는 BFF 병렬 호출로(서버끼리 부르지 않는다) | S1 · S3 |
| B4 | `composition.ts:310` 온보딩 "목표 있음" → `goal.count` | `composition.ts` | `savings` 내부 REST(서비스 토큰) 또는 `savings.GoalCreated` 프로젝션 | S1 · S3 |
| B5 | 코치 워커 → `user.findMany`(사용자 목록) 3곳 | `workers/investment-insight.worker.ts` | coach 의 사용자 프로젝션(`identity.UserRegistered`). S3b 에서는 `users` 대신 거래 · 계획 · 결과가 있는 사람(`CoachedUsersAdapter`)으로 읽는다 | S6 |
| B6 | `modules/investment-insight`(coach) → `portfolioHolding` · `marketAsset` · `marketSentiment` · `priceHistory` · `technicalIndicator` | Prisma 호출 셈 | 보유는 프로젝션, 시장은 market 내부 REST · export 뷰 | S6 |
| B7 | `notification-cleanup.worker` → `investmentNotification` | `workers/` | notification 서비스 안으로(같은 주인) | S2 |
| B8 | 예측 → `public.price_history` · `market_holidays`(2) · `kr_stock_master`(+ `sector_mid_code`) · `judgment_ledger` · `kr_sector_index_daily`(F016 β 재료, `FC-REQ-027`) | `salt-forecast/src/salt_forecast/store/kr_stock.py` · `ops.py` | FR-7 export 뷰 4 | S5 · S6 |
| B9 | 예측 → `public.portfolio_holdings` ∪ `investment_watchlist`(국내 추적 종목 코드) | `store/kr_stock.py:108` | `market.v_tracked_symbols_export`(코드만, 사용자 0) 뷰 하나를 S5 에 더한다. 보유 쪽은 portfolio 주인이라 market 이 프로젝션으로 합친다 | S4 · S5 |
| B10 | 동면 모듈(`dashboard` · `feed` · `mission`) → 보유 · 인사이트 · 알림 · 사용자 | Prisma 호출 셈 | 옮기지 않음 — S7 에 410 을 BFF 로(`BFF-REQ-045` FR-8) 옮기며 코드째 삭제 | S7 |
| B11 | 예측 → `public.market_universe_snapshot`(그날 추적하던 종목 — 과거 검산 표본, `FC-REQ-028` FR-5) | `DB-REQ-044` FR-3 | export 뷰 `market.v_universe_snapshot_export`(사용자 열 0) | S5 |

- Express 쪽 raw SQL 로 남의 표를 읽는 곳은 0이다(같은 grep — `market` 이 자기 표끼리만 조인). 새로 늘리지 않는다(`msa-services.md` §5).
- 예측의 `public` 읽기를 늘릴 때는 export 뷰로만 더하고 FR-3 직접 읽기 목록은 늘리지 않는다. S5 에 market 스키마로 옮길 때 뷰 이름만 옮긴다. 지금까지 더한 뷰는 `v_kr_news_title_export` · `v_news_article_export` · `v_trade_check_ledger_export` · `v_judgment_outcome_export` · `v_cause_snapshot_export` · `v_extracted_fact_export` · `v_crypto_name_export` · `v_kr_investor_flow_export` · `v_kr_program_flow_export` 다.

### 계약 영향

| 대상 | 문서 |
|---|---|
| 서버 | `SRV-REQ-043`(플랫폼) · `SRV-REQ-049`(투자 이전) |
| 예측 | `FC-REQ-025` · `ADR-007` |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. FR 표와 부록을 `Data Definition` 소제목으로 풀었다
  - 수용 기준(이전 본문): 서비스 계정으로 다른 스키마 SELECT 가 권한 오류 — 완료(S0 `PlatformEndToEndTest` — `svc_ping` → `savings.probe` 42501 · `public` CREATE 42501, 2026-11-03). 주인 표에 41개 모델 전부 · 이중 주인 0 — 완료(부록 A). 판정 원장 UPDATE 가 이동 뒤에도 실패 — 미완. 스키마 이동 마이그레이션 왕복(이동 → 되돌림) 테스트 통과 — 미완
  - 정정(2026-11-03): Prisma 모델 수를 42개에서 41개로 고쳤다(10-30 `AIAnalysis*` 2 drop · 11-02 `KrIndexTick` 1 추가). notification 행의 옛 `InvestmentNotification` 이동 방식은 S2c 에서 `notification.notification` 으로 끝냈다(원래는 테이블 이름이 모델 이름 그대로인 `InvestmentNotification` 을 이동 때 `notifications` 로 바꿀지 S2 에서 정하기로 했었다)
  - 추가(2026-11-03): FR-7 `market.v_tracked_symbols_export`(부록 B9)
- **2026-11-26**: S4a(2026-11-26) — 부록 portfolio: `plan_settings` · `weekly_plan_executions` 주인 Prisma → Flyway `portfolio.V1__baseline`(열 · 제약 · 등급 주석 같음, 시각 열 timestamptz). FR-1 `svc_portfolio` 로그인(`roles.sql` · 로컬 운영 DB 적용) · 예측 뷰 둘 SELECT 는 Prisma `20261126100000`(forecast DDL 주인). 가져오기 `db/portfolio-plan-import.sql`(대조 · 멱등) · 되돌리기 SQL. 옛 표 drop `20261126100100` 은 승인 대기. FR-3 교차 조인 무증가. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-19**: F003 v2 순서 2(`feat/f003-v2-s2-plan-server`) — 부록 주인 표 portfolio 에 `plan_settings` · `weekly_plan_executions`(`plan` 컨텍스트 = portfolio 서비스, `ADR-006` §1). 사용자 FK 없음 · 교차 스키마 조인 0(예측은 뷰로만). 루트 `F003-v2-s2-plan-server-slice.md`
- **2026-11-18**: F006 포지션 2단계 짝(`feat/f006-position-trades`, 파일만 걸침) — `salt-server/src/portfolio/application/api/index.ts` — 유스케이스 하나(`previewTransaction`) · 의존 하나(`ledger`). 교차 스키마 조인 0 · 테이블 주인 무변경
- **2026-11-18**: F006 포지션 1단계 짝(`feat/f006-position-overview`) — 이 REQ 머리의 `salt-server/src/portfolio/application/api/index.ts` 에 포지션 유스케이스 둘 · 의존 셋(일봉 · 뉴스 감성 · 설정)을 조립에 더했다 — 다른 스키마 조인 0(공개 API 로만). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-16**: F017 v4 순서 5b-3 짝 — 수급 export 뷰 둘(`v_kr_investor_flow_export` · `v_kr_program_flow_export`, 주인 market). FR-3 직접 읽기 목록 무증가
- **2026-11-16**: F017 v4 순서 5b-2 짝 — 예측이 새로 읽는 서버 표는 **export 뷰로만**: `public.v_extracted_fact_export`(coach `extracted_fact`) · `v_crypto_name_export`(market `market_assets` 이름 열만). FR-3 직접 읽기 목록 무증가
- **2026-11-16**: F017 v4 순서 5 짝(루트 `requirements/specs/in-progress/F017-v4-stage5-ontology-slice.md`) — 예측 `store/ontology.py` 가 `public.kr_stock_master` 를 읽는다: **부록 B8 에 이미 있는 표**(새 직접 읽기 0). 원인 스냅샷은 새 export 뷰 `public.v_cause_snapshot_export`(사용자 열 0)로만 — FR-3 목록 무증가
- **2026-11-12**: 서버 S3b — B1 FK 끊기 · 옛 사용자 표 drop 로컬 운영 적용(사용자 승인). Express 표의 user_id 는 FK 없는 열
- **2026-11-12**: 서버 S3b(`MONEY-S3b-identity-accounts`): 부록 A identity 행 셋 이동(Flyway V2) · 부록 B1 — Express 표 18개의 `users` FK 끊기 마이그레이션(`20261112130000_drop_user_fks`, 적용 승인 대기) · B5 — 코치 사용자 목록은 `users` 가 아니라 거래 · 계획 · 결과가 있는 사람(`CoachedUsersAdapter`, 프로젝션은 S6)
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — 예측의 public 읽기를 export 뷰 둘로 더했다(`v_kr_news_title_export` · `v_news_article_export`) — FR-3 직접 읽기 목록은 늘리지 않음. S5 에 market 스키마로 옮길 때 이 뷰 이름만 옮긴다
- **2026-11-11**: `feat/f017-s5-short-direction`: 마이그레이션 `20261111170000_short_horizon` — 새 표 `forecast.short_horizon_test` · `short_horizon_prediction` · `short_horizon_outcome` 주인 forecast, 서버 coach 는 뷰 `v_short_horizon_cell` · `v_short_horizon_card` SELECT 만. 예측의 `public` 직접 읽기 0 추가(재료는 forecast 가 받은 업비트 1시간봉 · 이미 옮긴 국내 일봉) — FR-3 목록 그대로. 주인 REQ `DB-REQ-043` FR-2
- **2026-11-11**: `feat/f017-s4-grade`: 마이그레이션 `20261111160000_judgment_tier` 가 export 뷰 `public.v_judgment_outcome_export`(채점된 판단만 · 사용자 열 0)를 더해 예측이 판단 원장을 뷰로 읽는다 — FR-3 직접 읽기 목록은 늘리지 않았다. 새 표 `forecast.judgment_tier` 주인 forecast. 주인 REQ `DB-REQ-043` FR-6
- **2026-11-11**: 부록 A coach 행에 `ExplanationSnapshot` 추가(F017 v2 단계 3, `feat/f017-s3-explain-always`) — 주인 coach · 다른 스키마 조인 0(부록 B 변화 없음)
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: 마이그레이션 `20261111140000_trade_check_export_and_outcome` 이 export 뷰 `public.v_trade_check_ledger_export` 를 더해 예측이 점검 원장을 뷰로 읽는다 — FR-3 직접 읽기 목록은 늘리지 않았다. 주인 REQ 는 `DB-REQ-043` · 서버 `SRV-REQ-053` · 예측 `FC-REQ-028`
- **2026-11-11**: `feat/f017-s1c-collection`: 부록 A market 행에 `market_universe_snapshot` · `price_fill_mark` · 부록 B11(예측 스냅샷 읽기 — S5 export 뷰)
- **2026-11-11**: 부록 A market 행에 `market_universe_snapshot` · `price_fill_mark`(`DB-REQ-044`, F017 단계 1c) · 부록 B 에 B11(예측의 스냅샷 읽기 — S5 export 뷰)
- **2026-11-09**: 부록 A `market` 행에 F016 국내 표 여덟 · `news_article_body` 더함 — 단계 A~C 가 표를 만들고 주인 표에 안 적었다(기사 본문 확인 2회차에서 발견)
- **2026-11-09**: 부록 B8 에 예측 읽기 하나 더 — `kr_sector_index_daily`(지수 · 업종 일별) · 마스터 중분류 칸(F016 단계 C). S5 export 뷰 목록에 같이
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): FR-1 — identity 가 플랫폼에서 로그인(`svc_identity` · `roles.sql` · Compose · 로컬 운영 DB 관리자 적용 2026-11-06). 권한 검사 표본 `identity.probe` → `portfolio.probe`. identity 스키마 표 = `user_domain_pref`(+ 공통 셋) — 부록 A 의 `users` · `invite_codes` · `invite_code_attempts` 이동은 S3b `fc0207cb`
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): 부록 notification 행 — `InvestmentNotification` → Kotlin `notification.notification`(가져오기 1행 대조 · drop) · B7 정리 워커 notification 안으로 · `svc_notification` · `svc_coach`(아웃박스만) 로그인. 테스트 Postgres 연결 상한 300
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: content 스키마가 플랫폼에서 태어나 `svc_content` 로그인을 연다(`roles.sql` · `init.sh` · Compose · 로컬 운영 DB 관리자 적용). 권한 검사 표본을 `content.probe` → `identity.probe`(content 는 Flyway 가 쓴다). Flyway V1 = 공통 세 표 + 글 · 파라미터 · 트리거 · 닫기 · 신호
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — `svc_household` 로그인을 연다(`db/roles.sql` · `init.sh` · compose — `63146ddf`). **로컬 운영 DB 적용 2026-11-04**(ALTER ROLE · 비밀 `salt-platform/.env` `LOCAL_DB_HOUSEHOLD_PASSWORD`) · household 스키마 표 4 + Flyway 이력
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`e83f7f80`): S1 첫 표 이동 — `roles.sql` `svc_savings` 로그인(로컬 운영 DB 적용, 비밀 `LOCAL_DB_SAVINGS_PASSWORD`) · Flyway V1 savings(업무 3 + 공용 3) · 권한 테스트 표 `savings.probe` → `household.probe` · 옛 `public.goals` · `saving_transactions` 가져오기 SQL. public 원본 · Prisma 모델 삭제는 옛 Express 삭제와 같이
- **2026-11-03**: 커밋 대조 — `fafb6a0d`(roles.sql · ping V1) · `405e5683`(되돌리기 · outbox seq · dead_at) · `b308718e`(부록 A · B) · `5281928e`(운영 DB 적용 기록). 수용 기준 2/4(남은 둘은 표 이동 S1~) — in-progress
- **2026-11-03**: FR-1 로컬 운영 DB **적용 2026-11-03**(사용자 "너가 다해줘") — 롤 덤프 백업 뒤 `roles.sql`: 서비스 스키마 9 + `ping` · 계정 10(`svc_ping` 만 로그인) · `forecast` 주인 postgres 그대로 · `public` 42 표 그대로 · `svc_ping` 의 `public.users` 읽기 권한 오류 · 서버 · BFF 200 · Prisma 상태 일치
- **2026-11-03**: 되돌리기 `salt-platform/db/roles-rollback.sql`(빈 스키마만 · CASCADE 없음 · 기존 `forecast` 유지) — 버리는 Postgres 14 에서 적용 2회 · 되돌림 왕복 확인. **로컬 운영 DB 적용은 권한 확인에서 막혀 사용자 실행으로**(루트 체크리스트 §4 명령)
- **2026-11-03**: **S0**(`feat/srv-req-043-s0-platform`, 루트 `MONEY-S0-platform-slice.md`) — to-do → in-progress. FR-1 첫 판: `salt-platform/db/roles.sql`(스키마 9 + `ping`, 계정 `svc_<service>` · 스키마 주인 = 서비스 계정 · `REVOKE ALL FROM PUBLIC` · 아직 안 옮긴 서비스는 NOLOGIN) — Compose · Testcontainers 에서 실측, **로컬 운영 DB 에는 아직 안 돌림**(S1). FR-2 부록 A(41 — 42 정정) · FR-3 부록 B(10줄, 예측 추적 종목 읽기 B9 는 FR-7 에 뷰가 없던 빈칸). FR-5 서비스별 `V1__baseline.sql` 은 `ping` 에서 형태 확정(아웃박스 · 멱등 · ShedLock 표 셋이 모든 서비스 스키마 공통). FR-4 · 6 · 8 · 9 와 나머지 FR-7 은 각 이전 단계
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): FR-2 주인 표 대상 모델 42 → **43** — `KrIndexTick`(`kr_index_ticks`, 주인 `market`). `KrIndexQuote` 열 3 추가(주인 그대로)
- **2026-10-30**: 신규(to-do)
