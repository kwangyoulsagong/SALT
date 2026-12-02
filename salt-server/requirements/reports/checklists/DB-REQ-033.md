# DB-REQ-033 F011 국내 주식 스키마 — 체크리스트 (2026-10-07)

| 확인 | 결과 |
|---|---|
| 마이그레이션 | `20261007140000_kr_stock_foundation` 로컬 `migrate deploy` · `prisma generate` · 추가만(`ALTER TYPE … ADD VALUE IF NOT EXISTS` · `CREATE TABLE` 4 · `CREATE INDEX` 1 · FK 1). diff 가 함께 낸 기존 인덱스 RenameIndex 2줄은 무관해 뺐다 |
| 정밀도 | 금액 `(38,10)` · 비율 `(18,8)` — 처음 `(65,30)` 으로 만들었다가 커밋 전 로컬에서 표를 내리고 다시 만들었다(토큰 행 백업 · 복원, 재발급 없음) |
| 원장 보존 | `price_history` crypto 1,087,410 · `portfolio_transactions` 2 · `portfolio_holdings` 2 — 국내 주식 행만 추가 |
| 시각 | 원시 SQL 쓰기 전부 `timestamptz AT TIME ZONE 'UTC'` — 첫 판 9시간 어긋난 로컬 행(일봉 · 시세 · 동기화 시각)을 바로잡음, 일봉 24,300 전부 `15:00Z` |
| 실행 계획 | 시총 상위 `Index Scan Backward` 0.4ms · 시세 표 2.6ms · 검색 2~20ms |
| FK | 마스터에 없는 코드는 현재가 upsert 에서 걸러진다(`WHERE EXISTS`) |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 운영 DB 적용 · `ALTER TYPE` 락 시간 | 운영 미접근. `ADD VALUE` 는 테이블 재작성이 없다(PG 12+) | 배포 시 |
| 토큰 평문 저장 | Open Question(소유자 1인 운영) | 사용자 결정 |
| `price_history` 국내 주식 5분봉 보관 | 기존 정리 작업이 5분봉 30일 · 일봉 2년을 자산군 구분 없이 지운다 — 국내 주식도 같다(의도와 일치) | — |

## 2026-10-08 추가 — OHLC 열

| 항목 | 결과 |
|---|---|
| 마이그레이션 `20261008100000_kr_stock_quote_ohlc` | 로컬 `prisma migrate deploy` 적용 · 클라이언트 재생성 · 기존 행 null(다음 1분 조회 · 체결이 채움, 실측 채워짐) |
| 롤백 | `ALTER TABLE kr_stock_quotes DROP COLUMN open_price, DROP COLUMN high_price, DROP COLUMN low_price` — 미실행 |
| 운영 적용 | 미검증 — 배포 시 |

## 추가 — 로고 출처 컬럼(2026-10-08)

| 항목 | 결과 |
|---|---|
| 마이그레이션 `20261008120000_kr_stock_logo_source` | 로컬 `migrate deploy` 적용 · `prisma generate` · `migrate status` up to date |
| 기존 행 | nullable 추가만 — 영향 0. 판정 뒤 50행에 `logo_source`(ticker 43 · none 7) |
| 롤백 | `DROP COLUMN` 넷 |

## 2026-10-23 — 정리매매 컬럼(F011 5e)

- `ALTER TABLE kr_stock_master ADD COLUMN is_liquidation BOOLEAN NOT NULL DEFAULT false` — 추가만, 기존 4,408행 false 로 채워짐 · 롤백 = DROP COLUMN
- `prisma migrate deploy` 로컬 성공 · 동기화 뒤 3행 true


## 슬라이스 5f (2026-10-23)

- 스키마 변경 없음 · 마이그레이션 없음. 새 쿼리 실행계획 · 원장 보존: 교체는 그 종목 국내 일봉만(재작성 10종목 · 1,232봉씩 다시 받음, 행 수는 받은 이력과 같다). 세부는 `SRV-REQ-040` 체크리스트 §5f
- 미검증 · 범위 밖: 없음

## F011 슬라이스 7d — 단면 읽기 쿼리 (2026-10-26)

- DDL 없음. `EXPLAIN (ANALYZE, BUFFERS)` 581ms — 병렬 순차 스캔 204ms(행 31.8만) + 정렬 디스크 3MB × 3. 인덱스 추가 안 함(사유 Changelog)

## 슬라이스 6 — FR-7 `kr_index_quotes` · FR-8 `kr_stock_investor_flows` (2026-10-26)

| 항목 | 결과 |
|---|---|
| 마이그레이션 `20261026180000_kr_index_investor_flows` | 새 표 2개 · FK 1(master cascade) · 기존 표 무변경. `prisma migrate diff` 에 섞여 나온 기존 인덱스 이름 차이 2건(코치 스냅샷)은 이 목적과 무관해 넣지 않았다 — 마이그레이션 1개 = 목적 1개 |
| 로컬 적용 · generate | `migrate deploy` 통과 · `prisma:generate` |
| 쓰기 | 종목마다 `unnest` 한 문장 upsert(1,450행 39초 중 대부분은 KIS 대기) · 시각 `timestamptz AT TIME ZONE 'UTC'` · 거래일 `date` |
| 읽기 | 투자자: PK `(code, trade_date)` 접두 + `ORDER BY trade_date DESC LIMIT n` — 별도 인덱스 없음. 지수: 2~3행 PK |
| 롤백 | 마이그레이션 머리 `DROP TABLE` 두 줄 · 원장 3종 무관 |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| `EXPLAIN (ANALYZE, BUFFERS)` | 행 1,450 이라 계획이 의미 없다 — PK 를 탄다는 것만 구조로 확인 | 1년 쌓인 뒤(약 12,500행) 상세 요청이 느리다는 관찰이 있을 때 |

## 슬라이스 6b — FR-9 시간외 칸 (2026-10-27)

| 항목 | 결과 |
|---|---|
| 마이그레이션 `20261027120000_kr_stock_after_hours` | 로컬 적용(`prisma migrate deploy`) · nullable 칸 5개 추가만 · 롤백 SQL 머리 |
| 쓰기 | `PrismaKrSupplementStore.upsertAfterHours` — `unnest` 한 문장 `UPDATE … FROM`, 정규장 칸 무변경 |
| 읽기 | 기존 시세 조회 행에서 함께 — 쿼리 수 무변경 |
| 인덱스 | 없음 — PK 행 단위 갱신 |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실회차 쓰기 | 16:11 전 | 2026-10-27 16:11 뒤 `after_hours_at` 이 찍힌 행 수 |

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한 (파일만 걸침)

- 파일만 걸침 — `market/domain/ports.ts` 에 `WatchlistRepository.listAll` · `HoldingProbe` · 행 `isHeld?`. 스키마 · 마이그레이션 없음(`@@index([userId, assetType])` 로 충분)
- 확인: prisma generate · build pass

미검증: 없음 — 판단 무변경

## 2026-10-30 — F004 슬라이스 19 차트 1주 탭

- 파일만 걸침 — 서버 `market/domain/ports.ts` 에 `ExchangeQuotePort.weeklyCandles`(Upbit 조회만). 스키마 · 쿼리 무변경
- 미검증 · 범위 밖: 없음

## 2026-10-30 — F011 FR-14 미래 휴장일(KRX 공시 표)

- DDL 없음 — `source` 값 `krx_notice` · upsert 출처 우선순위(kis 3 > candles · probe 2 > krx_notice 1). 실 DB: `krx_notice` 45행(11-02 ~ 2027-01-01, 휴장 3) · 오늘 `probe` 유지
- 백업: 적용 전 540행 CSV · 되돌리기 `DELETE FROM market_holidays WHERE source = 'krx_notice'`
- 스키마는 `source` 주석만(`prisma:generate` 확인, 마이그레이션 0). `schema.prisma` 첫 REQ 언급(`SRV-REQ-008`)은 이 줄과 무관
- 미검증 · 범위 밖: 없음. 루트 `requirements/reports/checklists/F011-fr14-future-holidays.md`

## F008 슬라이스 24 국내 증시 일정 (2026-11-02)

- 변경: `market/domain/ports.ts` 에 `MarketScheduleReader`(`forecast.v_upcoming_event`, `DB-REQ-034` FR-7) — 같은 파일, 이 REQ 의 표는 무변경
- 검증: 변경 없음 — 같은 파일 다른 포트
- 미검증 · 범위 밖: 없음(슬라이스 2단계는 `FC-REQ-021` · `FE-REQ-046` 표)

## 국내 탭 요약 띠 (F011, 2026-11-02)

- 변경: 지수 행 열 3 · 저장소 메서드 4
- 검증: `build` · `lint` · `test` 936 / 0 · `test:layer-check` · Swagger 생성 · 실서버 4000 소유자 200 · `EXPLAIN` 0.18 / 1.2ms
- 미검증 · 범위 밖: 없음

## 2026-11-06 — F016 단계 A(파일 걸침)

- 변경 · 검증: `kr_stock_quotes` 저장 문장 둘에 새 열(DDL 은 `DB-REQ-041`). 폴링 = 거래량이 늘 때만 시각 · 체결 = `GREATEST`. 실서버 56행 중 50행 시각
- 미검증 · 범위 밖: 없음
- 루트 슬라이스 `requirements/specs/done/F016-A-market-status-tags-slice.md` · 체크리스트 `requirements/reports/checklists/F016-A-market-status-tags.md`

## 2026-11-09 — F016 단계 C

| 항목 | 결과 |
|---|---|
| `kr_stock_master.sector_mid_code`(지수업종 중분류) — 마스터 파싱 · upsert 에 칸 추가(F016 단계 C, `DB-REQ-041`) | 반영 · 영역 검증 전체 통과 |

루트 체크리스트 `requirements/reports/checklists/F016-C-move-split-facts.md`

## 2026-11-09 — 달력 역산 유니버스로

- `PrismaKrMarketCalendarStore.daysFromDailyCandles` — 2024-11-09 ~ 2026-11-08 520 평일 옛 SQL 과 같음 · 개장 484 · 132ms. 시세 행이 없으면(새 환경) 전 종목으로

## 2026-11-10 — 검색 모달 2단계(주인 `FE-REQ-066` FR-8 · `SRV-REQ-055` · `BFF-REQ-054`)

- 파일만 걸침(포트 선언) — 검증은 `SRV-REQ-055` 체크리스트(테스트 · EXPLAIN)
- 루트 체크리스트 `requirements/reports/checklists/FE-066-067-search-header.md`

## 2026-11-10 — F018 걸침

  - `salt-server/src/market/domain/ports.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/infrastructure/PrismaKrStockStore.ts` — 504 5회차 — 봉 upsert 는 바뀐 행만(`IS DISTINCT FROM`) · 캔들 동시 10 → 4 · 표 자동 청소 2%(`DB-REQ-017`)
  - `salt-server/src/portfolio/domain/ports.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## F017 단계 1c 수집 따라잡기 (2026-11-11, `feat/f017-s1c-collection`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `ports.ts` 에 채운 위치 · 스냅샷 포트(`DB-REQ-044`). 국내 표 · 열 변경 0 · `npm test` 전체 · lint · build · 레이어 훅 사후(음성 대조 exit 2) |

## F017 v2 단계 2 점검 (2026-11-11, `feat/f017-s2-checks-plain-line`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `market/domain/ports.ts` `AssetQuote` 에 선택 필드 `openPrice?`(국내 시가). 국내 표 · 열 변경 0 · `npm run build` · `npm run lint` · `npm test` 1200 통과 · `npm run test:layer-check` · 레이어 훅 사후 실행(음성 대조 exit 2) · `prisma migrate diff` 0 |

## 2026-11-12 — F017 단계 6 덧붙임

- [x] `SymbolNewsItem` 에 `imageUrl` · `symbols`(선택 칸) — market 종목 뉴스가 코인 뉴스 BFF 경로의 upstream 이 되며 카드 이미지 · 측정 태그의 관련 종목 수에 쓴다
- [x] 회귀: 영역 테스트 전체 통과(서버 1236 · BFF 453 · FE check-types · lint) — 기존 동작 바뀐 것 없음(태그는 덧붙임)
- 주인 REQ 의 체크리스트 · 미검증 표는 `SRV-REQ-053` · `FE-REQ-064` · `BFF-REQ-052` · `FC-REQ-028` · `DB-REQ-043`

## 2026-11-12 — 서버 S3b(`MONEY-S3b-identity-accounts`)

루트 `requirements/specs/in-progress/MONEY-S3b-identity-accounts-slice.md` · 체크리스트 `requirements/reports/checklists/MONEY-S3b-identity-accounts.md`

| 바뀐 것 | 확인 |
|---|---|
| 짝 — portfolio 포트 `distinctUserIds` · API `ledgerOwnerIds` | build · test · 서버 회차 대상 5명 |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 없음 | — | — |

## 2026-11-18 F006 포지션 1단계(`feat/f006-position-overview`)

- `salt-server/src/market/domain/ports.ts` — Port `dailyClosesSince` 선언을 더했다. 기존 시험 전부 통과(서버 1895 · BFF 533 · FE check-types · lint)
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 체크리스트 `requirements/reports/checklists/F006-position-overview.md`

## 2026-11-18 F006 포지션 2단계(`feat/f006-position-trades`, 파일만 걸침)

- `salt-server/src/portfolio/domain/ports.ts` — 원장 Port `findLedger` · `lockLedger` · `findOwned` · `LedgerTransaction`(`findForRecalculation` · `findById` 대체). 이 REQ 몫 동작 무변경(국내 주식 기록 시험 통과)
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 체크리스트 `requirements/reports/checklists/F006-position-trades.md`

## 2026-11-21 날마다 다른 장 시간(`fix/kr-shifted-session`, `SRV-REQ-040` 짝)

- `minuteBarCoverage` — `hasClose` → `lastMinute`(마지막 버킷 분). 부르는 쪽이 그날 마감으로 종가 봉을 가른다
- `pruneMinuteCandlesOutside` — 실 DB `EXPLAIN`: `price_history_symbol_timeframe_timestamp_key` Index Scan(종목 · 5m · KST 하루 범위)
- 미충족: 없음(표 · 열 변경 0). 실데이터 복구 확인은 `SRV-REQ-040` 체크리스트

## 2026-12-02 코인 기사 종목 태그 · 매체 RSS 제목(SRV-REQ-072)

| 항목 | 결과 | 근거 |
|---|---|---|
| 걸친 변경 | 충족 | `market/domain/ports.ts` `MarketAssetRepository.activeNames`(활성 코인 이름 — 기사 종목 태그 사전). 표 · 마이그레이션 무변경 · `npm test` 2,087 통과 · 판단과 검증은 `salt-server/requirements/reports/checklists/SRV-REQ-072.md` |
## 2026-12-02 코인 판단 입력 셋(`fix/srv-req-067-069-coin-judgment-inputs`)

- `salt-server/src/market/domain/ports.ts` — Port `SentimentQuote` · `findSentimentQuotes` · 심리 `saveMany` · `findLatestMany(…, since)` 선언(`SRV-REQ-069`). 기존 시험 전부 통과(서버 `npm test` 2073 · `lint` · `build` · `test:layer-check`)
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 주인 체크리스트 `salt-server/requirements/reports/checklists/SRV-REQ-067.md` · `068` · `069`

## 2026-12-02 5분봉 다시 받기(`SRV-REQ-073`)

- `PrismaKrStockStore.ts` 에 받음 표 읽기 · 쓰기 — 고르기는 읽기 전용 재생으로 확인. 쓰기 문장은 마이그레이션 적용 전이라 실 DB 미실행(`SRV-REQ-073` 미검증 표)
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: `salt-server/requirements/reports/checklists/SRV-REQ-073.md`
