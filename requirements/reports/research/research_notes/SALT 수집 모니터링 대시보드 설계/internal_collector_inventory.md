# SALT 내부 수집기 · 백필 전체 목록과 지금 잴 수 있는 건강 신호 (2026-12-02 14:40 KST 기준)

> 조사 방법: 레포 코드 읽기 + 로컬 DB `salt_db` SELECT(문 시간 상한 5초, `price_history`는 종목별 LATERAL 인덱스 조회만) + `~/Library/Logs/salt-*.log` 읽기. 파일과 DB는 하나도 바꾸지 않았다.
> 출처 표기: `[파일:줄]`은 레포 루트 `/Users/sagong-kwangyoul/Desktop/SALT` 기준 경로다. `[DB 12-02 14:39]`는 이번 조사에서 직접 돌린 SELECT 결과, `[로그 …]`는 그 로그 파일을 직접 읽은 결과다.

---

## 1. 수집기 전체 목록 — 어느 프로세스가, 어디서, 얼마나 자주, 어느 표에 쓰나 (실시간 · 백필)

### Takeaway
데이터를 모으는 프로세스는 다섯 벌이다. ① `salt-server`(launchd `com.salt.server`, :4000) 안의 node-cron 작업: 코인 8개 + 국내(KIS) 24개 + 코치/LLM 몇 개. ② 뉴스 워커(`com.salt.news`): 영문/한글 RSS · 구글 뉴스 · 매체 RSS 본문 · DART. ③ BFF 시세 워커(`com.salt.bff-worker`): 업비트 WS를 받아 관심 목록 · 보유 가격만 쓴다. ④ 예측 배치 넷(`forecast-daily` 매시 / `forecast-live` 매시 2분 / `forecast-intraday` 5분 / `forecast-backfill` 매시): 업비트 · 바이낸스 · FRED 등을 받아 `forecast.*`에 쓴다. ⑤ `salt-platform`(Kotlin, :4010)에는 외부 데이터 수집기가 없다. 백필은 9종(OPS-006 표의 B1~B9)이고, 그중 국내 전 종목 일봉 5년(B3)과 국내 5분봉 큰 백필(B4)은 진행 상황을 **로그로만** 알 수 있다.

### Cited Findings

**프로세스 · launchd 라벨 · 포트 (ops/salt.sh 이름 표)**
- 이름 → 라벨: server `com.salt.server` · platform `com.salt.platform` · news `com.salt.news` · bff-rest `com.salt.bff-rest` · bff-ws `com.salt.bff-ws` · bff-worker `com.salt.bff-worker` · forecast `com.salt.forecast-daily` · forecast-live · forecast-intraday · forecast-backfill — [ops/salt.sh:48-58](ops/salt.sh)
- 포트: server 4000 · platform 4010 · bff-rest 4001 · bff-ws 4002 · web 3100 · web-investment 3002 · web-savings 3003 · web-household 3004 · web-tips 3005 · web-mobile 3006. news · bff-worker · forecast*는 포트 없음 — [ops/salt.sh:53](ops/salt.sh)
- 헬스 주소는 셋뿐이다: `http://localhost:4000/health` · `http://localhost:4010/actuator/health` · `http://localhost:4001/health` — [ops/salt.sh:54](ops/salt.sh)
- 예측 배치 실행 주기(launchd): forecast는 `StartInterval 3600`, forecast-live는 `StartCalendarInterval Minute=2`(정각 기준 매시 2분), forecast-intraday는 `StartInterval 300`, forecast-backfill은 `StartInterval 3600`. 나머지는 `KeepAlive` + `ThrottleInterval 30` — [ops/salt.sh write_plist() 약 76-99행](ops/salt.sh)
- 예측 배치는 개발 트리가 아니라 `~/.salt-run`(머지된 main 고정 실행 트리)에서 돈다 — [ops/salt.sh:32-35](ops/salt.sh), `OPS-005`
- 서버 · 뉴스 · BFF의 stdout/stderr는 `rotatelogs -n 5 … 20M`을 거쳐 `~/Library/Logs/<이름>.log`에 쓰인다 — [ops/lib-run.sh:43-48](ops/lib-run.sh)
- `launchctl list` 실측(12-02 14:4x): server · platform · news · bff-rest · bff-ws · bff-worker는 PID가 있다. forecast-daily/live/intraday/backfill은 `-`(주기 실행이라 정상), 종료 코드 0 — [실측 `launchctl list | grep com.salt`]

**A. salt-server 코인(`market`) 작업 — `src/workers/market.worker.ts`** (cron 표현식에 timezone 없음 → 서버 TZ = 맥 로컬 KST)

| 작업 이름 | cron | 부팅 실행 | catchUp | 원천 | 쓰는 표 | 종류 |
|---|---|---|---|---|---|---|
| market-sync | `0 */6 * * *` | ○ | – | 업비트 마켓 목록 | market_assets | 실시간(목록) |
| market-price-update | `* * * * *` | ○ | – | 업비트 시세 | market_assets.price_updated_at (`market_assets`의 유일한 정기 쓰기) | 실시간 |
| price-history-collect | `*/5 * * * *` | ○ | – | 업비트 캔들 | price_history(crypto 5m/1h/1d), price_fill_mark | 실시간 |
| price-history-purge | `37 * * * *` | – | ○ | – | price_history(보관 기한 지우기) | 정리 |
| price-history-catchup | `2-59/5 * * * *` | – | – (깸 구독 있음) | 업비트 캔들 | price_history 5m, price_fill_mark | **따라잡기(백필 성격)** |
| universe-snapshot | `10 0 * * *` | ○ | ○ | DB | market_universe_snapshot | 일별 스냅샷 |
| whale-trades-collect | `*/5 * * * *` | ○ | – | 업비트 체결 | whale_transactions | 실시간 |
| technical-indicators | `*/2 * * * *` | ○ | – | DB(봉) | technical_indicators | 파생 |
- 출처 — [salt-server/src/workers/market.worker.ts:37-92](salt-server/src/workers/market.worker.ts). 부팅 실행은 `runAtBootInOrder`로 락을 잡고 하나씩, 가격 → 봉 → 지표 순서 — [같은 파일:103-105]. 깸 구독: price-history-catchup · universe-snapshot — [같은 파일:109-110]
- 일봉 백필 `BackfillDailyHistory`(로그 `🗂️ 일봉 백필:`)가 있다 — [salt-server/src/market/application/SyncMarketData.ts:288-340]

**B. salt-server 국내 주식(KIS) 작업 — `src/workers/kr-stock.worker.ts`** (`timezone: Asia/Seoul`, KIS 키가 없으면 하나도 등록하지 않음 — 54행). 12-02 13:54 부팅 로그 `🇰🇷 국내 주식 워커 등록 (24)` [로그 salt-server.log.1]

| 작업 | cron(KST) | catchUp | 쓰는 표(추정 포함) | 종류 |
|---|---|---|---|---|
| kr-master-sync | `30 7 * * *` | ○ | kr_stock_master(synced_at) | 일별 |
| kr-logo-resolve | `50 7 * * *` | ○ | kr_stock_master(logo_checked_at) | 일별 |
| kr-calendar-sync | `10 9 * * 1-5` | ○ | market_holidays | 일별 |
| kr-daily-candles | `45 15 * * 1-5` | ○ | price_history(kr 1d, 유니버스) | 일별 |
| kr-full-daily-candles(-after-close / 무접미 / -weekend) | `15 16 * * 1-5` · `0 18 * * 1-5` · `0 8 * * 0,6` + 부팅 + 깸 | – | price_history(kr 1d, 상장 보통주 전 종목 5년) | **백필 B3** |
| kr-minute-bars | `40 15,20 * * 1-5` | ○ | price_history(kr 5m, 오늘 덮어쓰기 + 빈 날, 회차 1,200 호출 상한) | 보정/백필 |
| kr-minute-backfill(-after-close) | `20 16 * * 1-5` · `0 22 * * *` + 부팅 + 깸 | – | price_history(kr 5m 1년, 회차 2만 호출) | **백필 B4** |
| kr-slotless-minute-bars | `*/10 9-15 * * 1-5` | – | price_history(kr 5m, 실시간 슬롯 밖 종목) | 실시간 |
| kr-universe-joiners | `7-59/15 * * * *` + 깸 | – | price_history(새로 들어온 종목 즉시 백필) | 백필(작음) |
| kr-quote-poll(→ 보유 평가 → 지수 → 서킷브레이커 추정 → VI → [시간외]) | `* * * * *` | – | kr_stock_quotes, kr_index_quotes, kr_index_ticks, kr_market_action, kr_vi_event, (시간외는 `KIS_AFTER_HOURS_ENABLED`일 때만) | 실시간 |
| kr-investor-flows | `40 18,21 * * 1-5` | ○ | kr_stock_investor_flows | 일별 |
| kr-realtime | `* * * * *` | – | KIS WS 08:30~16:00 개장일 연결 · 끊기 → kr_stock_quotes | 실시간 |
| kr-sector-indices / -close | `15,45 9-15 * * 1-5` · `55 15 * * 1-5`(catchUp) | 종가만 ○ | kr_sector_index_quote | 실시간 |
| kr-program-flows | `3-59/10 * * * 1-5` | – | kr_flow_intraday | 실시간(장중) |
| kr-news-titles | `* * * * *`(유스케이스가 07~20시 2분 · 그 밖 30분으로 거름) | – | kr_news_title, kr_news_title_symbol, kr_news_title_gap(구멍 기록) | 실시간 |
| kr-news-backfill | `30 * * * * *`(매분 30초): 먼저 구멍 메우기, 구멍이 남으면 1년 백필 건너뜀 | – | kr_news_title(가장 이른 published_at이 위치), kr_news_title_gap | **백필 B1 · B2** |
| kr-move-sources-prune | `55 15 * * 1-5` | ○ | 제목 · 장중 수급 · VI 지우기 | 정리 |
| kr-index-daily | `5 16 * * 1-5` | ○ | kr_sector_index_daily | 일별 |
| kr-index-ticks-prune | `50 15 * * 1-5` | – | kr_index_ticks 정리 | 정리 |
| kr-provider-metrics | `*/10 * * * *` | – | **로그만**(`📊 KIS 10분`) | 계측 |
- 출처 — [salt-server/src/workers/kr-stock.worker.ts:15-33(머리 표), 60-131(등록), 138-141(큰 백필 띄우기), 147-179(부팅 순서), 182-189(깸 구독)](salt-server/src/workers/kr-stock.worker.ts)
- 큰 백필 불변식: 전 종목 일봉 · 5분봉 큰 백필은 **개장일 08:30~16:00 KST에는 KIS를 부르지 않는다**(`krBackfillWindow`). 맥은 평일 ~09:00–19:00에만 켜져 있어서 16:15 · 16:20에 시작한다 — [kr-stock.worker.ts:37-44], [salt-server/src/market/domain/KrStock.ts:550]
- KIS 한도는 페이서 하나를 나눠 쓴다. 우선순위: 오늘 일봉 · 분봉 3, 투자자 · 시황 제목 4, 전 종목 일봉 5, 유니버스 5분봉 1년 6. 나이 들이기(aging)가 있어 굶지 않는다 — [kr-stock.worker.ts:40-44]
- 국내 제목 백필 쪽 수: 평일 08:30~16:00에는 회차당 2쪽, 그 밖에는 30쪽. 목표 365일. 신선도는 "게시 뒤 1일 안에 받은 행"만 센다(`KR_NEWS_LIVE_LAG_MS = 86,400,000`, 창 8일) — [salt-server/src/market/domain/KrMoveSources.ts:95-110]
- 쪽 넘김에 `000000`을 보내면 원천이 그날 저녁으로 되돌아가 1년 백필이 11-20 ~ 12-02 동안 10-28에서 헛돌았다(SRV-REQ-065에서 고침) — [KrMoveSources.ts:73-84]

**C. salt-server 코치 · LLM · 측정 작업 (수집에 딸린 것)**
| 작업 | cron | 쓰는 곳 |
|---|---|---|
| coach-triad-gaps | `*/10 * * * *` | **로그만** `🧩 3종 결함 10분:` — [salt-server/src/app.ts startWorkers](salt-server/src/app.ts), [salt-server/src/coach/application/ReportTriadGaps.ts:16] |
| Investment insight(6단계 + 사용자별) | node-cron `*/10 * * * *` + 부팅 | investment_insights, symbol_judgment_snapshots, judgment_ledger 등 — [salt-server/src/workers/investment-insight.worker.ts:31,190-286] |
| explanation-snapshots(해설 → 오늘 등락 한 줄 → 사실 추출, LLM) | `5-59/10 * * * *` + 부팅 | explanation_snapshot, move_explanation, extracted_fact, llm_call_logs — [같은 파일:39-57] |
| panel-cell-check | `30 12,16 * * *` KST, catchUp | panel_cell_check — [같은 파일:62-68] |
| move-cause-snapshot | `40 8,16 * * *` KST, catchUp | cause_snapshot — [같은 파일:72-77] |
| gauge-track-records | `20 0 * * *` + 부팅 | gauge_track_records — [같은 파일:79-86] |
| coach-trade-decisions | `35 */6 * * *` + 부팅 | decision_outcomes — [같은 파일:91-115] |
| coach-monthly-reviews | `40 6 * * *` + 부팅 | monthly_reviews — [같은 파일:121-143] |
| forecast-runner | `5 * * * *` + 부팅. `salt-forecast/ops/daily.sh`를 자식으로 띄움(`FORECAST_RUNNER_ENABLED`일 때). 로그는 `salt-forecast/ops/daily.log` | — [salt-server/src/workers/forecast-runner.worker.ts:27-57] |

**D. 뉴스 워커 — `salt-server/src/workers/news-crawler.worker.ts`** (launchd `com.salt.news`, `ops/run-news.sh`가 tsx로 실행, setInterval 기반)
- crawlNews: 기동 시 1회 + `setInterval` 1시간 + 깸. 원천: 영문 RSS(EnglishNewsFeed) + 한글 구글 뉴스 RSS 검색(`GoogleNews(키워드)`) + 네이버 뉴스 검색 → `news_articles`. 회차 전에 빈 날 판정을 하고, 빈 날이 있으면 뒤에서 메운다(최대 150요청) — [news-crawler.worker.ts:31-79], [salt-server/src/news/infrastructure/KoreanNewsFeed.ts:31,62,92-101], [salt-server/src/composition.ts:135,143]
- collectAiBodies 회차(5분, `AI_BODY_INTERVAL_MS`) + 깸. 순서: ① DART 공시(`collectDartDisclosures` → dart_filing · dart_backfill · news_ai_body via='dart') ② DART 실적(`collectDartEarnings` → dart_earnings_filing · dart_earnings_sync) ③ 깨진 DART 본문 다시 받기 ④ 매체 RSS 본문(`collectAiBodies` → news_rss_item · news_feed_state · news_ai_body) — [news-crawler.worker.ts:20,41-47,81-110]
- 원천 URL(코드에 박힌 것): `opendart.fss.or.kr/api`, `news.google.com/rss/search`, `naverapihub.apigw.ntruss.com/search/v1/news`, 매체 RSS(fnnews · hankyung · mt · etoday · newspim · infostockdaily · tokenpost · coindesk · cryptoslate 등) — [salt-server/src/news/infrastructure/*](salt-server/src/news/infrastructure)

**E. BFF 시세 워커 — `bff/src/workers/price-updater.worker.ts`** (launchd `com.salt.bff-worker`, `bff/ops/run.sh worker`)
- 업비트 WS 구독(10초마다 구독 목록 = 화면 구독 ∪ 서버 관심 목록 ∪ 서버 마켓 전체) → 5초마다 서버 API로 관심 목록 가격 · 보유 평가 가격을 반영. DB에 직접 쓰지 않고 서버 HTTP를 거친다. `market_assets`는 쓰지 않는다 — [bff/src/workers/price-updater.worker.ts:11-26,62-117], [salt-server/src/workers/market.worker.ts:44-45]
- 정상 회차 로그는 `logger.debug`라 남지 않는다. 남는 것은 실패(`관심 목록 시세 반영 실패` · `보유 평가 시세 반영 실패`)와 `Added N new symbols`뿐 — [price-updater.worker.ts:72,108-117]
- bff-ws의 `kr-stream.manager`는 서버 `/market/kr/stream` SSE를 화면에 중계만 한다(수집 아님) — [bff/src/websocket/managers/kr-stream.manager.ts:69]

**F. 예측 배치 — `salt-forecast/ops/*.sh`, 작업 `salt-forecast/src/salt_forecast/jobs/*`**
- `daily.sh`(매시 호출, 20시간 게이트): 매시 `news`(0.75시간 게이트, 원천 news_rss · 네이버 뉴스 → forecast.news_item · news_score)와 `ops_monitor`. 하루 1회 단계: `ingest_prices ingest_market backfill_whale daily ingest_kr_stock kr_daily kr_volatility base_rate trade_check_score judgment_tier news_reaction event_window move_news vol_range ontology_build cause_explain events signals volatility market_regime move_beta target_weight_live personal_scoring accumulation_band`. 주 1회(156시간): rule_ic · trade_check_report · move_explanation_report · ontology_quality. 끝에 `ingest_kr_minutes --days 400` + `base_rate_intraday stats` + `short_direction test` — [salt-forecast/ops/daily.sh:40 외](salt-forecast/ops/daily.sh)
- `live.sh`(매시 2분): `ingest_prices --interval 1h --days 0.25`(업비트 1시간봉) → (공개된 새 국내 일봉이면) `ingest_kr_stock` → `short_direction live` → `short_direction replay` → `sync-run.sh`(실행 트리를 origin/main으로) — [salt-forecast/ops/live.sh](salt-forecast/ops/live.sh)
- `intraday.sh`(5분): `ingest_prices --interval 5m --days 0.05`(업비트 5분봉, 락 이름 `ingest_prices_5m`) → `ingest_kr_minutes`(서버 5분봉 → forecast.price_bar kis 5m, 최근 3일 겹침) → `base_rate_intraday live` — [salt-forecast/ops/intraday.sh](salt-forecast/ops/intraday.sh)
- `backfill.sh`(매시): ① 업비트 5분봉 `--since 2024-11-01`(B6) ② `move_news --no-report` 늦은 사건 ③ 국내 백테스트 게이트(B7). 서버 로그 `전 종목 일봉:` 마지막 줄이 `남음 0`이고 `멈춤`이 없어야 열리며, `psql salt_db … count(distinct symbol) from price_history … '1d'` ≥ 2000과 `kr-backtest-done.sql` = 0도 조건 ④ 판단 과거 검산 7일마다(B8, `signal-skill-stale.sql`) — [salt-forecast/ops/backfill.sh](salt-forecast/ops/backfill.sh)
- `ingest_market` 원천: 바이낸스(미결제약정 · 펀딩비 · 현물 일봉) · DefiLlama · ECB · FRED · Deribit DVOL · 업비트 거래 유의 · Coin Metrics · CoinGecko(+ ECOS · 공포탐욕). 키가 없으면 건너뛰고 source_status에 남긴다 — [salt-forecast/src/salt_forecast/jobs/ingest_market.py:1-6, import 줄]
- `backfill_whale`: 바이낸스 aggTrades 일 덤프(binance_vision) → forecast.series_point. 최신부터 거꾸로, 기본 1년, 이미 있는 (종목, 날)은 건너뜀(B9) — [jobs/backfill_whale.py:1-4]
- `ingest_kr_stock`: public.price_history(kr 1d) → forecast.price_bar source=kis. 매번 전부(약 286만 행, 81초) — [jobs/ingest_kr_stock.py:1-6]
- `ingest_search`(네이버 데이터랩)는 꺼져 있다("근거 없음으로 껐다") — [salt-forecast/ops/daily.sh 주석], job_run 마지막 11-16 [DB 12-02 14:39]
- 예측 원천 URL(코드): cointelegraph · cryptoslate · coindesk RSS, news.google.com, naverapihub, mods.go.kr, bok.or.kr, federalreserve.gov — [salt-forecast/src/salt_forecast/ingest/*](salt-forecast/src/salt_forecast/ingest)

**G. salt-platform(Kotlin)** — `@Scheduled`가 있는 곳은 OutboxRelay(500ms) · 알림 정리(매시) · 푸시(10s) · 콘텐츠 유효성(매시 :15) · 가계부 반복 거래(매시 :05)뿐이다. 외부 시세 · 뉴스 수집기는 없다 — [salt-platform/support/messaging/.../OutboxRelay.kt:47], [salt-platform/services/notification/api/.../NotificationListeners.kt:70], [.../PushController.kt:70], [salt-platform/services/content/api/.../ContentListeners.kt:103], [salt-platform/services/household/api/.../RecurringWorker.kt:19]

**백필 목록(OPS-006 정의 B1~B9)** — B1 국내 제목 1년 · B2 국내 제목 구멍 · B3 국내 전 종목 일봉 5년 · B4 국내 5분봉 큰 백필 · 따라잡기 · B5 DART 공시 1년(종목별, dart_backfill) · B6 업비트 5분봉 2024-11~ · B7 국내 백테스트(한 번) · B8 판단 과거 검산(7일마다) · B9 대형 체결 이력 — [requirements/specs/to-do/OPS-006-backfill-monitor-app.md:27-39]. 이 목록에는 코인 쪽 `price-history-catchup`(5분봉 따라잡기)과 `kr-universe-joiners`가 B4에 묶여 있거나 따로 없다.

### Inferences
- 대시보드 "한 줄 = 수집기"로 나누면 실시간 약 25줄(코인 6 · 국내 13 · 뉴스 5 · BFF 1)과 백필 9줄(B1~B9)에, 예측 배치 넷(daily/live/intraday/backfill)을 각각 job_run으로 묶은 줄이 더해진다.
- `price-history-catchup`(코인 5분봉 따라잡기)과 `kr-universe-joiners`는 OPS-006 표에 따로 없다. 코인 따라잡기는 `price_fill_mark`로 DB에서 잴 수 있으니 별도 줄로 두는 것이 낫다.
- `market_sentiments`는 11-16 12:01 뒤로 갱신이 없다. 지금 정기 작업에 이 표를 쓰는 곳은 찾지 못했다(요청 경로에서 부를 가능성이 있다). 수집기 목록에서는 빼거나 "폐기 후보"로 표시하는 편이 안전하다.

### Gaps
- `kr-realtime` WS 연결 상태(연결 수 · 끊김 횟수)는 DB에도 로그 요약에도 없다. 실시간 종목의 `kr_stock_quotes.price_updated_at`으로 간접 측정하는 수밖에 없다.
- BFF 시세 워커는 정상 회차 로그가 debug라 "돌고 있다"는 신호가 없다. `investment_watchlist` · `portfolio_holdings`의 가격 갱신 시각 열이 있는지는 확인하지 않았다.
- 영문 RSS 피드 목록(EnglishNewsFeed)의 개별 URL은 일부만 확인했다.

---

## 2. 수집기별 건강 신호 — 신선도 열 · 볼륨 · 구멍 표 · 실패 · 한도 · 로그 줄 · 기존 점검 SQL

### Takeaway
DB에서 잴 수 있는 것: 거의 모든 실시간 수집의 **신선도 열**, 코인 5분봉 **구멍**(`price_fill_mark.filled_through`), 국내 제목 **구멍 표**(`kr_news_title_gap`), DART 백필 **완료 표**(`dart_backfill`), 예측 배치 **작업 기록**(`forecast.job_run` · `source_status` · `ops_check`), LLM **호출 기록**(`llm_call_logs`). **로그로만** 알 수 있는 것: KIS 한도(10분 요약), 3종 결함, 수면/깸, 국내 전 종목 일봉 · 5분봉 큰 백필 · 코인 5분봉 따라잡기의 회차 요약(대상/끝/남음), 스케줄 중복 건너뜀 · 실패. 점검 쿼리는 이미 넷 있다: `ops/salt.sh latest()`, `ops/collection-status.sql`, `ops/panel-cells.sql`, `ops/ai-body-coverage.sql`(+ 예측 쪽 SQL 둘).

### Cited Findings

**DB 신선도 열 · 판정식 (ops/salt.sh latest() — `status`가 부름)** — [ops/salt.sh:232-318](ops/salt.sh)
| 줄 | 표.열(타입) | 문턱 |
|---|---|---|
| 뉴스 마지막 수집 | news_articles.created_at (UTC ts) | 3시간 넘으면 ✗ |
| AI 본문(매체 RSS) 마지막 받음 | news_ai_body.fetched_at (tz), via<>'dart' and status='ok' | 12시간 |
| DART 공시 마지막 받음 | news_ai_body.fetched_at, via='dart' | 3일(주말 + 하루) |
| 코인 시세 마지막 갱신 | market_assets.price_updated_at (UTC ts), crypto | 10분 |
| 국내 시황 제목 마지막 수집 | kr_news_title.collected_at (UTC ts), `published_at > now-8d and collected_at < published_at + 1 day`(백필 제외) | 6시간 |
| 국내 프로그램 매매 | kr_flow_intraday.collected_at | 문턱 없음(장중만, `·`) |
| 국내 업종 지수 | kr_sector_index_quote.updated_at | 문턱 없음(`·`) |
| 국내 지수 일별 | kr_sector_index_daily.updated_at | 4일 |
| 등락 분해 β | forecast.move_beta.as_of (tz) | 3일 |
| 기저율 | forecast.base_rate_stat.as_of | 3일 |
| 등급 | forecast.judgment_tier.run_as_of | 3일 |
| 단타 확률 시험 | forecast.short_horizon_test.run_as_of | 3일 |
| 오늘 등락 한 줄 | move_explanation(gate) + llm_call_logs(purpose='move_summary', not ok) | 개수만(`·`) |

**수집 점검 (ops/collection-status.sql — OPS-003)** — [ops/collection-status.sql:1-47](ops/collection-status.sql)
- 장 열림 판정: 평일 09:05~15:30 KST — [3-4행]
- 국내 유니버스 = 시총 상위 `:kr_top_n`(KIS_UNIVERSE_TOP_N, 기본 50) ∪ 보유 ∪ 관심 — [5-10행], [ops/salt.sh collection() 322행]
- `5분봉 마지막`: 코인 상위 50(trade_value_24h) 종목별 LATERAL max(timestamp)가 15분 넘으면 ✗. 국내는 장 밖이면 `· 장 밖` — [23-30행]
- `5분봉 구멍`: 코인은 `price_fill_mark.filled_through`가 없거나 20분 넘게 밀린 종목 수(상위 50 중 > 0이면 ✗). 국내는 지난 5개장일(market_holidays) (종목, 날)별 5분봉 70봉 미만 수 — [32-38행]
- `지표 없음 · 묵음`: 코인은 일봉 15개 이상인데 d1 RSI가 없는 종목. 국내는 d1/m5 지표가 최댓값보다 1일 넘게 밀린 종목 — [40-43행]
- `짧은 이력`: 코인 일봉 50 미만, 국내 일봉 120 미만(정보용 `·`) — [45-47행]
- 결함 주입 시험은 `BEGIN … ROLLBACK` — [ops/collection-status.test.sh]

**로그 기반 점검 (ops/salt.sh collection() 뒷부분)** — [ops/salt.sh:327-346](ops/salt.sh)
- 대상 로그 = `ls -t salt-server.log* | head -1`(가장 최근 파일), ANSI 색 코드 제거. 주석: "지표 저장소가 없어 로그가 지표다(재시작하면 그 뒤부터)"
- `3종 결함 10분` 마지막 줄의 `합 N`: 0이면 ok, 아니면 ✗. 줄이 없으면 `?`(재시작 뒤 10분 안)
- `KIS 10분` 최근 6줄(=1시간)에서 TR별 `호출/실패/초과`를 더해 초과율 > 1%면 ✗(`parts[2]*100 > parts[1]`)
- 수면: `💤→☀️` 마지막 줄과 `깸 따라잡기 끝` 마지막 줄을 비교해, 깬 지 30분 넘게 끝나지 않았으면 ✗

**패널 칸 채움 (ops/panel-cells.sql — OPS-004)** — [ops/panel-cells.sql:1-80](ops/panel-cells.sql)
- `panel_cell_check`의 마지막 run_at 회차만 읽는다. 26시간 넘게 안 돌면 ✗ — [24-28행]
- 칸 11개(시나리오 1h/4h/1d/5d · 점검 · 원인 · 회사 사정 · 성적 2 · 해설 2) × 시장(crypto/kr)별 tier(now/usual/longer/defect) 개수. defect > 0이면 ✗ — [6-22행]
- 멈춘 종목(stale), 새 종목 빈 칸 — [34-45행]
- 본문 덮임: 지난 25시간~1시간 사이 종목에 묶인 제목 중 1시간 안에 본문이 생긴 비율. 허용 매체 기준 90% 미만이면 ✗ — [47-79행]. 매체별 상세는 [ops/ai-body-coverage.sql]

**예측 쪽 점검 SQL**
- `forecast.job_run`(job, args, started_at tz, finished_at, ok, rows, error) · `forecast.source_status`(source, last_success_at, last_failure_at, last_error) · `forecast.ops_check`(as_of, subject, status, last_ok_at, detail, checked_at) — [salt-forecast/src/salt_forecast/store/tables.py:29-49,452-461]
- `ops_monitor` 기대치: news 매시(3시간), 일일 작업 12개(ingest_prices · ingest_market · backfill_whale · daily · ingest_kr_stock · kr_daily · kr_volatility · events · signals · volatility · market_regime · target_weight_live) 26시간, rule_ic 주간 8일. 보존 90일 — [salt-forecast/src/salt_forecast/domain/ops_health.py:34-55], [salt-forecast/src/salt_forecast/scoring/ops_monitor.py:23]
- `kr-backtest-done.sql`: `symbol_judgment_snapshots`에서 sample_origin in (backtest, backtest_full) and signal_type like `kr_stock.long_term.%` 개수 — [salt-forecast/ops/kr-backtest-done.sql]
- `signal-skill-stale.sql`: (backtest_full · backtest_price_only, 국내 장기 제외) max(created_at)이 7일 넘었으면 1 — [salt-forecast/ops/signal-skill-stale.sql]
- 예측 로그는 JSON 줄이다(`{"level","msg","job",…}`, 끝 줄 `"msg": "완료", "rows", "duration_ms"`). **시각 필드가 없다**. 셸이 붙이는 `[UTC ISO] … 시작/실패` 줄만 시각이 있다 — [로그 salt-forecast-backfill.log · salt-forecast-intraday.log 꼬리]

**수집기별 정확한 로그 줄 (salt-server · 뉴스 워커, winston `YYYY-MM-DD HH:mm:ss [level]: …`)**
| 수집기 | 로그 패턴 | 출처 |
|---|---|---|
| 코인 마켓 목록 | `🔁 Market sync completed. (N markets)` | [SyncMarketData.ts:36] |
| 코인 캔들 실패 | `캔들 수집 실패 — {sym} {tf}` | [SyncMarketData.ts:186] |
| 코인 5분봉 따라잡기 | `🧩 5분봉 따라잡기: 대상 N · 끝 N · 남음 N · 호출 N · 봉 N · 실패 N`(대상 > 0일 때만) / `5분봉 따라잡기 실패 — {sym}` | [SyncMarketData.ts:221-266] |
| 코인 일봉 백필 | `🗂️ 일봉 백필: 심볼 · 요청 · 캔들 · 실패` | [SyncMarketData.ts:336-338] |
| 추적 목록 스냅샷 | `📸 추적 목록 스냅샷 {date}: N행 (새로 N)` | [CaptureUniverseSnapshot.ts:35] |
| 대형 체결 실패 | `대형 체결 수집 실패 {sym}:` | [AnalyzeMarketIntelligence.ts:219] |
| 국내 마스터 | `🇰🇷 국내 주식 마스터: N종목 · 상폐 표시 N` | [SyncKrStock.ts:94] |
| 국내 달력 | `🗓️ KRX 달력(KIS): …` / `🗓️ KRX 달력(역산): …` / `KRX 휴장일 조회 실패 —` | [SyncKrStock.ts:133-169] |
| 국내 오늘 일봉 | `🕯️ 국내 주식 일봉: 종목 · 요청 · 봉 · 재작성 · 실패` | [SyncKrStock.ts:285-287] |
| **국내 전 종목 일봉(B3)** | `🗄️ 국내 주식 전 종목 일봉: 대상 N · 할 일 N · 끝 N · 요청 · 봉 · 재작성 · 실패 · 남음 N[ (HH:MM 시세 창 전 멈춤 — 다음 회차가 잇는다)]` / `… — 시세 창(개장일 08:30~16:00)이라 건너뜀, HH:MM 뒤에 잇는다` / `… — 이전 회차가 아직 돈다, 건너뜀` | [SyncKrStock.ts:367,374,458-460] |
| 국내 현재가 | `국내 주식 현재가 실패 —` / `… 연속 실패 N회, 이번 회차 중단` | [SyncKrStock.ts:541-544] |
| **KIS 한도** | `📊 KIS 10분(호출/실패/초과): {TR} c/f/r · … · 초과율 x% · 상태 {ok} · 연속 실패 N · 오늘 토큰 N` / `KIS 접근 토큰이 오늘 N회 발급됐다` | [SyncKrStock.ts:573-580] |
| **국내 5분봉 보정 · 큰 백필(B4)** | `🧱 국내 주식 5분봉 보정: 종목·일 N · 호출 · 봉 · 실패 · 남은 N(실패 포함)[ (HH:MM 시세 창 전 멈춤)]` / `🧱 국내 주식 5분봉 큰 백필 — 시세 창…이라 건너뜀` | [SyncKrStock.ts:707-720] |
| 국내 슬롯 밖 5분봉 | `🧩 국내 슬롯 밖 5분봉: 종목 · 봉 · 실패` | [SyncKrStock.ts:768] |
| 유니버스 새 종목 | `🆕 국내 유니버스 새 종목 N — 즉시 백필:` | [SyncKrStock.ts:804] |
| 국내 투자자 동향 | `🇰🇷 국내 투자자 동향: saved/N종목 · 행 · 실패` / `… 이미 받음 n/N종목` | [SyncKrSupplement.ts:127,155] |
| 국내 시간외 | `🌙 국내 시간외 단일가:` | [SyncKrSupplement.ts:202] |
| 국내 지수 분 정리 | `🇰🇷 국내 지수 분 기록 정리: N행` | [SyncKrSupplement.ts:92] |
| 국내 제목(실시간) | `국내 시황 제목 실패:`(한도 초과는 생략) / `🇰🇷 국내 제목 구멍: {from} ~ {to}` | [SyncKrMoveSources.ts:101,112] |
| **국내 제목 백필(B1)** | `🇰🇷 국내 제목 백필: N쪽 · 새 N건 · 위치 YYYY-MM-DD hhmmss` | [SyncKrMoveSources.ts:174] |
| **국내 제목 구멍 메우기(B2)** | `🇰🇷 국내 제목 구멍 메우기: N쪽 · 새 N건 · 닫음 n/N` | [SyncKrMoveSources.ts:242] |
| 국내 프로그램 매매 | `🇰🇷 국내 프로그램 매매: n/N종목 · 실패 N[ · 한도 초과로 양보]` | [SyncKrMoveSources.ts:325] |
| 국내 지수 일별 | `🇰🇷 국내 지수 일별: N지수 · 호출 · 저장 N행 · 실패[ · 한도 초과로 양보]` | [SyncKrMoveSources.ts:387] |
| 국내 등락 원천 정리 | `🇰🇷 국내 등락 원천 정리: 제목 · 장중 수급 · VI` | [SyncKrMoveSources.ts:451] |
| 국내 VI | `국내 VI 현황 실패:` | [SyncKrMarketStatus.ts:61] |
| 스케줄러 공통 | `스케줄 중복 실행을 건너뛴다: {name}` / `스케줄 실패: {name}` / `놓친 회차를 지금 돈다: {name}` | [salt-server/src/shared/infrastructure/scheduler.ts:35,42,85] |
| 수면 · 깸 | `💤→☀️ 수면 HH:MM~HH:MM(N분) — 따라잡기 시작` / `☀️ 깸 따라잡기 끝 — 구독 N` / `깸 따라잡기 실패: {name}` | [salt-server/src/shared/infrastructure/wake.ts:70-78] |
| 이벤트 루프 | `이벤트 루프 막힘 {maxMs,p99Ms,jobs}` | [salt-server/src/shared/infrastructure/loopWatch.ts:24] |
| 3종 결함 | `🧩 3종 결함 10분: {시장.모드 n/N} · … · 합 N` | [ReportTriadGaps.ts:16] |
| 뉴스(한 시간) | `✅ News crawling completed: N saved, N skipped` · `📊 English: N, Korean: N` / `❌ News crawling failed:` | [news-crawler.worker.ts:62-67], [CrawlNews.ts:40-43] |
| 뉴스 빈 날 | `[news] 빈 날 메우기 시작 …` · `[news] 빈 날 {day} — 받음 · 새로 · 실패 검색어` · `[news] 빈 날 메우기 끝 {json}` | [RefillNewsGap.ts:56-63], [news-crawler.worker.ts:75] |
| DART · 본문(5분) | `[news] dart tick {enabled,listed,universe,backfilledStocks,backfilledFilings,fresh,saved,failed,deferred,missing}` · `[news] dart earnings tick {…}` · `[news] dart refetch tick` · `[news] ai-body tick {feeds{polled,notModified,failed,newItems},linked{…},fetched{ok,empty,failed,robotsBlocked},purged}` / `… failed` | [news-crawler.worker.ts:87-106] |
- `console.log`로 찍는 코치 작업 줄(`🗒️ Explanation snapshots —`, `🧾 Move summaries —`, `🧩 Article facts —`, `🧮 Panel cells —`, `🧭 Move causes —`, `📏 Gauge track records`, `⚖️ Trade decisions`, `🗓️ Monthly reviews`)은 winston을 거치지 않아 **줄 앞에 시각이 없다** — [investment-insight.worker.ts:41-138], [로그 salt-server.log.1 `🗒️ Explanation snapshots — 후보 106 …`가 시각 없이 찍힘]

**DB 구멍 · 완료 · 실패 표**
- `kr_news_title_gap(id, from_at, to_at, created_at)`: 열린 구멍 — [DB 열 조회]
- `dart_backfill(stock_code, done_at tz, filings)` · `dart_earnings_sync(stock_code, full_at, synced_at, filings)` — [DB 열 조회]
- `price_fill_mark(asset_type, symbol, timeframe, filled_through tz, updated_at tz)`: 지금 crypto 5m 행만 있다(304행) — [DB 12-02 14:39]
- `news_feed_state(url, outlet_id, etag, status, polled_at tz)`: 매체 RSS 피드별 상태 — [DB 열 조회]
- `news_ai_body.status` 분포: empty 120 · blocked 14,136 · ok 2,604 · unmatched 7,605 · no_outlet 2,263 · failed 7 — [DB 12-02 14:39]
- `external_api_tokens(provider, issued_at, expires_at)`: KIS 토큰 발급 시각(오늘 08:32 · 09:22) — [DB 12-02 14:39]
- `llm_call_logs(requested_at UTC ts, ok, purpose …)`: 지난 24시간 499건 · 실패 12 — [DB 12-02 14:39]

### Inferences
- KIS 한도 · 3종 결함 · 수면 · B3/B4 진행 · 스케줄 중복/실패는 **지금은 로그 말고 어디에도 없다.** 대시보드가 이를 보여 주려면 (a) 로그를 꼬리 읽기로 파싱해 자기 저장소에 쌓거나(OPS-006 FR-9 방식), (b) 서버가 회차 요약을 DB에 쓰게 바꿔야 한다(salt-server 변경, 사용자 결정 필요).
- 코치 작업 줄에 시각이 없으니, 파서는 바로 앞 winston 줄의 시각을 빌려 쓰거나 "파일 수정 시각 기준"으로 근사할 수밖에 없다.
- `ops/salt.sh collection()`의 KIS 판정은 "최근 6줄 = 1시간"을 전제한다. 재시작 직후에는 6줄이 안 되어 표본이 작아진다.

### Gaps
- `forecast.series_point`의 원천별 최신 시각은 PK가 `(source, series_id, observed_at, available_at)`이라 series_id 목록 없이는 싸게 물을 수 없었다. 이번에는 재지 않았다(source_status로 대신함).
- KIS 실시간 WS의 슬롯 수 · 재연결 로그 패턴은 `RunKrRealtime.ts`의 종료 · 실패 줄(`📡 KIS 실시간 종료 —`, `실시간 구독자 실패:`, `실시간 저장 실패:`) 말고는 확인하지 못했다 — [salt-server/src/market/application/RunKrRealtime.ts:67,115,141]

---

## 3. 이미 정해진 문턱과 정상 대기 창

### Takeaway
문턱은 `ops/salt.sh` · `collection-status.sql` · `panel-cells.sql` · `ops_health.py`에 흩어져 있다. 뉴스 3h, 코인 시세 10분, 국내 제목 6h, AI 본문 12h, DART 3일, 지수 일별 4일, 예측 산출 3일, 5분봉 15분, 코인 위치 밀림 20분, 패널 실측 26h, 예측 일일 작업 26h, 주간 8일, 본문 덮임 90%, KIS 초과율 1%, 깸 따라잡기 30분. 정상 대기 창은 개장일 08:30~16:00(국내 큰 백필 쉼), 장 열림 판정 09:05~15:30, 제목 수집 07~20시 2분 / 그 밖 30분, 주말 · 휴장, 맥 수면(평일 ~09:00–19:00만 켜짐)이다.

### Cited Findings
| 대상 | 문턱 | 출처 |
|---|---|---|
| 뉴스 news_articles | 3시간 | [ops/salt.sh latest()] |
| AI 본문(매체) | 12시간 | [ops/salt.sh latest()] |
| DART 공시 | 3일 | [ops/salt.sh latest()] |
| 코인 시세 | 10분 | [ops/salt.sh latest()] |
| 국내 시황 제목(실시간만) | 6시간(밤 · 주말엔 성겨서) | [ops/salt.sh latest()] |
| 국내 지수 일별 | 4일 | [ops/salt.sh latest()] |
| 예측 β · 기저율 · 등급 · 단타 시험 | 3일 | [ops/salt.sh latest()] |
| 5분봉 마지막(코인 상위 50 · 국내 장중) | 15분 | [ops/collection-status.sql:24-30] |
| 코인 5분봉 위치 밀림 | 20분 | [ops/collection-status.sql:37] |
| 국내 5분봉 (종목, 날) 채움 | 70봉 미만이면 결함, 지난 5개장일 | [ops/collection-status.sql:38] |
| 지표 묵음 | 최댓값보다 1일 밀림 | [ops/collection-status.sql:42-43] |
| 패널 실측 | 26시간 | [ops/panel-cells.sql:27] |
| 본문 덮임(허용 매체) | 1시간 안 90% | [ops/panel-cells.sql:73] |
| KIS 초과율(최근 1시간) | > 1%면 ✗ | [ops/salt.sh collection()] |
| 깸 따라잡기 | 30분 넘게 안 끝나면 ✗ | [ops/salt.sh collection()] |
| 예측 news | 3시간 / 일일 작업 26시간 / rule_ic 8일 | [salt-forecast/src/salt_forecast/domain/ops_health.py:34-55] |
| 예측 daily 게이트 | 마지막 성공 20시간 안이면 건너뜀 | [salt-forecast/ops/daily.sh], [forecast-runner.worker.ts 머리 주석] |
| 판단 과거 검산 | 7일 | [salt-forecast/ops/signal-skill-stale.sql] |
| 예측 단타 기록 창 | 기준 봉 마감 뒤 15분 안 | [salt-forecast/ops/live.sh 머리 주석], [ops/salt.sh write_plist 주석] |
| 장중 기저율 문턱 | 서버는 15분 넘게 묵은 문턱을 안 본다 | [ops/salt.sh write_plist 주석(forecast-intraday)] |
| 서버 β 버림 | 7일(대시보드 3일은 그 전에 알리려는 값) | [ops/salt.sh latest() 주석] |
| OPS-006 제안 | 멈춤 = 기준 시간 넘게 위치가 그대로(회차가 돌아도). 상태 판정: 끝/대기/진행/멈춤/? | [requirements/specs/to-do/OPS-006-backfill-monitor-app.md FR-4] |

**정상 대기 창**
- 국내 큰 백필(B3 전 종목 일봉 · B4 5분봉 1년): 개장일 08:30~16:00 KST에는 호출 0이 정상. 그 밖 · 부팅 · 깸에서 잇는다 — [kr-stock.worker.ts:37-44], 로그 `… 시세 창(개장일 08:30~16:00)이라 건너뜀, 12-02 16:00 뒤에 잇는다` [로그 salt-server.log.1 12-02 13:57:51]
- 국내 제목 1년 백필: 평일 08:30~16:00엔 회차당 2쪽, 그 밖 30쪽 — [KrMoveSources.ts:101-110]
- 국내 제목 실시간: 07:00~20:00 2분마다, 그 밖 30분 — [kr-stock.worker.ts:30], [KrMoveSources.ts 끝 주석]
- 장 열림(점검용): 평일 09:05~15:30 — [ops/collection-status.sql:4]
- 장중 전용 작업(프로그램 매매 · 업종 · 슬롯 밖 5분봉 · 실시간)은 장 밖에서 멈추는 것이 정상 — [ops/salt.sh latest() 주석 "장 밖엔 멈춘 게 정상이라 ✗ 없이 시각만"]
- DART: 영업일에만 나온다 → 주말 + 하루 = 3일 — [ops/salt.sh latest() 주석]
- 맥 수면: "맥이 평일 업무 시간(~09:00–19:00)에만 켜져"(사용자 2026-11-16) — [kr-stock.worker.ts:39]. 12-02 예측 일일 배치는 08:45~09:10에 돌았다(맥이 켜진 직후) [DB job_run]
- 국내 투자자 동향: 18:40 · 21:40에만 돈다. 맥이 19시쯤 꺼지면 21:40 회차는 못 돈다(catchUp으로 다음 깸에서 돈다) — [kr-stock.worker.ts:33,100]

### Inferences
- 문턱이 셸 · SQL · 파이썬 세 곳에 따로 있다. 대시보드는 이 값을 복사하지 말고 같은 SQL 파일을 그대로 읽어야 갈라지지 않는다(OPS-006 FR-2의 "목록 파일 한 곳"과 같은 결).
- 맥이 19시쯤 꺼지면 18:00 · 22:00 · 주말 08:00 회차는 사실상 돌지 않는다. B3 · B4는 평일 16:15~19:00 + 부팅 · 깸 창에서만 움직인다. ETA 계산에서 "대기 창"을 빼야 한다는 OPS-006 FR-5가 그래서 필요하다.

### Gaps
- B1~B9 각각의 "멈춤 기준 시간" 숫자는 OPS-006에서도 아직 정하지 않았다(FR-2에서 목록 파일 항목으로만 정의).

---

## 4. 로그 저장 현실 — 회전 · 재시작 · 로그에만 있는 신호

### Takeaway
salt-server의 winston은 **Console 전송 하나뿐**이다. 파일 쓰기와 회전은 `ops/lib-run.sh`가 `rotatelogs -n 5 … 20M` 파이프로 한다. 실측하면 `salt-server.log`는 11-16 10:00 ~ 11-20 16:05 · 20MB(20,971,607B)에서 멈췄고, 지금 쓰이는 `salt-server.log.1`은 12-02 13:54:21(마지막 재시작)부터 시작한다(2,227줄 · 191KB). 11-20 ~ 12-02 13:54 사이 서버 로그는 남아 있지 않다. 그래서 KIS 한도 · 3종 결함 · 수면/깸 · B3/B4 회차 요약은 재시작하면 사라진다.

### Cited Findings
- winston logger: `transports: [new winston.transports.Console(...)]`. 파일 전송이나 일별 회전은 없다. 형식은 `YYYY-MM-DD HH:mm:ss [level]: msg {meta}`(colorize, ANSI 포함) — [salt-server/src/shared/config/logger.ts:29-49]
- 파일과 회전: `"$@" 2>&1 | /usr/sbin/rotatelogs -n 5 "$HOME/Library/Logs/$log.log" 20M &` — [ops/lib-run.sh:46]. server · news · bff-rest · bff-ws · bff-worker 공통 — [salt-server/ops/run-server.sh], [salt-server/ops/run-news.sh], [bff/ops/run.sh]
- 실측 파일 범위: `salt-server.log` 2026-11-16 10:00:58 ~ 11-20 16:05:34(20MB) · `salt-server.log.1` 12-02 13:54:21 ~ 14:40:31 · `salt-news.log` 11-16 ~ 12-02(4.0MB, 아직 20MB 전이라 회전 없음) · `salt-bff-worker.log` 11-16 ~ 12-01 12:12(마지막 줄은 ECONNRESET 오류) · `.log.2` 이후 파일은 없다 — [실측 `ls -la ~/Library/Logs/salt-*`]
- OPS-006 실측 기록: "salt-server.log는 11-20 16:05 · 20 MB에서 멈췄다. 그 뒤 로그는 salt-server.log.1에 쓰이는데, 재기동마다 새로 시작한다" — [requirements/specs/to-do/OPS-006-backfill-monitor-app.md:21-23]
- 예측 배치 로그(`salt-forecast-*.log`)는 launchd StandardOut/Err로 append된다(회전 없음). daily 0.6MB · live 0.4MB · intraday 2.3MB · backfill 0.3MB — [ops/salt.sh write_plist stdlog], [실측 ls]. 서버 forecast-runner가 띄운 daily.sh는 따로 `salt-forecast/ops/daily.log`에 붙인다 — [forecast-runner.worker.ts:44]
- 로그 소비자: `ops/salt.sh collection()`은 `ls -t salt-server.log*` 중 가장 최근 파일 하나만 본다 — [ops/salt.sh:328]. `backfill.sh`의 국내 백테스트 게이트는 `grep -h "전 종목 일봉:" ~/Library/Logs/salt-server.log* | sort | tail -1` — [salt-forecast/ops/backfill.sh 3)]

**로그에만 있는(재시작하면 사라지는) 신호**
| 신호 | 로그 패턴 | DB 대체가 있나 |
|---|---|---|
| KIS TR별 호출/실패/초과 · 토큰 | `📊 KIS 10분` | 없음(토큰 발급 시각만 external_api_tokens) |
| 3종 결함 수 | `🧩 3종 결함 10분` | 없음(panel_cell_check는 하루 두 번만) |
| 수면 · 깸 따라잡기 | `💤→☀️` · `☀️ 깸 따라잡기 끝` | 없음 |
| B3 국내 전 종목 일봉 진행(대상 · 끝 · 남음 · 멈춤) | `🗄️ 국내 주식 전 종목 일봉:` | 부분(종목 수는 price_history LATERAL로 잴 수 있으나 "남음"은 없음) |
| B4 국내 5분봉 보정 · 큰 백필 남은 수 | `🧱 국내 주식 5분봉 보정:` | 부분(종목별 최초 5분봉 LATERAL) |
| 코인 5분봉 따라잡기 회차 | `🧩 5분봉 따라잡기:` | 있음(price_fill_mark) |
| B1 위치 · 회차당 새 건수 | `🇰🇷 국내 제목 백필:` | 위치는 있음(min published_at), 회차당 새 건수는 없음 |
| 스케줄 중복 건너뜀 · 실패 · 놓친 회차 | `스케줄 중복 실행을 건너뛴다:` 등 | 없음 |
| 이벤트 루프 막힘 | `이벤트 루프 막힘` | 없음 |
| LLM 배치 회차 결과(해설 · 한 줄 · 사실) | `🗒️ Explanation snapshots —` 등(시각 없음) | 부분(llm_call_logs · explanation_snapshot · move_explanation) |
| 뉴스 회차 저장/건너뜀 · DART tick JSON · ai-body tick JSON | `✅ News crawling completed` · `[news] … tick` | 부분(news_articles · news_ai_body · dart_filing 시각) |
- 실제 손실 사례: 12-02 현재 `💤→☀️` · `깸 따라잡기 끝` · `Panel cells` · `Move causes` · `5분봉 따라잡기:` 줄이 `.log.1`에 0개다(재시작 뒤라서). 그 앞 마지막 기록은 옛 파일의 11-20 14:26 `☀️ 깸 따라잡기 끝 — 구독 20` — [로그 salt-server.log / .log.1 grep 개수]

### Inferences
- `rotatelogs -n 5`가 새로 뜰 때 기준 파일(`salt-server.log`)이 이미 20MB 이상이면 곧바로 `.1`로 넘어가고, 그 파일을 비우고 처음부터 쓰는 것으로 보인다. 그래서 재시작마다 `.log.1`만 새로 시작하고 기준 파일은 11-20에 멈춘 채 남는다. 관찰된 현상과 맞지만 rotatelogs 소스나 man 페이지로 확인하지는 않았다(추정).
- 뉴스 로그(4MB/16일)도 20MB에 닿으면 같은 증상이 생길 수 있다. 약 2.5개월 뒤로 추정된다.
- 대시보드가 로그 신호를 쓰려면 꼬리 읽기 파서가 "파일이 줄어듦(truncate) = 재시작"을 알아채고, 읽은 요약을 자기 저장소에 옮겨 두어야 한다(OPS-006 FR-9).

### Gaps
- 이 맥의 `rotatelogs` 버전과 `-n` 시작 동작 문서는 확인하지 않았다.

---

## 5. 대시보드에 바로 물릴 수 있는 엔드포인트 · 지표 · ops 표

### Takeaway
지표 엔드포인트는 사실상 없다. 서버 `/health`는 고정 `{"status":"ok"}`만 돌려준다(DB도 수집도 보지 않는다). BFF `/health`, platform `/actuator/health`도 프로세스 생존만 본다. 단, platform은 actuator `metrics`를 노출한다(JVM/HTTP 지표, 수집과는 무관). 대시보드 재료로 쓸 수 있는 것은 DB 표다: `forecast.job_run` · `forecast.source_status` · `forecast.ops_check`, `llm_call_logs`, `panel_cell_check`, `price_fill_mark`, `kr_news_title_gap`, `dart_backfill`, `dart_earnings_sync`, `news_feed_state`, `external_api_tokens`, `market_universe_snapshot`.

### Cited Findings
- 서버 `/health`: `res.json({ status: "ok", service: "salt-backend", timestamp })`. 도메인 상태를 보지 않는다 — [salt-server/src/shared/presentation/healthRouter.ts:9-15]
- BFF REST `/health` — [bff/src/rest/app.ts:63]
- platform actuator 노출: `include: health, info, metrics` — [salt-platform/app/src/main/resources/application.yml:138-139]
- `ops/salt.sh status`가 지금 사실상 대시보드 역할을 한다: 프로세스 표(방식 · PID · 포트 · 헬스) → postgres → 실행 트리 → latest() → collection() → panel_cells() — [ops/salt.sh:356-386]
- 실행 트리 점검: `~/.salt-run`이 origin/main보다 뒤처졌거나 손댄 소스가 있으면 ✗ — [ops/salt.sh run_tree() 389-397]
- `ops/salt.sh usage` → `ops/usage-weekly.sql`(도메인 사용 계측, 수집과 무관) — [ops/salt.sh:14,472]
- 서버 주석 "지표 저장소가 없어 로그가 지표다" — [ops/salt.sh:327]

### Inferences
- 서버 `/health`가 200이어도 "프로세스는 떠 있는데 안 모은다"는 잡지 못한다. salt.sh 머리 주석이 latest()를 둔 이유가 바로 이것이다. 대시보드의 헬스는 DB 신선도가 중심이어야 한다.
- 예측 쪽은 `job_run`(작업별 마지막 성공 · 실패 · 행 수 · 오류)과 `source_status`(원천별 마지막 성공/실패 · 오류)가 이미 거의 완성된 지표 표다. 서버 쪽에 같은 모양의 표가 없는 것이 가장 큰 비대칭이다.

### Gaps
- BFF `/health`의 응답 본문(Upbit WS 연결 상태를 담는지)은 열어 보지 않았다.

---

## 6. 2026-12-02 14:39 KST 실측 신선도 (어디가 건강하고 어디가 묵었나)

### Takeaway
실시간 수집은 거의 다 몇 분 안으로 신선하다(코인 시세 · 5분봉, 국내 현재가 · 지수 · VI · 프로그램 매매 · 제목, 뉴스 · 매체 RSS · DART). 묵었거나 주의할 것: ① **국내 제목 1년 백필(B1)**: 위치가 2026-10-27 11:27로 목표(약 2025-12-02)까지 약 11개월 남았고, 장중 회차당 2쪽이라 매우 느리다(헛돌기는 고쳐져 위치가 움직인다). ② 예측 `target_weight_live` 실패(LedgerMismatch, 마지막 성공 12-01 08:34) · `ledger:judgment_ledger` 7일 없음. ③ 코인 5분봉 위치 밀림 3/304종목. ④ `market_sentiments` 11-16 이후 멈춤. ⑤ FRED 등 몇몇 원천은 일부 시리즈 실패가 남아 있다.

### Cited Findings (모두 [DB 12-02 14:39] 직접 조회, 시각은 KST로 바꿈)
| 대상 | 값 | 판정(기존 문턱 기준) |
|---|---|---|
| news_articles.created_at 최대 | 12-02 14:24 · 24시간 399건 | ok(3h) |
| news_rss_item.fetched_at · news_feed_state.polled_at | 14:39 · 24시간 1,900건 · 상태 전부 ok | ok |
| news_ai_body(매체, ok) | 14:34 · 24시간 153건 | ok(12h) |
| news_ai_body(dart) · dart_filing.first_seen_at | 14:19 · 24시간 13건 | ok(3일) |
| dart_backfill(B5) | 57/57 완료 · 마지막 11-30 07:33 | 끝 |
| dart_earnings_sync | 57/57 full · synced 14:34 | ok |
| market_assets crypto price_updated_at | 14:39 · 활성 301 | ok(10분) |
| price_history crypto 5m(상위 50 LATERAL) | 14:40 | ok(15분) |
| price_history crypto 1d | 12-02 09:00 | ok |
| price_fill_mark crypto 5m 20분 밀림 | 3 / 304 | 주의(상위 50 포함 여부는 따로 봐야 함) |
| whale_transactions.detected_at | 14:10 · 24시간 310건 | ok |
| technical_indicators KRW-BTC m5/h1/d1 | 14:35 / 14:00 / 09:00 | ok |
| market_universe_snapshot | 07:39(부팅/깸 catchUp으로 찍힘, cron은 00:10) | ok |
| kr_stock_quotes.price_updated_at | 14:39 · 57행 | ok |
| kr_index_quotes · kr_index_ticks · kr_vi_event | 14:39 | ok |
| kr_flow_intraday | 14:34 · 24시간 1,644행 | ok(장중) |
| kr_sector_index_quote · kr_sector_index_daily | 14:16 · 일별 trade_date 12-02 | ok |
| kr_stock_investor_flows | 12-01 21:44 | ok(오늘 18:40 전) |
| kr_market_action | 행 없음(서킷브레이커 추정 없음) | 정상 가능 |
| price_history kr 5m(오늘 스냅샷 유니버스 54종목) | 최신 14:40 · 종목별 최초 5분봉 2025-11-24 ~ 2025-12-02 | 실시간 ok · **B4 1년 백필은 사실상 끝** |
| price_history kr 1d | 1d가 있는 종목 2,617 / 상장 보통주(ST, 상폐 아님) 2,726 · 최신 12-02 · 최초 봉 중앙값 2021-11-21 | B3 진행 중 또는 신규 상장 몫(109종목 없음) |
| kr_news_title 실시간(게시 1일 안 수집) | 14:38 | ok(6h) |
| kr_news_title 전체 | 64,275행 · 가장 이른 published_at **2026-10-27 11:27** | B1 진행 중 |
| kr_news_title_gap | 열린 구멍 0 | B2 끝 |
| 최근 1시간 백필로 들어온 제목 | 798행 | B1 움직임 |
| external_api_tokens(kis) | 발급 08:32 · 09:22 | 정상 |
| panel_cell_check 마지막 | 12-02 12:39 | ok(26h) |
| cause_snapshot | 08:40 | ok |
| llm_call_logs | 14:36 · 24시간 499건 · 실패 12 | 관찰 |
| market_sentiments.calculated_at | **11-16 12:01** | 묵음(정기 작업 없음으로 보임) |
| forecast.price_bar upbit 5m / 1h / 1d (KRW-BTC) | 14:30 / 13:00 / 11-30 09:00 | 5m · 1h ok. 1d는 일일 배치가 08:45(09:00 봉 마감 전)에 돌아 최신 마감 봉이 11-30 봉 |
| forecast.price_bar kis 5m / 1d (005930) | 14:30 / 12-01 | ok |
| forecast.price_bar upbit 5m 최초(KRW-BTC) | 2024-11-01 | B6 BTC 기준 끝 |
| forecast.news_item.fetched_at | 14:34 | ok |
| forecast.job_run 실패(7일) | target_weight_live 1건. 그 밖 0 · 실행 중 0 | 1건 ✗ |
| forecast.job_run 오래된 마지막 성공 | backtest · dvol_sigma · ingest_kr_hourly · ingest_search · onchain_regime · search_interest = 11-16 / kr_backtest · rule_ic_kr = 11-25 | 1회성 또는 꺼진 작업(정상) |
| forecast.ops_check 최신 | ledger:judgment_ledger `missing`(7일 중 7일 없음, last_ok 11-20) · ledger:target_weight_live `missing`(11-30 비중 없음) · target_weight_live `failed`(LedgerMismatch · 30.0h) · 나머지 ok | ✗ 3 |
| forecast.source_status | binance: 성공 기록 없음 · 실패 08:55(spot:AKT 등 미상장 심볼) / fred: 성공 08:55, 실패 11-16 / fred_release: 실패 11-16 "FORECAST_FRED_API_KEY 없음"(뒤에 성공 09:04) / kis: 실패 11-16 "국내 주식 일봉 0건"(뒤에 성공) / naver_datalab: 실패만(꺼짐) / 나머지 성공 08:55~14:37 | binance 성공 시각 공란 주의 |
- 서버 로그 실측 마지막 줄(12-02): `📊 KIS 10분 … FHKST01010100 184/1/5 … 초과율 2.0% · 상태 ok · 연속 실패 0 · 오늘 토큰 0`(14:40), `🧩 3종 결함 10분: kr_stock.long_term 0/53 · kr_stock.scalp 0/53 · 합 0`(14:40), `🇰🇷 국내 제목 백필: 2쪽 · 새 20건 · 위치 2026-10-27 112714`(14:39), `🇰🇷 국내 프로그램 매매: 53/53종목 · 실패 0`(14:34), `스케줄 중복 실행을 건너뛴다: kr-quote-poll`(46분 동안 12번) — [로그 salt-server.log.1]
- B1 위치 이동 실측: 13:57 `2026-10-27 232516` → 14:39 `2026-10-27 112714`. 42분 동안 약 12시간치를 거슬러 갔다(장중 회차당 2쪽) — [로그 salt-server.log.1]
- 뉴스 실측: `✅ News crawling completed: 18 saved, 298 skipped`(14:24) · `[news] 빈 날 메우기 끝 {"days":["2026-11-29","2026-11-30"],"savedCount":528 …}`(12-01 08:59) — [로그 salt-news.log]

### Inferences
- KIS 초과율 2.0%는 `collection()` 기준(1%)으로 보면 ✗다. 다만 이 값은 한 회차 기준이고, 판정은 최근 6줄을 합해서 한다.
- B1 속도: 장중(2쪽/분) 약 17시간치/시간, 장 밖(30쪽/분)은 약 15배다. 남은 약 330일을 장 밖으로만 따지면 하루에 몇 시간 켜진 맥에서 며칠~수 주가 걸린다. 맥이 평일 16~19시만 장 밖으로 켜져 있으니, ETA는 OPS-006 FR-5처럼 "대기 창을 뺀 속도"로 계산해야 의미가 있다. (메모리의 "국내 제목 백필 후속 확인" 항목과 직접 이어진다: 헛돌기는 풀렸고 끝은 아직 멀다.)
- `price_fill_mark` 밀림 3종목은 `collection-status.sql` 기준으로 상위 50에 들면 ✗, 아니면 "전체 n"으로만 표시된다.
- `forecast.source_status.binance`는 `last_success_at`이 NULL이다. 일부 심볼 실패가 전체 실패처럼 기록되는 구조로 보인다. 대시보드에서 "원천 실패"로 그대로 빨갛게 그리면 오탐이 난다.

### Gaps
- 코인 활성 301종목 전부의 5분봉 최초 시각(B6 전 종목 진행률)은 LATERAL 301회로 잴 수 있지만 이번에는 BTC 한 종목만 쟀다.
- B3 "남음"은 로그가 사라져 지금 알 수 없다. 오늘 16:15 회차 로그가 나와야 한다.

---

## 7. DB 시각 타입 — UTC 벽시계(timestamp) vs timestamptz

### Takeaway
public 스키마의 수집 표 대부분은 **`timestamp without time zone`에 UTC 벽시계**를 담는다(KST = +9시간, 비교는 `now() at time zone 'utc'`). 뉴스 본문 · DART · 스냅샷 · price_fill_mark 같은 최근 표와 forecast 스키마 전체는 **timestamptz**다. 같은 대시보드에서 두 종류를 섞을 때 변환식을 줄마다 다르게 써야 한다.

### Cited Findings
- UTC 벽시계 `timestamp`: news_articles(created_at · published_at · updated_at), kr_news_title(published_at · collected_at), kr_news_title_gap(from_at · to_at · created_at), kr_flow_intraday(collected_at · at), kr_index_ticks.at, kr_index_quotes.updated_at, kr_sector_index_quote/daily.updated_at, kr_stock_quotes(price_updated_at · last_trade_at · after_hours_at), kr_stock_investor_flows.collected_at, kr_vi_event(collected_at …), kr_market_action, market_assets.price_updated_at, price_history(timestamp · created_at), technical_indicators, whale_transactions(detected_at · traded_at), llm_call_logs.requested_at, panel_cell_check.run_at, external_api_tokens.issued_at, market_sentiments.calculated_at — [DB information_schema 조회]
- timestamptz: news_ai_body(fetched_at · title_published_at · next_try_at …), news_rss_item, news_feed_state.polled_at, dart_filing.first_seen_at, dart_backfill.done_at, dart_earnings_sync, dart_earnings_filing, cause_snapshot.captured_at, market_universe_snapshot.captured_at, price_fill_mark(filled_through · updated_at), forecast.*(job_run · source_status · ops_check · price_bar.open_time 등) — [DB information_schema 조회], [salt-forecast/src/salt_forecast/store/tables.py:29-49]
- 기존 쿼리의 변환 관례: UTC ts는 `max(x) + interval '9 hours'` 표시, `now() at time zone 'utc' - interval …` 비교. tz는 `at time zone 'Asia/Seoul'` 표시, `now() - interval …` 비교 — [ops/salt.sh latest()], [ops/panel-cells.sql:25 `at time zone 'utc' at time zone 'Asia/Seoul'`]
- `signal-skill-stale.sql`은 `localtimestamp - interval '7 days'`로 비교한다. symbol_judgment_snapshots.created_at이 UTC ts라면 DB 세션 TZ에 따라 9시간 어긋날 수 있다 — [salt-forecast/ops/signal-skill-stale.sql]

### Inferences
- `localtimestamp`를 쓰는 비교(signal-skill-stale.sql)는 DB 서버 TZ가 Asia/Seoul이면 UTC 벽시계 열과 9시간 어긋난다. 7일 문턱에서는 영향이 작지만, 대시보드에서 같은 식을 재사용하면 짧은 문턱에서는 틀린다.

### Gaps
- DB 세션 기본 `TimeZone` 설정값은 확인하지 않았다.

---

## 부록 — 표 크기(대시보드 쿼리 비용 판단용, [DB pg_class 12-02])
- forecast.price_bar 12 GB(reltuples 4,334만, 인덱스 `(source, symbol, interval, open_time)` PK · `(symbol, interval, available_at)`) · forecast.prediction 2.3 GB · forecast.score 1.9 GB · **public.price_history 1.5 GB(571만 행, 인덱스 `(symbol, timeframe, timestamp)` 유니크 + id)** · forecast.series_point 740 MB · technical_indicators 130 MB · kr_news_title 17 MB.
- 과제 설명과 OPS-006 FR-10은 `price_history`를 "10GB"로 적었지만, 실측 10GB 넘는 표는 `forecast.price_bar`다. 그래도 `price_history` 인덱스가 종목부터라 종목 없이 훑으면 느리다는 점은 같다 — [ops/collection-status.sql:11 주석 "price_history를 종목 없이 훑으면 3초"]
- `backfill.sh` 3)의 게이트 `count(distinct symbol) from price_history where asset_type='kr_stock' and timeframe='1d'`는 done-checklist가 금지하는 모양(GROUP BY/DISTINCT로 봉 표 훑기)이다. 매시 돌지만 앞 조건(로그 `남음 0`)이 먼저 걸러서 실제로 도는 일은 드물다 — [salt-forecast/ops/backfill.sh], [.claude/rules/done-checklist.md 1절 "봉 표(10GB)를 통째로 훑음"]
