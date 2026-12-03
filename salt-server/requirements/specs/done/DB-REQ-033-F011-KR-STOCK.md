---
id: DB-REQ-033
feature: F011
area: db
kind: SCHEMA
title: "국내 주식 > kr_stock 마스터 · 현재가 · 외부 토큰 · 개장일 달력 스키마 정의"
priority: high
labels: [스키마 정의, 국내 주식, db]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis.md §서버/DB
---

## Summary

F011 국내 주식이 쓰는 스키마를 정의한다. `AssetType` 의 `kr_stock` 값, 마스터 · 현재가 · 지수 · 투자자 수급 표, 외부 API 토큰 표, 개장일 달력 표다.

마이그레이션 `20261007140000_kr_stock_foundation`(추가만)으로 시작했고, `DB-REQ-003` 이 미뤄 둔 `AssetType` 확장을 `kr_stock` 값 추가로 닫는다. `stock` 은 미국 주식 의미를 유지한다(Shared Kernel 세 값 `crypto · kr_stock · us_stock` 과 맞춘다).

## Data Definition

### 자산군 값 (FR-1)

| 항목 | 내용 |
|---|---|
| enum 값 | `ALTER TYPE "AssetType" ADD VALUE IF NOT EXISTS 'kr_stock'` |
| 봉 | 국내 주식 일봉 · 5분봉은 `price_history(asset_type=kr_stock)` 를 재사용한다. unique 키 그대로 |

### 마스터 — `kr_stock_master` (FR-2)

| 항목 | 내용 |
|---|---|
| 컬럼 | code PK · 표준코드 · 이름 · 시장 · 그룹 · 업종 · 기준가 · 상장주수 · 전일 시총 원 · 거래정지 · 관리 · 경고 · 과열 · 우선주 · 상장일 · 상폐일 · 동기화 시각 |
| 인덱스 | `(group_code, market_cap)` — 시총 상위 N 역순 스캔 |
| 정리매매 | `is_liquidation BOOLEAN NOT NULL DEFAULT false`(`20261023120000_kr_stock_master_liquidation`, `FC-REQ-020` FR-9). 마스터 1회 동기화로 3종목 Y |
| 로고 출처 | `homepage` · `homepage_checked_at` · `logo_source` · `logo_checked_at`(전부 nullable, `20261008120000_kr_stock_logo_source`, `SRV-REQ-040` FR-32). 출처만 저장하고 주소(키 포함)는 저장하지 않는다 — 키가 바뀌어도 행을 고치지 않는다 |
| 중분류 | `sector_mid_code`(지수업종 중분류, F016 단계 C · `DB-REQ-041`) |

### 현재가 — `kr_stock_quotes` (FR-3 · FR-9)

| 항목 | 내용 |
|---|---|
| 컬럼 (FR-3) | code PK → master FK cascade · 현재가 · 대비 · 등락률 · 누적량 · 거래대금 · 시총 · 기준가 · 상하한 · 상태/경고 코드 · 거래정지 · PER/PBR/EPS/BPS · 52주 · 외국인 소진율 · `feed` · 갱신 시각 |
| 시가 · 고가 · 저가 | `open_price` · `high_price` · `low_price`(Decimal 38,10, nullable, `20261008100000_kr_stock_quote_ohlc`) — 화면 5열(최고가 · 최저가)이 코인과 같아야 한다(`SRV-REQ-040` FR-29) |
| 시간외 단일가 (FR-9) | 칸 5개 — `after_hours_price` · `after_hours_change`(원 `Decimal(38,10)`) · `after_hours_change_rate`(`(18,8)`) · `after_hours_volume`(`BIGINT`) · `after_hours_at`(받은 회차 시각). 전부 nullable 추가라 기존 행 · 쓰기 경로 무변경. 쓰기는 회차마다 `unnest` 한 문장 `UPDATE … FROM`(정규장 칸은 건드리지 않는다 · 현재가 행이 없는 종목은 버린다). 읽기는 기존 시세 조회가 같은 행에서 함께 읽어 쿼리 수 무변경. 새 인덱스 없음(슬라이스 6b · `SRV-REQ-040` FR-52 · `20261027120000_kr_stock_after_hours`) |
| 상태 열 | `last_trade_at` — 폴링은 누적 거래량이 늘 때만 · 체결은 `GREATEST`(F016 단계 A, DDL 은 `DB-REQ-041` FR-6) |

### 지수 · 투자자 수급 (FR-7 · FR-8)

| 항목 | 내용 |
|---|---|
| 지수 (FR-7) | `kr_index_quotes`(code PK — KIS 업종 코드) — 값 · 전일 대비(포인트 `Decimal(18,4)`) · 등락률 `(18,8)` · 상승 · 보합 · 하락 종목 수 · 갱신 시각. 지수 2~3행이라 인덱스는 PK 뿐(슬라이스 6 · `SRV-REQ-040` FR-49) |
| 지수 추가 열 | `high` · `low` · `trade_value` nullable(`20261102160100`, `DB-REQ-035` FR-5) |
| 투자자 수급 (FR-8) | `kr_stock_investor_flows`((code, trade_date) PK → master FK cascade) — 개인 · 외국인 · 기관 순매수 수량 `BIGINT` · 금액 원 `Decimal(38,10)` · 수집 시각. 읽기는 한 종목 최근 N거래일(`code = ? ORDER BY trade_date DESC LIMIT N`)이라 PK 가 그대로 받는다 — 별도 인덱스 없음. 쓰기는 종목마다 `unnest` 한 문장 upsert(같은 키는 덮는다 — 잠정치 → 확정치). 크기: 유니버스 약 50종목 × 거래일 하나씩 늘어 1년 약 12,500행(슬라이스 6 · `SRV-REQ-040` FR-50) |
| 마이그레이션 | FR-7 · FR-8 모두 `20261026180000_kr_index_investor_flows`(2026-10-26 · 새 표 2개, 기존 표 무변경) |

### 외부 토큰 · 개장일 달력 (FR-4 · FR-5)

| 항목 | 내용 |
|---|---|
| 외부 토큰 (FR-4) | `external_api_tokens`(provider, token_type PK) — 접근 토큰 · WS 승인키. 평문(소유자 1인 운영 — Open Question) |
| 개장일 (FR-5) | `market_holidays`(market, date PK) — 개장 · 거래일 · 영업일 · 결제일 플래그 · 출처(`kis` · `candles` · `probe` · `krx_notice` — 2026-10-30 공시 표, `SRV-REQ-040` FR-14). 전망(`salt-forecast`)이 읽을 표 |
| 출처 우선순위 | kis > candles · probe > krx_notice. KIS 원문을 역산 · 관측이 덮지 않고, 공시는 실제 체결 행을 덮지 않는다. upsert `WHERE` 가 출처 우선순위를 본다(`PrismaKrMarketCalendarStore.upsertDays`) |
| 미래 날짜 | `krx_notice` 로 오늘 ~ 2027-01-01 미래 행이 처음 생긴다 — 읽는 쪽 예측은 실행 날짜까지 자른다. 출처는 문자열 열이라 DDL 은 없다. 되돌리기 `DELETE … WHERE source = 'krx_notice'` |

### 정밀도 (FR-6)

금액 `Decimal(38,10)` · 비율(등락률 · PER · PBR · 소진율) `(18,8)`.

### 왜 `MarketAsset` 이 아닌가

`MarketAsset` 을 읽는 코인 경로 — `markDelistedExcept`(업비트 목록에 없으면 비활성) · `activeSymbols()`(1분 시세 · 지표) · `findPage` · `breadth` · 고래 — 가 `asset_type` 을 거르지 않는다. 국내 주식 행이 거기 들어가면 6시간마다 꺼지고, 업비트에 6자리 코드를 묻고, 비소유자 시장표에 섞인다. 코인 쿼리 8곳을 고치는 대신 표를 나눠 회귀를 0 으로 둔다.

### 롤백

`DROP TABLE kr_stock_investor_flows, kr_index_quotes, kr_stock_quotes, kr_stock_master, external_api_tokens, market_holidays;`(슬라이스 6 두 표만 되돌리면 앞의 둘만). enum 값은 Postgres 에서 뺄 수 없다 — `kr_stock` 행을 지우고(`price_history` 국내 주식 행) 값은 미사용으로 둔다. 원장 3종 기존 행 영향 0.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. FR 상태 열("완료") · 본문 중간에 있던 변경 이력을 Changelog 로 옮겼다
  - 구현: 이후 슬라이스가 더한 열(OHLC · 정리매매 · 로고 출처 · 중분류 · 지수 고가 · 저가 · 거래대금 · `last_trade_at`)을 각 표 정의 안에 합쳐 적었다. 변경 이력 날짜별 원문은 아래에 그대로 있다
  - 상태(옛 열): FR-1 ~ FR-6 완료 · FR-7 · FR-8 완료 2026-10-26 · FR-9 완료 2026-10-27(로컬 적용)
- **2026-12-02**: 코인 판단 입력 셋 짝(`fix/srv-req-067-069-coin-judgment-inputs`) — 이 REQ 머리의 `salt-server/src/market/domain/ports.ts` 에 Port `SentimentQuote` · `findSentimentQuotes` · 심리 `saveMany` · `findLatestMany(…, since)` 선언(`SRV-REQ-069`). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`
- **2026-12-02**: 파일만 걸침(`SRV-REQ-072` 코인 기사 종목 태그 · 매체 RSS 제목) — `market/domain/ports.ts` `MarketAssetRepository.activeNames`(활성 코인 이름 — 기사 종목 태그 사전). 표 · 마이그레이션 무변경
- **2026-11-21**: `SRV-REQ-040` 짝(`fix/kr-shifted-session`) — 이 REQ 머리의 `PrismaKrStockStore.ts`: `minuteBarCoverage` 가 15:25 유무(`hasClose`) 대신 마지막 버킷 분(`lastMinute`)을 준다(수능일 종가 봉 16:25) · `pruneMinuteCandlesOutside` — 그 KST 날 장 시간 밖 5분봉 지우기(`(symbol, timeframe, timestamp)` 인덱스 범위 스캔 — EXPLAIN 확인). 표 · 열 변경 0
- **2026-11-18**: F006 포지션 2단계 짝(`feat/f006-position-trades`, 파일만 걸침) — `salt-server/src/portfolio/domain/ports.ts` — 원장 Port `findLedger` · `lockLedger` · `findOwned` · `LedgerTransaction`(`findForRecalculation` · `findById` 대체). 이 REQ 몫 동작 무변경(국내 주식 기록 시험 통과)
- **2026-11-18**: F006 포지션 1단계 짝(`feat/f006-position-overview`) — 이 REQ 머리의 `salt-server/src/market/domain/ports.ts` 에 Port `dailyClosesSince` 선언을 더했다. 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-12**: 서버 S3b 짝(`MONEY-S3b-identity-accounts`): `portfolio/domain/ports.ts`(머리 주인) — `TransactionRepository.distinctUserIds` · 공개 API `ledgerOwnerIds`(코치 배치 대상). 국내 몫 변경 0
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — `SymbolNewsItem` 에 `imageUrl` · `symbols`(선택 칸) — market 종목 뉴스가 코인 뉴스 BFF 경로의 upstream 이 되며 카드 이미지 · 측정 태그의 관련 종목 수에 쓴다
- **2026-11-11**: (1c): `feat/f017-s1c-collection`: `ports.ts` 에 채운 위치 · 스냅샷 포트(`DB-REQ-044`). 국내 표 · 열 변경 0
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: `market/domain/ports.ts` `AssetQuote` 에 선택 필드 `openPrice?`(국내 시가). 국내 표 · 열 변경 0. 주인 REQ 는 `DB-REQ-043` · 서버 `SRV-REQ-053` · 예측 `FC-REQ-028`
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-server/src/market/domain/ports.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/infrastructure/PrismaKrStockStore.ts` — 504 5회차 — 봉 upsert 는 바뀐 행만(`IS DISTINCT FROM`) · 캔들 동시 10 → 4 · 표 자동 청소 2%(`DB-REQ-017`)
  - `salt-server/src/portfolio/domain/ports.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
- **2026-11-10**: `market/domain/ports.ts` — `SymbolNewsPort` 에 `searchTitles` · `tagLists`(검색 모달, `SRV-REQ-055` `dd0bbdcc`). 이 REQ 의 표 · 쿼리는 무변경
- **2026-11-09**: 달력 역산(`daysFromDailyCandles`) — 유니버스 종목 일봉만(전 종목 5년 일봉이 같은 표에 들어온 뒤 67만 행 순차 0.74초 → 인덱스 132ms · 2년 결과 같음, `DB-REQ-017` 504 3회차)
- **2026-11-09**: `kr_stock_master.sector_mid_code`(지수업종 중분류) — 마스터 파싱 · upsert 에 칸 추가(F016 단계 C, `DB-REQ-041`)
- **2026-11-06**: F016 단계 A — `kr_stock_quotes` 저장 문장 둘(폴링 upsert · 실시간 체결 UPDATE)에 상태 열 · `last_trade_at`(폴링은 누적 거래량이 늘 때만 · 체결은 `GREATEST`). DDL 은 `DB-REQ-041` FR-6 · 루트 `requirements/specs/done/F016-A-market-status-tags-slice.md`
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): FR-7 `kr_index_quotes` 에 `high` · `low` · `trade_value` nullable 열(마이그레이션 `20261102160100`, `DB-REQ-035` FR-5) · 저장소 `PrismaKrSupplementStore` 분 기록 쓰기 · 읽기 · 정리, `PrismaKrStockStore.latestSessionCloses`(종목별 마지막 거래일 5분봉 한 문장)
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): `market/domain/ports.ts` 에 `MarketScheduleReader`(`forecast.v_upcoming_event`, `DB-REQ-034` FR-7) — 같은 파일, 이 REQ 의 표는 무변경
- **2026-10-30**: **DDL 없음** — `market_holidays.source` 값 `krx_notice` 추가(문자열 열) · upsert `WHERE` 를 출처 우선순위로(`PrismaKrMarketCalendarStore.upsertDays`). 미래 날짜 행이 처음 생긴다(오늘 ~ 2027-01-01) — 읽는 쪽 예측은 실행 날짜까지 자른다. 스키마는 주석만. 되돌리기 `DELETE … WHERE source = 'krx_notice'`. 루트 `requirements/specs/in-progress/F011-fr14-future-holidays-slice.md`
- **2026-10-30**: 파일만 걸침 — 서버 `market/domain/ports.ts` 에 `ExchangeQuotePort.weeklyCandles`(Upbit 조회만). 스키마 · 쿼리 무변경. 이 REQ 내용 무변경 — F004 슬라이스 19 차트 1주 탭. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: 파일만 걸침 — `market/domain/ports.ts` 에 `WatchlistRepository.listAll` · `HoldingProbe` · 행 `isHeld?`. 스키마 · 마이그레이션 없음(`@@index([userId, assetType])` 로 충분) — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-27**: 슬라이스 6b — FR-9 `kr_stock_quotes` 시간외 칸 5개(nullable 추가만 · 로컬 적용 · 롤백 SQL 은 마이그레이션 머리). 새 인덱스 없음 — 기존 PK 행에서 함께 읽고 쓴다
- **2026-10-26**: F011 슬라이스 7d(`SRV-REQ-040` FR-47) — **DDL 없음.** `price_history` 국내 일봉(`asset_type='kr_stock'`, `timeframe='1d'`)을 전 종목 단면으로 읽는 쿼리 추가(`krDailyReturnProfiles`, 6개월 약 32만 행 · 병렬 순차 스캔 0.58초 — `asset_type` 단독 인덱스 없음, 결과는 코치 어댑터가 구간 캐시). 인덱스는 더하지 않았다(쓰기 잦은 3백만 행 표 · 요청은 달마다 한 번)
- **2026-10-26**: 슬라이스 6 — FR-7 `kr_index_quotes` · FR-8 `kr_stock_investor_flows`(새 표 2개, 기존 표 무변경 · 로컬 적용). 실행 계획: 지수는 2~3행 PK, 투자자는 PK 접두 `code` + 정렬 `trade_date DESC` 로 받는다
- **2026-10-23**: `kr_stock_master.is_liquidation BOOLEAN NOT NULL DEFAULT false`(`20261023120000_kr_stock_master_liquidation`) — 정리매매(`FC-REQ-020` FR-9). 추가만 · 롤백 = 컬럼 DROP · 로컬 적용 · 마스터 1회 동기화로 3종목 Y
- **2026-10-23**: 슬라이스 5f(`SRV-REQ-040` FR-42) — `price_history` 국내 일봉에 쿼리 두 개 추가(종목별 첫 · 마지막 창 종가 `LATERAL` · 한 종목 이력 교체 삭제 CTE + upsert). **DDL 없음** — 기존 유니크 `(symbol, timeframe, timestamp)` 인덱스를 쓴다(실행계획은 `SRV-REQ-040` 체크리스트)
- **2026-10-08**: `kr_stock_master` 에 `homepage` · `homepage_checked_at` · `logo_source` · `logo_checked_at`(전부 nullable) — 마이그레이션 `20261008120000_kr_stock_logo_source`(로컬 `migrate deploy` 적용). 로고 **출처만** 저장하고 주소(키 포함)는 저장하지 않는다 — 키가 바뀌어도 행을 고치지 않는다. 롤백은 `DROP COLUMN` 넷, 기존 행 영향 0. 사유: 흐린 로고를 종목마다 판정(`SRV-REQ-040` FR-32)
- **2026-10-08**: `kr_stock_quotes` 에 `open_price` · `high_price` · `low_price`(Decimal 38,10, nullable) — 마이그레이션 `20261008100000_kr_stock_quote_ohlc`(로컬 `migrate deploy` 적용). 열 추가만이라 롤백은 `DROP COLUMN` 셋, 기존 행 영향 0. 사유: 화면 5열(최고가 · 최저가)이 코인과 같아야 한다(`SRV-REQ-040` FR-29)
- **2026-10-07**: 초판 · FR-1~6 완료
