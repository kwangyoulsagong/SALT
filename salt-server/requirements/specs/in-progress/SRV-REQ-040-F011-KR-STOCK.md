---
id: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "시세 > 국내 주식 KIS 조회 · 마스터 · 달력 · 시세 · 판단 기능 정의"
priority: high
labels: [스키마 정의, 시세, 코치]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis.md
---

## Summary

국내 주식을 코인처럼 보기 위한 서버 동작을 정의한다. 한국투자증권(KIS) Open API 를 조회 TR 만 부르는 클라이언트, 종목 마스터 · 개장일 달력 · 일봉 · 1분 현재가 · WS 실시간 체결 · 5분봉 집계, 저장값만 읽는 `/api/market/kr/*`, 그리고 국내 판단 · 채점 · 리스크 · 행동 미러 · 월간 복기를 다룬다.

화면은 BFF 와 프론트가 맡는다. 서버는 DB 에 시세 · 일봉 · 5분봉을 쌓고, 종목 판단은 숨기지 않는다 — 판단 · 관측 · 성적 · 실패사례는 늘 나가고 예전 막힘 사유는 꼬리표 `caveats[]` 로 붙는다(`FEATURE-017` v2 · `ADR-010` v2). 3종은 늘 다 있어야 하고 비면 막지 않고 과거 검산으로 채운다. 저장 추천 카드 게이트 · 전망 게이트는 그대로다.

## Data Definition

### KIS 연동 · 토큰 · 한도

| 항목 | 동작 |
|---|---|
| FR-1 | `market/infrastructure/KisClient`(REST) · `KisRealtimeClient`(WS). 키는 `salt-server` env 만 |
| FR-2 | 접근 토큰 DB 캐시(`external_api_tokens`) · 만료 10분 전 갱신 · `EGW00133` 이면 살아 있는 토큰 재사용 · 재시작이 발급을 늘리지 않음 |
| FR-3 | 조회 TR 허용 목록(`FHKST01010100` · `FHKST03010100` · `FHKST03010200` · `CTCA0903R` · `H0STCNT0`). `U` 로 끝나는 TR · 계좌 · 체결통보 거부. 레포 전체 주문 · 계좌 TR 문자열 0건 테스트(`git grep`) |
| FR-4 | 페이서 3건/s(`KIS_REQUESTS_PER_SECOND`, 실측 처리량 상한 약 2건/s — `89ff9d9`) · 동시 6 · `EGW00201` 만 재시도(업무 오류는 HTTP 500 이어도 재시도 안 함) · 초과 시 프로세스 감속 1→8초 |
| FR-5 | axios 원본 오류(요청 헤더에 시크릿)를 밖으로 내보내지 않고 `KisApiError` 로 정제 · 토큰 · 키 · 승인키 마스킹 |
| FR-6 | 키 없으면(빈 값 포함) 워커 미등록 · `/api/market/kr/*` 503 `KR_STOCK_DISABLED`(Shared Kernel `ErrorKind.Unavailable` 신설, `d6f9ce6`). 빈 값이 기동을 막던 것 수정(`89ff9d9`) |
| FR-90 | 연속 5회 실패면 회차 중단 · 실패 종목은 이전 값 유지 |
| FR-92 · 94 | `session.provider { status, since, lastSuccessAt, realtime }` · 10분 TR 별 호출/실패/초과 · 오늘 토큰 발급 로그(3회 초과 경고) |
| FR-93 | WS 30초 무응답 재접속 · 3회 실패 `degraded` → 폴링이 받음. 실패 횟수는 첫 메시지에서 비운다(접속만 받고 끊는 연결 버그 수정) |

### 종목 마스터 · 유니버스 · 달력

| 항목 | 동작 |
|---|---|
| FR-10 | 종목 마스터 `.mst` 매일 07:30 KST · 4,400종목 배치 upsert · 사라진 종목 `delisted_at`. 반쪽 마스터(< 500)면 중단 — 완료 · 2026-10-23 정리매매 칸(`is_liquidation`, 거래정지 다음 칸) 추가 — `FC-REQ-020` FR-9 상태 억제 원천(슬라이스 5e) |
| FR-11 | 유니버스 = 보유 → 관심 → 주권 시총 상위 N(`KIS_UNIVERSE_TOP_N`=50, 우선주 제외) — 보유는 `portfolio` 공개 API `heldSymbols("kr_stock")` 를 조립 지점이 넣는다(`KrHeldCodesSource`, `market` 이 `portfolio` 표를 읽지 않는다) v2(11-10): 유니버스가 바뀌면 지표 · 판단이 지금 유니버스 전부를 따라와야 한다(밀려난 · 새로 든 종목) — `SRV-REQ-057` (`FEATURE-017` v2) |
| FR-12 | WS 41 슬롯 — 보유 → 관심 → 시총 순(슬라이스 3b). 나머지는 1분 폴링. 42번째는 `OPSP0008 MAX SUBSCRIBE OVER`(실측) → 구독에서 빼고 폴링 |
| FR-14 | 개장일 달력 — KIS 휴장일 조회 1순위, 이 키로 거부(EGW02004) 라 일봉 역산(지난날) + 평일 09:10 당일 봉 관측(오늘) + KRX 휴장일 공시 표(미래). 정정 2026-10-30 공시 표가 덮는 날(지금 ~2027-01-01)은 미래도 안다, 표 밖만 `false` — 완료 2026-10-30 — `KRX_NOTICE_CLOSURES`(2026 평일 휴장 17 + 2027-01-01 신정) · `krxNoticeDays` · 동기화 4단계 `krx_notice`(오늘 ~ 표 끝). 우선순위 kis > candles · probe > krx_notice(공시 뒤 임시공휴일은 그날 09:10 관측이 덮는다). 지난날 역산과 매일 대조 → 어긋나면 경고 · 표 끝 31일 전 경고. 2026 지난 줄 15개 = 역산과 같음(실측). 사유 이름은 표에만 — 응답은 FR-41 다음 줄 |
| FR-26 | 장 상태 KST(pre_open · regular · closing_auction · after_hours_close · after_hours_single · closed · holiday) · `lastCloseAt` · `nextOpenAt` · `calendarKnown` · `holidayName`(2026-10-30) — 완료 — `holidayName` = 평일 휴장일 때 KRX 공시 표 이름(`krxHolidayName`), 주말 · 장날 · 표에 없는 휴장(관측이 찾은 임시)은 `null`. 장 상태를 싣는 응답 전부(세션 · 목록 · 상세 · 지수)에 같이 |

### 시세 · 일봉 · 분봉 · 실시간

| 항목 | 동작 |
|---|---|
| FR-20 | 일봉 수정주가 2년 백필(140일 페이지) · 평일 15:45 확정 · 마지막 저장일부터 다시 받아 미확정 봉 덮어씀 |
| FR-21 | 5분봉 — 정규장 체결 5분 집계(15:30 종가 체결은 15:25 봉) · 1초 배치 · 재시작 병합 · 평일 15:40 · 20:40 KIS 일별 1분봉으로 오늘 덮어쓰기 + 지난 1년(2026-11-16 — 국내 5분봉 보관 400일 · `kr-minute-backfill` 2만 호출 — 평일 16:20 · 매일 22:00 + 부팅 · 깸, 시세 창 밖에서만 · 다음 개장일 08:30 멈춤) 빈 날 백필(종가 봉 없는 날은 최근 개장일 5일까지만 — KIS 에 종가 1분봉이 없는 날이 있다, 2026-11-02)(회차 1,200 호출). 보관은 코인과 같은 30일(기획의 1년 → 정정) |
| FR-23 | 현재가 필드(상하한 · 기준가 · 시총 원 · 상태 · 경고 · PER/PBR/EPS/BPS · 52주 · 외국인 소진율) — 빈 값으로 덮지 않음 |
| FR-24 | 실시간 체결(정규장 09:00~15:30 것만) → 현재가 1초 반영 · SSE `GET /api/market/kr/stream`(사용자 JWT + 소유자, `event: status` · `tick` · 15초 하트비트) |
| FR-25 | WS 08:30~16:00 KST 개장일만(시간외 단일가 16:00~18:00 은 시간외 값이 현재가를 덮어 뺐다 — FR-27 과 함께 슬라이스 6) · 백오프 1→60초 · 재접속 2회째부터 승인키 재발급 |
| FR-29 | 당일 시가 · 고가 · 저가 — `kr_stock_quotes.open/high/low_price`(nullable). KIS 현재가 `stck_oprc` · `stck_hgpr` · `stck_lwpr`(0 은 null) · 실시간 `H0STCNT0` 7 · 8 · 9 필드(틱은 null 로 덮지 않음). 응답 `openPrice` · `highPrice` · `lowPrice` |
| FR-36 | 장 밖에도 시세가 한 번도 없는 유니버스 종목은 현재가를 받는다(시간외 단일가 중 제외) — 밤에 처음 기록한 보유가 아침까지 평가 0 으로 남던 것(통합 확인에서 발견) |
| FR-40~46(서버 몫) | 상태 배지 · 상하한 도달 · 지연(`stale` = 시세 시간대 3분 초과) · 호가 단위 — 서버 판정, 원 정수 |
| FR-40 | 전 종목 일봉 — 상장 보통주(`ST` · 우선주 제외 약 2,450) 일봉을 시세 유니버스와 따로 받는다. 1회 백필 2년(필요 시 5년) · 매 거래일 장 마감 뒤 증분 1호출/종목. 모의 키 약 2건/s → 밤 · 휴장일 실행, 시세 폴링 · 실시간을 굶기지 않는다(시간대 분리). 휴장일은 `market_holidays` 로 건너뛴다. 정규장(`J`)만 — 코드 완료(`874ac75`) — `SyncKrFullDailyCandles` 상장 보통주(ST · 우선주 · 상폐 제외 2,605) 5년(사용자 결정 2026-10-09) · 증분 먼저 · 앞쪽은 거꾸로 140일씩 · 빈 페이지면 끝 · · 저장된 첫/마지막 봉이 진행 표시. 워커 2026-11-16: 시세 창(개장일 08:30~16:00) 밖에서만 — 평일 16:15 · 18:00 · 주말 08:00 + 부팅 · 깸, 다음 개장일 08:30 멈춤(`krBackfillWindow` · 맥이 평일 업무 시간에만 켜진다). 보관: 일봉 2년 정리에서 `kr_stock` 제외(안 그러면 받은 3년치를 다음 정리가 지운다). 실측: 깨어 있을 때 2.3건/s(3건/s · 동시 6) — 노트북이 잠들면 15분마다 몇 초만 돈다(2026-10-10, 1회차 605종목에서 멈춘 원인). 백필 완료 2026-10-11: 3회 · 2,600종목 · 286만 행, 남은 실패 5종목(EGW00201)은 밤 작업이 재시도 |
| FR-41 | 상장폐지 이력(오프라인 평가 전용) — 폐지 목록 · 폐지 전 종가 · 사유 · 승계 코드를 별도 표에. 화면 · API · BFF 경로 없음(원천 약관). 원천 · 이용 조건 확인이 착수 조건 — 보류 2026-10-26 — `FC-REQ-020` FR-8 보류(사용자 결정, 사유 · 다시 열 조건은 그쪽). 다시 열면 원천은 KRX OPEN API(오프라인 평가 전용 키라 `salt-forecast` 가 받는 쪽을 먼저 검토) |
| FR-42 | 수정주가 재작성 — 기업 행사(배당락 · 증자 · 감자 · 분할) 뒤 겹치는 구간 종가 비율이 다르면 그 종목 창을 다시 받는다 — 완료 2026-10-23(`95f8b92` · `9446210`) — 두 일봉 동기화(유니버스 15:45 · 전 종목 밤)가 마지막 봉 앞 14일부터 겹쳐 받아 확정 봉 종가를 대조(`findDailyRewrite`, 0.1% · 1원 넘게 다르면, 마지막 날은 장중 미확정이라 제외) → 첫 봉부터 다시 받아 한 문장으로 교체(`replaceDailyCandles`). 토요일 전 종목 회차는 앞쪽 끝 한 페이지도 대조(약 2,600 호출). 실데이터 44종목 회차: 재작성 10 · 252호출 · 4분 13초. KIS 원천이 수정하지 않은 병합 점프는 못 고친다(예측이 끊김으로 처리 — `FC-REQ-020` FR-10) |

### 목록 · 검색 · 관심 · 로고

| 항목 | 동작 |
|---|---|
| FR-13 | `GET /api/market/kr/search?q=` 마스터 전체 · 코드 접두 · 이름 부분 일치 · 시총 순 20건 |
| FR-30 | `GET /api/market/kr/assets` `sort`(`""`·`all`·`trade_value`·`change`·`price`·`name`) · `order`(`asc`·`desc`) · `period`(`""`·`realtime`·`1d`·`7d`·`1m`·`3m`·`6m`·`1y`) — 코인과 같은 값. 정렬은 offset/limit 전 유니버스 전체. `periodChange` = 현재가 / N거래일 전 일봉 종가 −1(1 · 5 · 21 · 63 · 126 · 250), 실시간은 `changeRate`(코인과 같음), 없으면 null · `change` 정렬은 null 마지막 |
| FR-31 | 관심 종목 `assetType: kr_stock` — 소유자만 · 마스터에 있는 코드만(이름은 마스터), 비소유자 · 없는 코드 같은 404 · 중복 409. 목록 가격은 `kr_stock_quotes`, 비소유자 목록엔 국내 주식 행 없음. 업비트 구독 심볼(`distinctSymbols("crypto")`)엔 안 들어감 |
| FR-32 | 로고(F011 FR-47) — 종목마다 출처를 판정해 저장(`ResolveKrStockLogos`, 매일 07:50 · 부팅): logo.dev 후보 도메인(DART 홈페이지 — 키 있을 때만) → 티커 → 둘 다 흐리면 `none`(화면 이니셜). 선명도 = 경계에서 1px 안에 바뀌는 몫의 중앙값, 기준 0.6. 출처만 저장(`kr_stock_master.logo_source` 등, 마이그레이션 `20261008120000_kr_stock_logo_source`)하고 주소는 읽을 때 지금 키(`KR_LOGO_DEV_TOKEN`, `pk_` 만)로 만든다. 크기 128px. FMP 제외(LS ELECTRIC 에 건물 사진). 국내 증권 · 포털 앱 이미지 서버 금지 — 완료(`aa9b1c3` · `0022da5` · `58f0c33`) — 50종목 티커 43 · 없음 7. DART(`DART_API_KEY`)는 코드만 있고 사용자가 쓰지 않기로(2026-10-08) |
| FR-35 | `GET /api/market/kr/assets?codes=`(쉼표 · 최대 100 · 형식 검증) — 보유 요약 이름 · 로고. 유니버스가 100을 넘으면 첫 페이지에 보유가 없을 수 있다 |

### 거래 입력 · 보유 평가

| 항목 | 동작 |
|---|---|
| FR-33 | 거래 입력 `POST /api/portfolio/transactions` `assetType`(`crypto` · `kr_stock`, 기본 `crypto` — 기존 호출 무변경). 국내 주식은 소유자 · 마스터에 있는 6자리 코드만(`market` 공개 API `krStockListing` — 관심 종목 추가와 같은 404 · 503). 단가가 호가 단위 배수가 아니어도 받는다(F011 FR-42). 매도 보유 확인 · 재계산은 그 자산군. `DEFAULT_ASSET_TYPE` 상수 삭제(`SRV-REQ-006` 체크리스트 §6 의 "주식이 들어오면" 조건) |
| FR-34 | 국내 주식 보유 평가 — 서버가 가진 `kr_stock_quotes` 로 읽어서 평가(`KrStockQuoteSource` ACL). 기록 · 수정 · 삭제 직후 그 보유 · 시세 회차(`kr-quote-poll`) 뒤 전체(`RevalueKrStockHoldings`, 쿼리 3) · 부팅. 시세 없는 보유는 건드리지 않음(FR-90). BFF 업비트 반영(`/internal/update-prices`)은 `crypto` 만 |

### 코치 판단 · 채점 · 소유자

| 항목 | 동작 |
|---|---|
| FR-37 | 소유자 전용 — 종목 코치 404 `COACH_KR_STOCK_NOT_AVAILABLE` · 해설 `facts_unavailable` · 성적표 국내 주식 그룹 숨김(시세 경로와 같은 `FORECAST_OWNER_EMAILS`) |
| FR-60 | 지표 갱신이 국내 주식 시세 유니버스도 돈다(m5 · h1 · d1). 5분봉이 정규장 체결만 저장돼 h1 도 정규장만 묶이고 일봉은 거래일 봉만 있다 — 거를 것이 없다. 유니버스 실패는 코인 지표를 막지 않는다 v2(11-10): 지표 덮음 = 지금 유니버스 전부(보유 · 관심 포함 빠짐 0) — 고침 주인 `SRV-REQ-057` (`FEATURE-017` v2) |
| FR-61 | `signalType = kr_stock.<mode>.<action>`. 코인 행 그대로 · 접두 없음 = 코인. 성적 · 게이트 · 성적표가 그룹 키로 갈려 국내 주식 표본만 센다. v2(11-10): 국내 행도 `judgment_ledger` 에 남긴다(국내 단타 채점 시작 · `rule-ic-kr@1`) (`FEATURE-017` v2) — 완료(v2) 2026-11-10 `c8de7501` — `judgment_ledger.asset_class`(마이그레이션 `20261110220000` · 기존 178행 crypto · 기본값 없음) · 국내 50종목 × 두 모드 100행 첫 발행 · 표본 조건은 스냅샷과 같은 `krSampleNotReady`. 코인 rule-ic@1 라이브는 `asset_class = 'crypto'` 만 |
| FR-62 | 종목별 일봉 ≥ 120 거래일 + 일봉 지표 전엔 v2(11-10): 판단은 나가고 꼬리표 `{reason: insufficient_history, have, need}` (`FEATURE-017` v2) + `history { ready, dailyBars, requiredDailyBars, dailyIndicator }`. ③ 표본 20 은 기존 `insufficient_sample`(국내 주식 그룹). 코치 상세 `excluded` = `insufficient_history` \| `symbol_judgment_only` + `progress`(`no_realtime_data` 삭제). 이력이 모자란 종목은 표본도 남기지 않는다 |
| FR-63 | v2(11-10): 국내 단타를 연다 — 꼬리표와 함께 보이고 원장에 남겨 다음 거래일 종가로 채점, 사전등록 `rule-ic-kr@1` (`FEATURE-017` v2) — 완료(v2) 2026-11-10 `326a0553` — 국내 두 모드 스냅샷 · 다음 거래일 종가(`krScalpExitDays` — 평일 봉 하나, 없으면 사흘 뒤 휴장 → 다음 평일) · 금토일 같은 다음 거래일이면 안 남김. 첫 라이브 50건(11-10 16:54) · 과거 검산 99,870(`signal-skill@1`). `rule-ic-kr@1` 은 FC-REQ-028 FR-6 |
| FR-64 | 채점 = 만기일(판단 + 30일, KST 날짜) 이전 마지막 거래일 종가(`closeAtOrBefore`). 16시 KST 전엔 채점 안 함, 평일인데 그날 봉이 없으면 사흘 기다린 뒤 직전 거래일(평일 휴장). 왕복 비용 env `KR_STOCK_ROUND_TRIP_FEE_RATE`(기본 0.0023) — 적중 경계 · 기저율(성적표 SQL `CASE`) · 사이즈 수수료(절반씩) — 완료(`c4580b8` · `f410c42`) — 2026-10-26 FR-44 로 env 를 수수료 한쪽(`KR_STOCK_COMMISSION_RATE_PER_SIDE`) + 매도일 거래세 표로 나눴다 |
| FR-65 | 성적표 그룹 `assetClass` — 국내 주식 그룹은 소유자에게만 |
| FR-66 | 신선도를 거래일로 — 종가 확정(16시) 기준 마지막 장보다 1 거래일 넘게 밀리면 `stale_inputs`(기획의 `stale_data` → 기존 사유 재사용) v2(11-10): 막지 않고 꼬리표 `stale_inputs`("n일 전 값") (`FEATURE-017` v2) |
| FR-43 | 코치 판단 국내 파라미터 — 추세 · 모멘텀 규칙은 국내 채점 풀 재검증 전 렌더 금지(국내 개별 종목은 반전 우세), 평가 지평 ≥ 20거래일 — 완료 2026-10-26(사전등록 `kr-judgment-backtest@1` `84ee294` → `1a571d0` 실행 · `052b2b9` 화면 경로) — 같은 규칙(`scoreModeDecision` · market `calculateIndicators` 그대로)을 서버 5년 일봉 · `kr-universe@1` · 30일 간격으로 되돌려 채점, `sample_origin='backtest'` 51,305행. 결과 51,305 표본 · 48개월(2022-10 ~ 2026-09) · 피하기 적중 61.0% vs 풀 기저율 57.7% → +3.3%p(달 블록 95% +1.3 ~ +5.4, 플라시보 귀무 +1.7%p · p 0.001) · 관망 58.7%. 국내 판단 유형마다 라이브 ≥ 20 이면 라이브, 아니면 백테스트(표본 ≥ 20 · 판단 달 ≥ 12)를 `sampleOrigin: backtest` 로 — 합산 없음 · 코인 · 성적표 · 해설은 라이브만. 규칙은 반전형(하락 · RSI 저점 → 관찰, 과열 → 피하기)이라 추세 · 모멘텀 규칙 이식 없음 · 장기 점수 최대 64 라 '모아가기 후보'는 나오지 않는다. 지평 30일 ≈ 21거래일(≥ 20). 리포트 `requirements/reports/backtests/kr-judgment-backtest-2026-10-26.md` 후속(사용자 결정 2026-10-26, `3ad76b4`): 성적표 · 해설도 같은 출처 선택(해설 LLM 입력엔 성적 숫자 없음 — 카드에 출처) · 판단 사례에 종목 `name` · `logoUrl`(market `assetLabels` — 국내는 마스터 전체) · 같은 시각 사례 순서를 종목 코드로 고정(카드와 성적표 사례가 달랐다) |

### 리스크 · 사이즈 · 행동 · 복기

| 항목 | 동작 |
|---|---|
| FR-38 | 리스크 예산 · 사이즈 · 계획 연결에 국내 주식 — 보유 · 거래(365일)를 코인 + 국내 주식으로(미국 주식 제외), 예산 % 분모도 둘의 합. 계획은 국내 주식 거래에 연결된다. 행동 분석은 코인 그대로 — 완료(`f410c42`) — 2026-10-26 정정: "행동 분석은 코인 그대로"는 FR-47 후속으로 바뀌었다 — 판정 배치 · 미러가 국내 거래도 따로 본다 |
| FR-39 | 전망 읽기에 국내 주식 — `PrismaForecastReader` 가 `KRW-X` 와 `X` 두 키를 묻고 걸린 행 키로 자산군을 안다(6글자 코인 때문에 코드 모양으로 추측 안 함). 국내 주식 일봉 `open_time`(거래일 00:00 KST) → 그날 00:00 UTC(+9h) · 범위 필터는 9시간 넓게 읽고 보정 뒤 가른다. `GetSymbolForecast` 보유는 카드 행의 자산군으로. 효과: 사이즈 변동성 타깃 · 리스크 예산 · 익절 계획이 국내 주식 σ · 일봉을 받는다 |
| FR-44 | 비용 — 연도별 거래세 표(2025 이전 · 2026~ 0.20%) + 수수료, 명시 왕복 0.207~0.237%. 암묵 비용은 "가정" 파라미터. 세금은 "세전" 명시 — 완료 2026-10-26(사전등록 `kr-judgment-backtest@2` `00cd7c1` → `29caa3f` 구현 · `4527fc5` 실행) — 거래세는 매도일(KST) 구간 표 `KR_STOCK_SELL_TAX`(2021~22 0.23 · 2023 0.20 · 2024 0.18 · 2025 0.15 · 2026~ 0.20%, 코스피 = 거래세 + 농특세 · 코스닥 단일 — 두 시장 합계 같음), env 는 수수료 한쪽만 `KR_STOCK_COMMISSION_RATE_PER_SIDE`(기본 0.000186 = 0.015% + 유관기관 0.0036% → 2026 왕복 0.237%, 우대 0.207% 는 env 로). 채점 `judgeOutcome` 은 채점 시각 기준 · 기저율 SQL `costSql` 은 `evaluated_at` KST 날짜로 같은 표를 펼친다. 사이즈 손실은 거래세를 청산 금액에만(전엔 왕복 절반을 진입에도) · 응답 `assumptions.sellTaxRate`(코인 `null`). 백테스트 @2 = 표본마다 매도일 비용 — @1 대비 판정 6 · 풀 39 / 51,305 바뀜, 피하기 초과 +3.29% 그대로. 암묵 비용(스프레드 · 슬리피지)은 넣지 않음 — 근거 수치 없음(권고 18 "약"), 리포트 · 화면에 "빼고 계산" 명시. "세전"은 화면 문구 대신 리포트에만 — 사이즈 손실엔 양도세가 없다(소액주주 비과세) |
| FR-45 | 사이즈 · 1회 최대 손실 — 손절 체결 가정 손실 · 일 −30% 갭 손실 · 과거 최악 갭 분위수를 나란히(VI · 정지 · 연속 하한가 때 손절 미체결 가능 문구) — 완료 2026-10-26(`dfb2d1b`) — `POST /api/coach/size-check` 응답 `gapScenarios`(국내 주식 매수 + 손절가만): `limitDown`(손절가 바로 위에서 다음 날 하한가 −30% 로 열린 경우) · `historicalGap`(그 종목 최근 5년 밤사이 갭 = 시가 ÷ 전일 종가 하위 1%, `worstGapRate` · `sample` · `since` 같이) · `noteCode: stop_may_not_fill`. 갭은 손절가 기준(진입가 기준이면 손절가를 깊게 둔 사람에게 손절 손실보다 작은 갭 손실이 나온다). 시가 ÷ 전일 종가 0.69~1.31 밖은 원천 끊김이라 제외(예측 `kr_breaks` 와 같은 근거) · 표본 250 미만이면 하한가 줄만 · 분포는 DB `LAG` + `percentile_cont`(인덱스 · 5ms). 변동성 역비례 크기는 이미 "참고 비중" 숫자로만 나간다(목표 아님) — 그대로. 실데이터 삼성전자 하위 1% −5.0% · 최악 −10.9% · 1,220거래일 |
| FR-46 | 코인 + 국내 주식 위험 합산 — 상관 1 상한과 최근 실현 상관 두 값을 범위로, 코인을 KRX 종가 시각에 정렬 · 365/252 환산 — 완료 2026-10-26(`3fb9bf6`) — `GET /api/coach/risk-budget` `gauges.portfolioVolatility`(`domain/policy/portfolioVolatility`). 범위 = 실현 √(wᵀΣw) ~ 상관 1 가정 Σwσ(연). 국내 주식을 들고 있으면 KRX 거래일 축(국내 봉 날짜 합집합, 최근 250일) · 코인은 KRX 종가 시점에 알 수 있던 마지막 일봉 종가(그날 09:00 KST — as-of, 6.5시간 근사 · 시간봉 보관 없음) · 주말 코인 변동은 다음 거래일 수익률에 쌓임 · √252. 코인만이면 달력일 · √365. 코인 몫 · 국내 몫 수익률 상관 `crossCorrelation` · 이력이 축을 못 채운 종목은 빼고 `coveredWeight` · 국내 종가 비율 0.69~1.31 밖인 날은 행째 제외 · 정지일은 직전 종가(수익률 0) · 수익률 < 60 이면 `insufficient_data`. 판정 · 막음 없음(목표 변동성과 나란히만). 실측(최근 250거래일): BTC/삼성전자 50:50 실현 47% ~ 상한 58% · 상관 0.24, BTC+ETH/삼성+하이닉스 52 ~ 66% · 0.28, BTC/카카오+현대차 36 ~ 49% · 0.25 |
| FR-47 | 행동 미러 국내 — 거래일 창, 순위 회전율 → 처분효과 → 추격 매수(40거래일) → 복권형 비중 — 완료 2026-10-26(`fdf8ed1`) — `GET /api/coach/mirror/kr-stock`(`GetKrBehaviorMirror`, 코인 미러와 따로 · 소유자 전용 404 `COACH_KR_STOCK_NOT_AVAILABLE`). 국내 거래만 읽고 거래 시각을 KST 벽시계로 옮겨 일봉에 붙인다(화면이 지난 날짜를 00:00 KST = 전날 15:00 UTC 로 저장 — UTC 로 붙이면 하루 앞 거래일). ① 회전율 = 최근 250거래일 (매수 + 매도 대금) ÷ 2 ÷ 보유 거래일 종가 평가금 합(일 단위 — `TURNOVER_BASELINE` 과 같은 단위) ② PGR · PLR(휴장일 매도는 직전 거래일 종가) · 보유 거래일 + 매수 다음 거래일 매도율(이익 · 손실, KCMI 41% · 22% 참고 — 정의 원문 미확인) ③ 매수 직전 40거래일 종가 상승률 평균 · 중앙값(KCMI 25.8% 참고, 봉 41개 미만 · 종가 비율 0.69~1.31 밖은 제외) ④ 복권형 = Kumar(2009) 총변동판(지난달 말까지 6개월, 주가 < 중앙값 · 변동성 > 중앙값 · 왜도 > 중앙값, 국내 전 종목 단면 · 수익률 ≥ 100) — 최근 365일 매수 대금 몫 + 같은 단면의 복권형 종목 비율. 단면은 `market` `krDailyReturnProfiles`(price_history SQL 0.58초) · 코치 어댑터가 구간 캐시(지난 구간은 안 바뀐다). 신용 사용 입력은 범위 밖(리서치 결정 사항). 후속(사용자 2026-10-26 "다 해야", `5575290`): 판정 배치가 코인 · 국내를 따로 되감는다 — 결과 저장소에 자산군 필터(청산 거래의 `asset_type`, DDL 없음 · 기본 코인), 계획은 그 자산군 거래에 연결된 것만, 국내 회차는 일봉을 실제 KST 하루 축으로(`toKrBarClock` — 00:00 KST 매수에 전 거래일 종가를 "산 뒤"로 세지 않게). 국내 미러에 계획 지킴 · 태그 손익 · 연승 · 시간대 · 손실 비대칭 · `outcomeCount` 추가, `GET /api/coach/outcomes?assetType=kr_stock`, 입력 중 행동 미리보기가 그 종목 자산군 원장 · 결과 · 편도 수수료로 |
| FR-48 | 월간 복기 국내판(F009 FR-28 확장) — 같은 복기 엔진 · 같은 모양, 국내 거래 · 결과 · 연결 계획 · "오를 확률" 계획만, 거래일 축, 코인판과 따로 저장 — 완료 2026-10-26(슬라이스 7f) — `GET /api/coach/review/monthly/kr-stock`(`GetMonthlyReview` `assetType: kr_stock`, 소유자 전용 404 `COACH_KR_STOCK_NOT_AVAILABLE`). 저장은 `monthly_reviews.asset_type`(`DB-REQ-031` FR-11 개정, 기본 `crypto`) — 자산군마다 한 벌 · 고치지 않는다. 거래 · 결과 `closedAt` · 계획 시각 · `now` 를 KST 벽시계로 옮겨 계산한다(`loadTradeHistory` `krClock: "trades"` — 날을 걷는 `walkPortfolioDays` 가 UTC 날 경계라서. 판정 배치는 반대로 봉을 옮긴다). IPS 이탈 · 보유 대비는 거래일만 걷고(`walkPortfolioDays` · `benchmarkMirror` `tradingDays`), 익절 · 손절 보유는 거래일(`krClosingHoldings`), 휴장일 매도 장부 손익은 직전 거래일 종가(`carryForward`). 저장 시각(`from` · `to` · 빗나간 예측)은 실제 시각. "오를 확률" 계획은 종목 시세의 자산군으로 가른다(모르면 코인) — 코인판도 이제 국내 계획을 채점하지 않는다. 빗나간 예측 종목 이름은 읽을 때 `assetLabels` 로 붙인다(`brier.recentMisses[].name`). 월초 배치(06:40)가 두 자산군을 돈다. 후속(사용자 "베스트 케이스로", 2026-10-26): IPS 이탈(월 손실 예산 · 한 종목 상한)은 두 자산군 합산(그달 말까지 코인 · 국내 거래가 다 있을 때, 리스크 예산 게이지와 같은 범위) — KST 날짜 축, 코인 가격은 그날 09:00 KST 에 닫힌 일봉(as-of, FR-46 과 같은 규칙), 코인 시장은 매일이라 달력일. 두 판에 같은 값(`ipsDeviation.scope: all_assets`, `combinedIpsSource`). 한 자산군만이면 그 판 계산 그대로(`asset_type`, 코인 전용 결과 무변경). 합산 전에 저장된 복기는 `asset_type`. 소비처 `BFF-REQ-040` FR-26 · `FE-REQ-041` FR-30 |

### 부가 수집 · 호출 우선순위

| 항목 | 동작 |
|---|---|
| FR-49 | 국내 지수 요약(F011 FR-48) — 코스피 · 코스닥 현재값 수집 · 저장 · 읽기. 보일 지수 · 순서는 env — 완료 2026-10-26(슬라이스 6, `72e16ad`) — KIS `FHPUP02100000`(조회 TR 허용 목록 추가). `PollKrIndices` 가 `kr-quote-poll` 회차 끝(보유 평가 뒤)에서 돈다: 정규장 매분 · 장전/장후 시간외 종가 5분 · 그 밖엔 기동 1회와 저장값 없는 지수만. 저장 `kr_index_quotes`(`DB-REQ-033` FR-7). `GET /api/market/kr/indices`(소유자 404) — 저장값만, 설정 순서, 못 받은 지수는 빠짐, `stale`(시세 시간대 3분 초과 — 현재가와 같은 기준). 이름은 도메인 표 `KR_INDEX_NAMES`(0001 코스피 · 1001 코스닥 · 2001 코스피 200), env `KIS_SUMMARY_INDICES`(기본 `0001,1001`) 중 모르는 코드는 조립 지점이 버린다. 실측 10-26: 코스피 5469.47 −80.83 −1.46% · 상승 101 · 하락 792 |
| FR-50 | 종목 투자자 순매수(F011 FR-29) — 개인 · 외국인 · 기관 일별 수량 · 금액 수집 · 저장 · 읽기 — 완료 2026-10-26(슬라이스 6, `72e16ad`) — KIS `FHKST01010900`(최근 30거래일 · 금액 백만 원 — 삼성전자 외국인 −1,002,291주 × 213,500 ≈ −2,139억 = `-213891` 로 확인). `SyncKrInvestorFlows` 평일 18:40(`kr-investor-flows`) — 유니버스(보유 → 관심 → 시총) 종목마다 30거래일을 덮어쓴다(잠정치가 다음 날 확정치로). 당일 행은 18:00 KST 뒤에만(`isSettledInvestorDay`), 휴장일은 건너뜀, 빈 칸 행은 버린다(0 으로 안 채운다). 저장 `kr_stock_investor_flows`(`DB-REQ-033` FR-8). `GET /api/market/kr/:code/investors?days=`(1~30, 기본 20 · 소유자 404 · 마스터에 없는 종목 404) — 저장값만, 기간 합계를 서버가 낸다(행 없으면 `null`), 수량은 문자열(BigInt). 실측: 50종목 · 1,450행 · 39초(16:21, 당일 행 제외) 개정 2026-10-27(슬라이스 6b): 10-26 18:40 회차가 맥 수면으로 사라졌다(node-cron `missed execution` — 다시 돌리지 않는다) → `catchUp`(FR-53) + 이어 받기 — 가장 최근 18:00 확정(`latestInvestorSettleAt`) 뒤 저장한 종목은 건너뛰고(`investorFlowCodesCollectedSince`), 평일 18:40 · 21:40 두 회차(21:40 은 양보 · 놓친 종목만, 다 받았으면 호출 0) |
| FR-51 | 호가 10단계(F011 FR-28) — 매도 · 매수 각 10단계 잔량 · 총잔량 · 접수 시각 — 완료 2026-10-27(슬라이스 6b, `7c2e352`) — KIS `FHKST01010200`(조회 TR 허용 목록 추가, 10-27 10:11 삼성전자 실측 응답으로 해석 — `askp1` 최우선 매도 · `bidp1` 최우선 매수 · 가격 0 단계는 뺌 · `aspr_acpt_hour` 오늘 KST, 자정 넘으면 어제). `GET /api/market/kr/:code/orderbook`(소유자 404 · 마스터 밖 404) — 저장하지 않는 요청 시점 조회(국내 읽기 "저장값만" 원칙의 예외: 10초면 낡는 값) · 종목별 10초 캐시(`KR_ORDERBOOK_CACHE_MS`, 프로세스 메모리 · 무효화는 시간뿐) · 겹친 요청 KIS 1회 · KIS 실패면 받아 둔 값 `stale: true`, 없으면 `available: false` 빈 호가(500 아님). 화면이 기다리는 조회라 폴링 줄(FR-53 우선순위 1)에 선다 — 장중 실측 0.4~3.5초. 가격 원 정수 · 잔량 문자열(BigInt) |
| FR-52 | 시간외 단일가(F011 FR-27) — 정규장 현재가와 따로 — 완료 2026-10-27(슬라이스 6b, `7c2e352`) — KIS `FHPST02300000`(장중엔 전부 0 — 10-27 10:12 실측). `PollKrAfterHours` 가 `kr-quote-poll` 회차 끝(지수 뒤)에서 돌고 16:11 … 18:01(체결 10분마다 그 1분 뒤 · 오늘이 개장일 = 마지막 정규장 마감이 오늘)만 유니버스를 받는다. 가격 0(체결 없음)은 `null` → 쓰지 않는다(앞 회차 값이 마지막 시간외 값). 등락은 부호 칸(`*_sign` 4 · 5 하락)으로 방향. 부가 줄(우선순위 3) · 한도 초과면 회차를 접는다. 저장 `kr_stock_quotes.after_hours_*`(`DB-REQ-033` FR-9 — 정규장 칸은 건드리지 않는 `UPDATE`). 응답 `quote.afterHours { price, change, changeRate, volume, at }` — 마지막 정규장 마감 뒤에 받은 것만(`krAfterHoursVisible`), 정규장이 열리면 `null`. 목록 · 상세 둘 다 |
| FR-53 | KIS 호출 우선순위(F011 FR-91 전체) · 놓친 cron 회차 — 완료 2026-10-27(슬라이스 6b, `be4a3c2` · `6d9d87d`) — ① 페이서 `run(op, priority)`: 출발 자리가 날 때마다 그 순간 기다리는 것 중 가장 작은 우선순위(같으면 요청 순서). `KIS_PRIORITY` 토큰 · 승인키 0 > 현재가 · 달력 · 호가 1 > 일봉 · 분봉 2 > 지수 · 투자자 · 시간외 3. 우선순위를 안 주면 0 = 예전 FIFO(Upbit 무변경). 나이 들이기 없음(부르는 쪽 동시 수가 묶여 높은 줄은 회차마다 빈다). ② 기본 `KIS_REQUESTS_PER_SECOND` 는 3 그대로 — 2 · 1.5 로 내려도 장중 초과율이 23 · 19 · 21% 로 안 줄어 되돌렸다(체크리스트). ③ `schedule(..., { catchUp })` — node-cron `execution:missed` 를 받으면 깨어난 자리에서 한 번(60초 안 이벤트 합침). 국내 하루 몇 번 작업 6개(마스터 · 로고 · 달력 · 일봉 · 분봉 · 투자자)에 켬. 전 종목 일봉은 끔 — 멈춤이 "다음 07:20" 이라 낮에 따라 돌면 장중 한도를 태운다 |

### 응답 계약

| 항목 | 내용 |
|---|---|
| 새 경로 | `/api/market/kr/{session, assets, search, stream, :code, :code/chart}` — 전부 인증 · 소유자 전용, 비소유자 404 하나(존재도 알리지 않는다) |
| 기존 응답 | 기존 응답 · `MarketAsset` · 코인 경로는 같다(시세를 `kr_stock_quotes` 에 따로 둔 이유 — `DB-REQ-033`) |
| 오류 종류 | `ErrorKind.Unavailable`(503) — Shared Kernel 값 추가. 기존 값 매핑은 같다 |
| BFF 짝 | `BFF-REQ-040`(슬라이스 2) |

### 하지 않는 것

주문 · 계좌 · 잔고 · 체결통보 TR. 미국 주식. 실시간 호가 WS(`H0STASP0` — 슬롯을 두 배로 먹는다, 호가는 REST 10초 캐시로 대신 · FR-51). 동시호가 예상체결가(`antc_cnpr`). 호가 저장 · 이력. 투자자 순매수를 예측 피처로 쓰는 일(채택은 채점이 정한다 — `FC-REQ-020`).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 상태 열 · 계약 이력 · 기획 정정 · 배너를 여기로 옮기고, 취소선 안 내용은 옛 표기로 적었다
  - 배너(v2 대체, 2026-11-10): **v2 대체 (2026-11-10, `FEATURE-017` v2 · `ADR-010` v2)** — 종목 판단은 숨기지 않는다: 판단 · 관측 · 성적 · 실패사례는 늘 나가고 예전 막힘 사유는 꼬리표 `caveats[]`. 3종은 늘 다 있어야 한다 — 비면 막지 않고 과거 검산으로 채운다. 이 문서에서 바뀐 FR: FR-11 · FR-60 · FR-61 · FR-62 · FR-63 · FR-66 (아래 그 자리에 표시). 저장 추천 카드 게이트 · 전망 게이트는 그대로. **재개 — FR-60 · 61 · 63**(국내 단타 개방 · 원장 국내 행 · 지표가 지금 유니버스 전부를 덮게 — 고침 주인 `SRV-REQ-057`), FR-11 도 같이 재개.
  - 배너(2026-10-29 전수 조사): "BFF 짝 `BFF-REQ-040` — 아직 소비처 없음"은 지난 일 — `bff/src/services/app-kr-stock.service.ts` · `websocket/managers/kr-stream.manager.ts` 가 소비한다 FR-3 허용 TR 5개 이후 FR-49~53 이 `FHPUP02100000` · `FHKST01010900` · `FHKST01010200` · `FHPST02300000` 을 더했다 — 현재 목록은 `KisClient` `KIS_QUERY_TR`(코드가 진실)
  - 사용자 요구(2026-10-07): "국내 주식도 실시간 워커", "국내 주식이랑 비트코인 다 같은 기능", "최적화까지 다 해서 성능 개선"
  - 옛 Summary: 국내 주식을 코인처럼 보려면 서버 DB 에 시세 · 일봉 · 5분봉이 먼저 쌓여야 한다. 슬라이스 0 · 1 은 그 재료를 만든다 — KIS 조회 TR 만 부르는 클라이언트, 종목 마스터 · 개장일 달력 · 일봉 2년 · 1분 현재가 · WS 실시간 체결 · 5분봉 집계, 저장값만 읽는 `/api/market/kr/*`. 화면은 없다(BFF 슬라이스 2 · 화면 슬라이스 3)
  - 구현 상태(옛 상태 열): FR-1 완료(`ee38042` · `7689823`) · FR-2 완료(`ee38042`) · FR-3 완료 · FR-4 완료 · FR-5 완료 · FR-6 완료 · 실측 · FR-90 완료 · FR-92 · 94 완료(`89ff9d9`) · FR-93 완료 · 가짜 서버 테스트 · FR-11 재개(v2) · FR-12 완료(`7689823`) · FR-20 완료 · FR-21 완료(`89ff9d9`) · FR-23 완료 · FR-24 완료 · FR-25 완료(`2eb3f85`) · FR-29 완료(`f136b6d`, 슬라이스 3 — 화면이 코인과 같은 5열) · FR-36 완료(`2449834`) · FR-40~46(서버 몫) 완료 · FR-13 완료 · FR-30 완료(`f136b6d`) · FR-31 완료(`f136b6d`) · FR-35 완료(`13cde7e`) · FR-33 완료(`422bc14`) · FR-34 완료(`422bc14`) · FR-37 완료(`c4580b8`) · FR-60 재개(v2) · FR-62 완료(`c4580b8`) · FR-65 완료(`c4580b8`) · FR-66 완료(`c4580b8`) · FR-39 완료(`e6b9983`, 슬라이스 5b). 국내 주식 변동 범위 화면은 열지 않는다 — 실력 검증 전(FC-REQ-020)
  - 옛 표기(취소선): 완료(`422bc14`, 슬라이스 3b) · 미래는 `calendarKnown=false` · 지난 30일 · **지난 29일(정리가 아직 안 지운 날 — 정정 2026-11-02)** · 07:20 KST 멈춤 · 평일 18:00 · 주말 08:00 · 완료(`f5bf406`) — 로컬 49 · 49 · 50종목, 342종목 3.1초 · 판단 원장(`judgment_ledger`, rule-ic@1)은 코인만 그대로 · 완료(`c4580b8`) · `blockedReason: insufficient_history` · 장기만. 단타는 스냅샷 없음 · 화면 `mode_not_open` · 기본 모드 장기
  - 기획 정정: `MarketAsset` 확장 → `kr_stock_quotes` 별도 표 (이유: 코인 경로가 자산군을 안 거른다(상폐 처리가 6시간마다 국내 주식을 끔 · 업비트에 6자리 코드 · 비소유자 시장표 노출))
  - 기획 정정: SSE 내부 토큰 → 사용자 JWT + 소유자 판정 (이유: 기존 SSE 와 같은 방식 · 새 비밀값 없음. 소유자 전용이라 BFF 가 소유자 연결에 붙어 받으면 된다)
  - 기획 정정: 휴장일 = KIS 조회 → 일봉 역산 + 오늘 관측 + KIS 시도 + **KRX 공시 표(미래, 2026-10-30)** (이유: 이 앱 키로 `CTCA0903R` 가 `EGW02004` — 미래 휴장은 거래소 연간 공시를 상수 표로)
  - 기획 정정: 5분봉 1년 백필 → 30일 (이유: 5분봉 정리가 자산군 구분 없이 30일을 지운다 — 코인과 같은 보관)
  - 기획 정정: 유니버스에 보유 → 슬라이스 3b (이유: `kr_stock` 보유 행이 생길 수 없었다(입력 DTO 미지원) — 3b 에서 입력과 함께)
  - 기획 정정: 보유 평가는 BFF 가 밀어 넣는다(코인과 같게) → 서버가 저장 시세로 읽어서 평가 (이유: 국내 주식 시세는 서버가 이미 갖는다 — BFF 를 거쳐 되돌려 받을 이유가 없다)
  - 계약 이력: 슬라이스 7f 후속(FR-48, 2026-10-26): 복기 `ipsDeviation.scope` **추가**(`all_assets` · `asset_type`, 옛 행은 `asset_type`). 코인 · 국내 거래가 다 있는 사용자는 코인판 IPS 숫자가 합산으로 바뀐다(새로 만드는 복기만). 소비처 `BFF-REQ-040` FR-26 · `FE-REQ-041` FR-30
  - 계약 이력: 슬라이스 7f(FR-48, 2026-10-26): `GET /api/coach/review/monthly/kr-stock` **신설**(소유자 전용 404). 기존 `/api/coach/review/monthly` 응답에 `assetType: "crypto"` **추가만** · `brier.recentMisses[].name` 추가(코인판 `null`). DDL 1건(`monthly_reviews.asset_type`, 롤백 SQL 은 마이그레이션 머리). 코인판 복기가 국내 계획을 더는 채점하지 않는다(이미 저장된 복기는 그대로). 소비처 `BFF-REQ-040` FR-26 · `FE-REQ-041` FR-30
  - 계약 이력: 슬라이스 7e(FR-46, 2026-10-26): risk-budget 응답 `gauges.portfolioVolatility` **추가만**(기존 필드 무변경). 일봉 조회가 하나 늘었다(시나리오 구간 + 최근 400일). 소비처 `BFF-REQ-040` FR-25 · `FE-REQ-041` FR-29
  - 계약 이력: 슬라이스 7d 후속(FR-47, 2026-10-26): `/api/coach/outcomes` `assetType` 쿼리 **추가**(없으면 코인 — 기존 무변경) · 국내 미러 응답에 배치 결과 구역 **추가**. 판정 배치가 국내 거래에도 결과 · 준수 라벨을 쓴다(그전엔 코인 회차가 국내 연결 계획 라벨을 `null` 로 덮었다). DDL 없음
  - 계약 이력: 슬라이스 7d(FR-47, 2026-10-26): `GET /api/coach/mirror/kr-stock` **신설**(소유자 전용 404) — 기존 `/api/coach/mirror` 무변경(코인만). `market` 공개 API `krDailyReturnProfiles` 추가 · `walkPortfolioDays` 거래일 옵션 · `dispositionMirror` `carryForward` 옵션(코인 경로 무변경). DDL 없음. 소비처 `BFF-REQ-040` FR-24 · `FE-REQ-041` FR-28
  - 계약 이력: 슬라이스 7c(FR-44, 2026-10-26): size-check `assumptions.sellTaxRate` **추가**(코인 `null`). 국내 `assumptions.feeRatePerSide` 는 값 의미가 바뀐다 — 왕복 절반(0.00115) → 수수료 한쪽(0.000186). 사이즈 손실 · 갭 줄 금액이 국내만 약간 준다(005930 10주 손절 −102,185 → −102,153). env `KR_STOCK_ROUND_TRIP_FEE_RATE` → `KR_STOCK_COMMISSION_RATE_PER_SIDE`(설정한 곳 없음). backtest 행 51,305 를 @2 로 교체(DDL 없음). 소비처 `BFF-REQ-040` FR-23 · `FE-REQ-041` FR-27
  - 계약 이력: 슬라이스 7b(FR-43, 2026-10-26): 판단 응답 `trackRecord.sampleOrigin`(live · backtest) **추가** — 기존 필드 무변경. 판단 · 추천 기저율 정정(`alwaysUpRate` · `excessWinRate` 값만 — 행동 무관 풀, `186876f`). 새 행 `symbol_judgment_snapshots` backtest 51,305(DDL 없음, 지우면 되돌림). 소비처 `BFF-REQ-040` FR-21 · `FE-REQ-041` FR-25
  - 계약 이력: 슬라이스 7(FR-45, 2026-10-26): size-check 응답에 `gapScenarios` **추가만**(코인 · 매도 · 손절가 없음은 `null`) — 기존 필드 무변경. `market` 공개 API `overnightGapStats` 추가. 소비처 `BFF-REQ-040` FR-20 · `FE-REQ-041` FR-24. 마이그레이션 없음
  - 계약 이력: 슬라이스 3b(2026-10-08): 거래 입력 `assetType`(선택 · 기본 crypto) · `assets?codes=` 추가. 기존 응답 무변경. 소비처 `BFF-REQ-040` FR-15 · 16. 마이그레이션 없음
  - 계약 이력: 슬라이스 3(2026-10-08): `assets` 쿼리 3개 · 시세 행 `openPrice` · `highPrice` · `lowPrice` · `periodChange` 추가(기존 필드 무변경) · 관심 종목 DTO `assetType` 에 `kr_stock`. 마이그레이션 `20261008100000_kr_stock_quote_ohlc`(`DB-REQ-033`). 소비처 `BFF-REQ-040` FR-11~13 · `FE-REQ-041`
  - 계약 이력: 슬라이스 4(2026-10-08): **BREAKING(응답)** — 코치 상세 `excluded[].reasonCode` `no_realtime_data` 삭제 → `insufficient_history` · `symbol_judgment_only` + `progress` / 판단 `blockedReason` 에 `mode_not_open` · `insufficient_history`, `modes.*` 에 `assetClass` · `history` / 성적표 그룹 `assetClass` / 상세 `assetType` 에 `kr_stock`. 새 env `KR_STOCK_ROUND_TRIP_FEE_RATE`. 마이그레이션 없음(`signal_type` 문자열 접두). 소비처 `BFF-REQ-040` FR-17~19 · `FE-REQ-041` FR-19~22
  - 계약 이력: 슬라이스 6b(FR-51 · 52 · 53, 2026-10-27): `GET /api/market/kr/:code/orderbook` **신설**(소유자 전용 404). 국내 시세 응답(목록 · 상세)에 `quote.afterHours` **추가만**(기존 필드 무변경). DDL `kr_stock_quotes` nullable 칸 5개(롤백 SQL 은 마이그레이션 머리). env 무변경(기본 속도를 내렸다 되돌렸다). 소비처 `BFF-REQ-040` FR-29 · 30 · `FE-REQ-041` FR-33 · 34
  - 계약 이력: 슬라이스 6(FR-49 · 50, 2026-10-26): `GET /api/market/kr/indices` · `GET /api/market/kr/:code/investors` **신설**(소유자 전용 404). 기존 응답 무변경. DDL 새 표 2개(기존 표 무변경, 롤백 SQL 은 마이그레이션 머리). env `KIS_SUMMARY_INDICES` 추가(기본값 있음). 소비처 `BFF-REQ-040` FR-27 · 28 · `FE-REQ-041` FR-31 · 32
- **2026-12-02**: KIS 한도 짝(`fix/srv-req-071-kis-rate-limit`) — `SyncKrStock.ts` `KIS 10분` 줄 끝에 감속 창을 켰을 때만 ` · 간격 N.NNs`. 기본 줄 무변경. 근거 `SRV-REQ-071`
- **2026-12-02**: 실행 원장 짝(`feat/srv-req-066-collector-run`) — `SyncKrStock.ts` 전 종목 일봉 · 5분봉 보정 · 큰 백필 건너뜀에 `reportRun`(남음 · 봉 · 시세 창) 한 줄씩 — 동작 변경 0. 근거 `SRV-REQ-066`
- **2026-12-01**: 워커 `kr-news-backfill` 회차가 구멍 메우기 먼저 · 남으면 1년 백필 건너뜀(`fix/kr-news-title-gap`, `SRV-REQ-064` FR-3) — 스케줄 무변경
- **2026-11-21**: 예측 짝(`fix/fc-kr-shifted-session`, 주인 `FC-REQ-009`) — 이 REQ 를 머리에 적은 `salt-forecast/store/prices.py` 에 `delete_bars_outside_hours`(수능일 · 새해 첫날 장 밖 5분봉). 예측 쪽 장 시간 표 `KRX_DELAYED_SESSIONS` 는 이 REQ 의 서버 표와 같은 날을 해마다 같이 더한다. 서버 코드 무변경
- **2026-11-21**: 날마다 다른 장 시간(`fix/kr-shifted-session`) — **불변식: 장 시간을 쓰는 곳(장 상태 · 시세 창 · 5분봉 보정 · 실시간 집계)은 모두 그날 값을 `krSessionBoundsOn` · `krRegularHoursOn` 로 읽는다.** 수능일(`KRX_DELAYED_SESSIONS` — 해마다 한 줄, 정규 10:00~16:30 · 시세 창 17:00) · 새해 첫 개장일(10:00 개장). 실측: 2026-11-19 5분봉이 09:30 · 09:35 동시호가 예상가 봉 + 15:25 에서 끝(68봉 — 16:30 종가 단일가까지 영영 못 받음, 거래량 일봉의 75%). 보정은 마감 1분 뒤부터 거슬러 받고 · 다 찬 날 = 그날 칸 수 − 8(새해 첫날 66칸 — 고정 70 이던 때 회차마다 다시 받음) · 종가 봉 판정은 마지막 버킷으로 · 원천을 받은 날만 장 시간 밖 봉 정리(`pruneMinuteCandlesOutside` — 인덱스 범위 스캔). `KrSessionView.regularHours`(내부용 — 응답 무변경). 2027-01-04 다음 개장 기대값 09:00 → 10:00 정정
- **2026-11-19**: Swagger 주석 고침(`fix/kr-stock-swagger-dup-401`) — 국내 주식 경로 셋에 `401` 응답이 두 번(옛 "인증 실패" + 게스트 판 — 2026-11-10 `SRV-REQ-056` 때 앞 줄을 안 지움)이라 YAML 이 깨져 **이 파일 전체가 API 문서에서 빠져 있었다**(부팅 로그에만 129회). 옛 줄 지움 · 문서 전체를 `failOnErrors` 로 만드는 시험 `swagger.test.ts`. 경로 동작 무변경
- **2026-11-18**: `SRV-REQ-057` FR-9 짝(`fix/kis-pacer-aging`) — `SyncKrStock.ts`(머리 주인) 5분봉 지난 날을 백필 줄로(유니버스 1년 `bulk` · 새 종목 `backfill`) · FR-40 전 종목 일봉이 5분봉 1년 백필보다 먼저. 굶김 원인 · 실측은 057
- **2026-11-17**: F008 슬라이스 24 2단계 확인 3회차 — 기존 현상 둘 고침(장중 · 재기동 뒤 504, DART 014 재시도)(`feat/f008-slice24-s2-earnings-window`) — 짝 — 예측이 국내 · 업비트 봉을 읽는 종목별 목록 · 최초 · 최신을 skip-scan 으로(`DB-REQ-017` 같은 날, 결과 같음)
- **2026-11-16**: **FR-40 결함 고침 — 전 종목 일봉 백필이 저녁 보조 수집을 굶김**(루트 `requirements/specs/in-progress/F017-v4-stage5-ontology-slice.md` 5b-3) — 백필이 '시세 창 밖'(저녁 포함)으로 옮겨 간 뒤(같은 날 `fix/kr-backfill-work-hours`) `dailyCandles` 가 늘 일봉 우선순위(3)라 투자자 동향(보조 4) 18:40 회차가 한 번도 못 나가 `kr_stock_investor_flows` 0행. 페이서는 나이 들이기가 없다. `dailyCandles(…, { backfill })` → 전 종목 백필만 백필 우선순위(5). 같은 원인 호출처: `fetchDailyRange` · `applyDailyPage` · 거꾸로 받기 — 셋 다. 장 마감 증분 · 새 종목 받기는 일봉 우선순위 그대로. 실측: 고친 뒤 50/50종목 1,500행 · 실패 0
- **2026-11-16**: **큰 백필 둘(FR-40 전 종목 일봉 · FR-21 5분봉 1년)을 "밤에만"에서 "시세 창 밖에서만"으로**(`fix/kr-backfill-work-hours`). 서버인 맥이 평일 업무 시간(~09:00–19:00)에만 켜져(사용자 2026-11-16) 밤 회차(18:00 · 22:00 · 주말 08:00 · 07:20 멈춤)가 다시 돌지 않았다 — 국내 전 종목 일봉이 50종목 · 2년에 멈춰 예측이 국내 모델을 맞추지 못한다(500거래일 필요). 불변식: **개장일 08:30~16:00 KST 엔 KIS 를 부르지 않고, 그 밖에서 깨거나 불리면 이어 받는다** — 판정은 도메인 `krBackfillWindow` 하나 · 유스케이스 안이라 cron · 부팅 · 깸 어느 길이든 같다. 시작 평일 16:15(일봉) · 16:20(분봉 — 장 마감 회차 15:40~16:05 뒤) + 기존 밤 · 주말 회차 + 부팅 · 깸(기다리지 않음), 멈춤 다음 개장일 08:30(07:20 은 07:30 마스터 몫이었는데 마스터는 KIS 한도를 안 쓰는 공개 파일). 5분봉 큰 백필은 장 마감 보정과 락 하나(`kr-minute-bars`). 한도는 페이서 하나라 겹쳐도 요청률 그대로. 테스트 `krBackfillWindow.test.ts`(경계 16 + 2주 5분 전수) · 유스케이스 창 거절 · 잠든 뒤 멈춤
- **2026-11-16**: **FR-21 창 1년 · 국내 5분봉 보관 400일**(F017 v4 순서 3a · 루트 `requirements/specs/in-progress/F017-v4-stage3-intraday-slice.md`) — 30일로 줄인 이유가 보관 정책이었다. 장중 기저율(`FC-REQ-028` FR-7) 이력을 위해 기획 원문(1년)으로. 밤 백필 회차 `kr-minute-backfill`(매일 22:00 · 2만 호출) · 장 마감 회차는 1,200 그대로
- **2026-11-13**: F017 v4 1d 짝(`SRV-REQ-053` FR-13) — market 공개 API `whyMovedCard` 에 `opts.cause`(기본 false — ③ 한 줄 배치는 그대로 원인 재료를 읽지 않는다) · 뷰에 `cause`(true 일 때만). main 과 나란히 942응답 대조 다른 곳 0
- **2026-11-13**: F017 v4 순서 1b 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): `krStock.routes.ts` 국내 why-moved Swagger 에 `cause`. 주인 REQ `SRV-REQ-053` FR-11 · 17 · `BFF-REQ-052` FR-6(앞당김) · `FE-REQ-063` FR-9
- **2026-11-12**: F016 단계 D(짝 — 이 REQ 가 머리 주인인 파일): BFF `app-kr-stock.service.ts`(머리 주인) `getWhyMoved` 가 ③ 한 줄을 병렬로 합친다(`BFF-REQ-051` FR-1) — 다른 국내 경로 변경 0
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — `GetKrStockNews` 항목에 `tag`(측정 태그 — 덧붙임, 실패면 null). 읽기 경로 · 범위(오늘 · 최근 7일)는 그대로
- **2026-11-11**: (1c): `feat/f017-s1c-collection`: F017 단계 1c(`SRV-REQ-057`): 국내 5분봉 보정이 부팅 · 깸에도 · 유니버스에 새로 든 코드는 직전 날 스냅샷과 비교해 그 자리에서 일봉 2년 + 5분봉 29일 · 슬롯 밖 장중 5분봉 10분마다 · 코인 장기 이력 꼬리표가 국내와 같은 `KrJudgmentHistory` 모양(`cryptoLongTermHistory`). 실측: 지난 5개장일 (종목, 날) 5분봉 < 70 → 0 · 11-06 · 11-09 종목 48 · 46 → 50
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: `market/application/api/index.ts` `assetQuotes` 국내 행에 `openPrice`(시가)를 싣는다 — 점검 K3. 기존 필드 무변경. 주인 REQ 는 `SRV-REQ-053` · BFF `BFF-REQ-052` · FE `FE-REQ-064`
- **2026-11-10**: 밤(FR-61): FR-61 v2 완료 — 판단 원장 국내 행 · 자산군 열(`c8de7501`)
- **2026-11-10**: 밤(1b): FR-63 v2 완료 — 국내 단타 원장 · 다음 거래일 종가(`326a0553`) · 국내 단타 과거 검산 99,870(`f38ca6ae`) · 국내 장기 과거 검산 라벨 `backtest_full`(스크립트 지우기 범위를 국내 장기로 좁힘). 화면 문구 "국내는 장기 판단만" 삭제(`f4ac1427`)
- **2026-11-10**: — F017 v2 단계 1(`d6105374` · `a65d6abf`) — FR-62 · 66 꼬리표 · FR-63 국내 단타 막음 삭제(원장 채점 · 다음 거래일 종가는 1b — 남음) · 국내 판단 실측 100/100 보임
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `bff/src/services/app-kr-stock.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `salt-server/src/coach/application/GetKrBehaviorMirror.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/coach/domain/policy/krStockJudgment.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/application/ReadKrStock.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/application/SyncMarketData.ts` — 504 5회차 — 봉 upsert 는 바뀐 행만(`IS DISTINCT FROM`) · 캔들 동시 10 → 4 · 표 자동 청소 2%(`DB-REQ-017`)
  - `salt-server/src/market/application/api/index.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/domain/KrStock.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/presentation/krStock.controller.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/presentation/krStock.routes.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
- **2026-11-10**: `market/application/api/index.ts` — 검색 모달 유스케이스 셋 조립(`krSearch` = 시세 · 업종 · 지수 저장소 + 소유자 목록, `SRV-REQ-055` `dd0bbdcc`)
- **2026-11-10**: v2 대체 표시 — FR-11 · FR-60 · FR-61 · FR-62 · FR-63 · FR-66 · 재개 FR-11 · 60 · 61 · 63 (`FEATURE-017` v2 · `ADR-010` v2)
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `ReadKrStock` 에 `GetKrNewsBody`(소유자 · 그 종목 제목만 · 공시 검색 0) · 의존 `articleBody`(news ACL)
- **2026-11-09**: 국내 표 응답에 `moveCard`(추가만) · 국내 상세 why-moved 경로(F016 단계 C `SRV-REQ-051`)
- **2026-11-06**: 파일만 걸침(F016 단계 B) — BFF `app-kr-stock.service.ts`(머리에 이 REQ) 에 F016 읽기 둘 · 서버 국내 읽기(`ReadKrStock`)에 `GetKrStockNews` · `GetKrIntradayFlows`(`SRV-REQ-051`). 기존 국내 경로 · 응답 무변경. 루트 `requirements/specs/done/F016-B-kr-news-flows-slice.md`
- **2026-11-06**: F016 단계 A — FR-44 상태 배지를 넓혔다(거래정지 58 · 임시정지 플래그 가름 · VI · 투자유의 · 정리매매 · 관리 · 단기과열 플래그) · 시세 응답에 `vi` · `lastTradeAt`(값이 멈춘 이유가 있을 때만) · 상세 응답에 `marketActions`. 주인은 `SRV-REQ-051` FR-6 · 루트 `requirements/specs/done/F016-A-market-status-tags-slice.md`
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): 변경 없음(이 REQ 몫) — 같은 파일 `env.ts` 에서 `PLATFORM_API_URL` 삭제(쓰는 곳 = 은퇴한 온보딩 프로브) `7f2ba1ed`
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): FR-49 지수 — `KisClient.indexQuote` 가 고가 · 저가 · 누적 거래대금(백만 원 → 원)을 읽는다 · `PollKrIndices` 가 정규장 회차에 분 기록(`DB-REQ-035`) · 정리 `PruneKrIndexTicks`(워커 `kr-index-ticks-prune` 15:50) · env `KR_SUMMARY_FEATURED` · `KR_SUMMARY_ITEMS` · `KR_SUMMARY_WIDE_MOVE_RATE`(요약 지수는 수집 대상에 더함) · 국내 라우터 `/summary` — `SRV-REQ-042`
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): 국내 라우터에 `/schedule` — **이 경로만** 소유자 · 키 검사 없음(공개 일정, `SRV-REQ-041` FR-5) · 예측 `store/kr_stock.py` 가 `market_holidays` 휴장일 전부(미래 공시 행 포함)를 일정 규칙에만 읽는다
- **2026-11-02**: 파일만 걸침 — `shared/config/env.ts`(이 REQ 가 머리 주석 주인)에 `COACH_LLM_LOCAL`(auto · claude · codex · off) · `COACH_LLM_LOCAL_USERS` · `COACH_LLM_LOCAL_MODEL`. 근거 `SRV-REQ-050`. 루트 `requirements/specs/done/F008-explain-llm-routing-slice.md`
- **2026-11-02**: 서버 종료 처리 5초 상한(`src/server.ts`) · 실행 스크립트 `ops/lib-run.sh`(고아 정리) — 10-23 "포트를 못 열면 종료"(`acb66bf0`)의 짝: 그때 남던 옛 프로세스의 원인이 종료 처리 멈춤이었다. 루트 `requirements/specs/done/OPS-002-local-process-supervisor.md`
- **2026-11-02**: 파일만 걸침 — `shared/config/env.ts`(이 REQ 가 머리 주석 주인)에 `COACH_EXPLAIN_LLM`(on · off, 기본 on). 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-11-02**: FR-21 후속 — 종가 봉(15:25) 없는 지난 날은 최근 개장일 5일까지만 다시 받는다. KIS 에 15:30 종가 1분봉이 아예 없는 날(10-08 8종목 · 034020 직접 조회)이 30일 내내 회차마다 다시 받혔다. 실 DB 오늘 15:40 작업 108 → 100. 미검증 둘(11-05 회차 · 10-30 종가)은 시각 주입 dry-run · KIS 직접 조회로 닫음
- **2026-11-02**: **FR-21 정정 — 보정 창을 보관 기간 안으로.** 10-30 결함 기록(창 끝 날 실패)은 진단 오류 — 09-29 0봉은 30일 정리가 전 종목에서 지운 것. 대신 창이 `오늘 − 30`(15:40 회차 때 정리가 이미 다 지운 날)을 넣어 회차마다 약 53종목 × 1일(KIS 약 212호출, 회차의 절반)을 다시 받고 정리가 다시 지우고 있었다. 창 `오늘 − 29` · 로그 "남은" 에 실패 포함. 테스트 `syncKrMinuteBars.test.ts`. 루트 `F011-minute-bar-window-slice.md`
- **2026-10-30**: FR-26 — `holidayName`(FEATURE-011 FR-41 휴장 사유). DB 무변경(공시 표 상수에서). Swagger 갱신. 실 유스케이스(시각 주입 · 실 DB): 12-25 `holiday` · "성탄절" · 다음 개장 12-28. 루트 `requirements/specs/in-progress/F011-fr14-future-holidays-slice.md`
- **2026-10-30**: **FR-14 완료 — 미래 휴장일.** KRX 휴장일 공시 표를 3순위 출처 `krx_notice` 로(서버 상수 `KRX_NOTICE_CLOSURES` · `KRX_NOTICE_COVERED_THROUGH`). 장 상태가 연휴 전날 다음 개장을 휴장일로 내던 것(12-24 → 12-25)과 평일 아침 `calendarKnown=false` 가 사라진다. 실서버 부팅 회차 공시 46일(휴장 3) · 어긋남 0. 예측 읽기를 같은 PR 에서 실행 날짜까지 자름(`FC-REQ-009` FR-3). 루트 `requirements/specs/in-progress/F011-fr14-future-holidays-slice.md`
- **2026-10-30**: 파일만 걸침 — 서버 `market/domain/ports.ts` 에 코인 `weeklyCandles`. 국내 차트 `KrChartPeriod` 무변경. 이 REQ 내용 무변경 — F004 슬라이스 19 차트 1주 탭. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: 파일만 걸침 — 웹 `@repo/core` `tradeRisk.ts`(이 REQ 를 언급) 설정 타입 추가. 서버 무변경
- **2026-10-30**: 파일만 걸침 — `market/application/api/index.ts` 에 `searchAssets` 조립(국내 관심 소스 `krWatchlist` 재사용) · `env.ts` 에 `TRACKED_ASSET_LIMIT`. 국내 검색은 기존 `store.search` · `labels` · `quotes` 를 읽기만 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: 슬라이스 6 · 6b 기한 지난 확인 닫음(투자자 10-28 50/50 · 5분봉 3종목 채움 · 시간외 끔 로그 0). ~~새 결함 기록: 5분봉 보정(`SyncKrMinuteBars`)의 30일 창 **끝 날**에 실패하면 다음 회차부터 창 밖이라 영영 다시 받지 않는다(012450 2026-09-29 0봉) — 미수정, 서버 변경은 사용자 명시 뒤~~ **정정 2026-11-02** 원인은 30일 정리(`SyncMarketData` `RETENTION`) — 그날 전 종목 0봉. 창 밖으로 나가는 날은 정리도 지우니 잃는 봉은 없다. 진짜 결함은 창이 `오늘 − 30`(이미 지워진 날)을 넣어 회차마다 전 종목을 다시 받던 것 → 창 `오늘 − 29` 로 고침(`F011-minute-bar-window-slice.md`)
- **2026-10-29**: FR-52 운영 — 시간외 단일가 수집을 env `KIS_AFTER_HOURS_ENABLED`(기본 `false`)로 끔 — 모의 키는 늘 0 이고 실전 키는 쓰지 않는다(계좌 노출, 사용자 결정). 켜 두면 평일 16:11~18:01 약 600호출이 같은 키의 초당 한도(약 2건/s, 요금 없음)를 차지해 저녁 투자자 · 5분봉 보정 회차가 한도 초과에 더 걸린다. 코드 · 화면 처리는 그대로(값이 없으면 줄 숨김)
- **2026-10-29**: FR-52 시간외 단일가 — 앱 키가 **모의투자용**(사용자 확인)이라 KIS 가 시간외 단일가를 늘 0 으로 준다(일자별 `FHPST02320000` 교차 확인). 코드는 0 을 체결 없음으로 처리해 값을 내지 않는다 — 실전 키 전환 계획은 없다(사용자 결정 2026-10-29 — 실전 키는 본인 계좌에 묶여 계좌가 노출된다 · 계좌 연동 없음 원칙) — 기능은 계속 값이 없다. 휴장일 TR 거부 · 약 2건/s 한도도 같은 원인
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-29**: F009 FR-26(`SRV-REQ-038` FR-17) — FR-46 `portfolioVolatility` 가 같은 행렬로 `contributions` · `tail` 을 더 낸다. 기존 필드 · 축 · 값 무변경(기존 테스트 5 그대로 통과)
- **2026-10-27**: 슬라이스 6b — FR-50 개정(놓친 회차 · 이어 받기 · 21:40) · FR-51 호가 · FR-52 시간외 단일가 · FR-53 우선순위 줄 · 놓친 회차(기본 속도 감속은 효과 없어 되돌림). 테스트 796 → 818. 공용 인프라 `SRV-REQ-006`(체크리스트 · 회고) · 조립 · 스키마 `SRV-REQ-008` · 설정 파일 `SRV-REQ-024`(Changelog 같이)
- **2026-10-26**: FR-41 보류 — `FC-REQ-020` FR-8 과 같이(코드 변경 없음)
- **2026-10-26**: 슬라이스 7 — FR-45 갭 손실 두 줄(`krGapScenarios` · `overnightGapStats`). 테스트 727 → 733. FR-43 · 44 · 46 · 47 은 Draft 그대로(사용자가 FR-45 선택)
- **2026-10-26**: 슬라이스 7b — FR-43 국내 판단 백테스트 표본 · 출처 선택 · 기저율 정정. 테스트 → 745(갭 브랜치 위). 상시 서버(launchd)가 이 브랜치 코드로 돈다
- **2026-10-26**: 슬라이스 7b 후속 — 성적표 · 해설 백테스트 출처 · 사례 종목 이름 · 로고(`assetLabels`) · 사례 순서 고정. 테스트 746
- **2026-10-26**: 슬라이스 7c — FR-44 매도일 거래세 표 · 수수료 env · 사이즈 세금은 청산에만 · 백테스트 @2. 테스트 745 → 751
- **2026-10-26**: 슬라이스 7d — FR-47 국내 행동 미러(거래일 회전율 · 처분효과 · 다음 거래일 매도율 · 40거래일 추격 · 복권형 비중). 테스트 751 → 762. 미러 주인 `SRV-REQ-038`(Changelog 같이)
- **2026-10-26**: 슬라이스 7d 후속 — 판정 배치 자산군별 · 국내 미러 배치 결과 구역 · 청산 목록 · 미리보기 자산군. 테스트 762 → 767. 결과 표 주인 `DB-REQ-031` · 배치 주인 `SRV-REQ-038`(Changelog 같이)
- **2026-10-26**: 슬라이스 7e — FR-46 보유 합산 변동성 범위. 테스트 767 → 772. 리스크 예산 주인 `SRV-REQ-038`(Changelog 같이)
- **2026-10-26**: 7d 실데이터 확인(소유자 시험 거래 → 삭제) · 국내 청산 목록 종목 이름 · 로고(`071c295`). 테스트 773
- **2026-10-26**: 슬라이스 7f — FR-48 월간 복기 국내판(자산군마다 한 벌 · 거래일 축 · 소유자 경로). 테스트 773 → 776. 복기 주인 `SRV-REQ-038` · 조립 `SRV-REQ-024` · 경로 `SRV-REQ-025` · 표 `DB-REQ-031`(Changelog 같이)
- **2026-10-26**: 슬라이스 7f 후속 — FR-48 IPS 이탈 두 자산군 합산(`combinedIpsSource` · `scope`). 테스트 776 → 779
- **2026-10-26**: 슬라이스 6 — FR-49 지수 요약 · FR-50 투자자 순매수(조회 TR 2개 · 새 표 2개 · 경로 2개 · 워커 1개 + 현재가 회차 끝 지수). 한도 초과면 회차를 접는다(F011 FR-91 부분). 테스트 779 → 796. 조립 `SRV-REQ-006` · 설정 `SRV-REQ-008` · 요약 정책 `SRV-REQ-036`(Changelog 같이)
- **2026-10-23**: 운영 — 서버 상시 실행 launchd `com.salt.server`(`ops/run-server.sh` · `ops/com.salt.server.plist`). 수집 워커가 서버 안에 있어 서버가 꺼지면 국내 일봉이 멈추고 전망 신선도 게이트가 국내 카드를 끈다(10-09 · 10-20 · 10-23 세 번). watch 없음 · 로그 20MB × 5 회전 · KeepAlive
- **2026-10-23**: FR-39 후속(슬라이스 5d) — 국내 범위 사유 2개를 전망 읽기가 그대로 옮긴다(`SRV-REQ-037` Changelog). 국내 카드가 `FC-REQ-020` 거부권 · 풀링 결과로 꺼진다
- **2026-10-23**: 슬라이스 5e — FR-10 마스터 정리매매 플래그(마이그레이션 `20261023120000_kr_stock_master_liquidation`, 추가만) · 전망 사유 4개(`delisting_liquidation` · `trading_halted` · `administrative_issue` · `investment_warning`)를 범위 사유 집합에. 실파일 정리매매 3종목. 테스트 719/719(파서 정리매매 칸 · 사유 통과)
- **2026-10-23**: 운영 — `server.ts` 가 Express 5 listen 실패(EADDRINUSE)를 무시해 launchd 재시작 겹침에 HTTP 없는 서버가 남았다 → 실패면 exit(1)(`acb66bf`), launchd 가 30초 뒤 재기동. 점유 시험 확인
- **2026-10-23**: 슬라이스 5f — FR-42 수정주가 재작성 감지 · 이력 교체 · 토요일 앞쪽 대조 · 증분 → 대조 → 백필 단계별(같은 종목 두 번 교체 실측 뒤 수정). 포트 `edgeDailyCloses` · `replaceDailyCandles` 추가, `latestDailyCandleAt` 삭제. 테스트 727/727. DDL 없음 · API 계약 변경 없음
- **2026-10-11**: FR-40 백필 완료 — 2회차(`caffeinate`) 2,614 끝 · 54 실패 → 3회차 실패 5. 국내 일봉 286만 행(Python `ingest_kr_stock` 81초)
- **2026-10-11**: FR-40 코드 완료 — 전 종목 일봉 5년 백필 · 국내 일봉 보관 정리 제외. 1회차는 맥 잠자기로 605/2,605 에서 멈춤(코드 무관)
- **2026-10-09**: FR-40~47 Draft — 국내 주식 정확도 리서치(`requirements/reports/research/reports/국내 주식 코치 전망 설계.md`) 권고를 서버 몫으로. 다음 세션 착수
- **2026-10-09**: FR-39 — 슬라이스 5b 전망 읽기(`e6b9983`). 테스트 712/712 · tsc · lint · build · 실 DB 리더 확인(005930 카드 4 · 거래일 날짜 · 일봉 10-06~08 · σ 0.578 · `PUNDIX` 코인 그대로) · BFF 경유 소유자 200 / 비소유자 404. 마이그레이션 `20261009100000_forecast_daily_close_kr_stock`(DB-REQ-029)
- **2026-10-08**: 슬라이스 3b — FR-11 보유 · FR-33~36(거래 입력 국내 주식 · 저장 시세 평가 · `codes` 필터 · 시세 없는 종목 채우기). 테스트 676/676. 실제 유스케이스 · 로컬 DB 통합 확인 9단계(소유자 매수 → 평가 3×266,250 = 798,750 · 비소유자 · 없는 코드 · 형식 404 · 유니버스 첫 순위 · 초과 매도 · `codes` · 요약 · 정리 0건)
- **2026-10-08**: FR-32 판정형으로 개정 — 사용자 "lg 전자 ls electronic은 여전히 흐려". logo.dev 티커 원본이 작은 종목(16~32px 를 키운 것)이 있다. 51종목 실측: 흐린 7 = 선명도 0.27~0.44, 선명 44 = 0.70 이상(사이 빔) → 기준 0.6. 단순 축소 · 복원 오차는 효성중공업 "H" 오탐으로 버림. 받다가 실패하면 판정 미룸(일시 장애가 30일 동안 로고를 지우지 않게). FMP 제외. DART 도메인 조회(LG전자 `lg.com` 은 선명 확인)는 사용자가 하지 않기로 — 키 없으면 건너뛴다. 테스트 661/661(선명도 · PNG 디코더 · 판정 4). `58f0c33`
- **2026-10-08**: FR-32 로고 크기 64 → 128px — 사용자 "화질 구린것도 있네". 64px 원본이 40px 미리보기 아이콘(레티나 80px)에서 흐렸다. 128 은 실제 고해상도 원본(파일 2.5~3배, 업스케일 아님). logo.dev 키 적용 후 유니버스 51/51 응답
- **2026-10-08**: FR-29~31 — 화면을 코인과 같게(사용자 "똑같은 화면이고 데이터만 다른거지"): 당일 시가/고가/저가 · 정렬/순서/기간 · 관심 종목 `kr_stock`(`f136b6d`). 휴장일 TR 거부 문구가 "실전투자 도메인은 모의투자 앱키로 호출하실 수 없습니다"로 확인 — **앱 키는 모의투자용**(슬라이스 1 의 추정이 사실)
- **2026-10-08**: FR-32 — 로고 주소를 서버가 정한다(`aa9b1c3`, 사용자 "베스트 케이스로"). 테스트 648/648(로고 2 · 관심 kr 로고 기대값 갱신)
- **2026-10-08**: 슬라이스 4 — FR-60~66 · 37 · 38(코치 판단 · 채점 · 성적표 자산군 분리 · 리스크 예산 · 사이즈 · 계획 연결). 테스트 706/706. 로컬 DB 실측: 지표 · 종목 코치(삼성전자 `kr_stock.long_term.wait` · 단타 `mode_not_open` · 비소유자 404) · 토요일 만기 → 금요일 종가 · 코인 성적표 숫자 무변경. 기획 정정 3: `stale_data` → 기존 `stale_inputs` · 표본은 관심 · 보유가 아니라 시세 유니버스 · 해설도 같은 막음(구멍이었다)
- **2026-10-07**: 초판 · 슬라이스 0 · 1(FR-1~27 · 40~46 · 90~94)
