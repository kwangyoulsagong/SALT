---
id: DB-REQ-041
feature: F016
area: db
kind: SCHEMA
title: "등락 원천 · 분해 · 설명 스냅샷 표(market · coach)"
priority: high
created: 2026-11-06
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved.md
---

## Summary

`FEATURE-016` 표. 주인은 market(원천) · coach(스냅샷) — Express Prisma(S5 · S6 전), 이전 단계에서 Flyway 로(`DB-REQ-036` FR-4). 금액 열 0(%p · 수량 · 원 단위 수급은 NUMERIC).

## FR

| FR | 표 | 주인 | 내용 |
|---|---|---|---|
| FR-1 | `kr_news_title` | market | 원천 일련번호 PK · 제공처 · 시각 · 제목 · 대분류 · 관련 코드(최대 10 → 별 연결 표 `kr_news_title_symbol`) · 광고성 표시. **본문 열 0**. 보관 30일(정리 워커 나눠 지우기) · 인덱스 (종목 · 시각 desc) |
| FR-2 | `kr_vi_event` | market | (종목 · 발동 시각) 유일 · 정적/동적 · 해제 시각 · 발동가 · 괴리율 · 횟수 |
| FR-3 | `kr_market_action` | market | 시장(코스피 · 코스닥) · kind(circuit_breaker · sidecar) · 단계 · 방향 · 시작 · 끝 · source(feed · inferred) |
| FR-4 | `kr_sector_index_quote` · `kr_sector_index_daily` | market | 업종 코드 · 값 · 등락 · 시각 / 일별 종가 |
| FR-5 | `kr_flow_intraday` | market | 종목 · 시각 · 외국인 · 기관 · 개인 · 프로그램 순매수(수량 · 금액 NUMERIC). 하루 지나면 일별 표(`kr_stock_investor_flows`)가 정본 — ~~7일 보관~~ **35일 보관**(2026-11-13 — 프로그램 매매는 일별 표에 없어 원인 근거 '최근 거래일 평균의 n배'에 20거래일이 필요, `SRV-REQ-053` FR-11) |
| FR-6 | `kr_stock_quotes` 열 추가 | market | `vi_code` · `caution_flag` · `managed_flag` · `liquidation_flag` · `short_overheat_flag` · `last_trade_at` — 2단계 아님(추가만) |
| FR-7 | 코인 마켓 경보 | market | 기존 코인 마켓 표에 유의 · 주의 플래그 열 추가(어느 표인지는 착수 때 — `MarketAsset` 의 고래 · 폭 경로가 `asset_type` 을 거르지 않는 문제 `DB-REQ-033` 확인) |
| FR-8 | `move_explanation` | coach | 종목 · 자산군 · 거래일 · 사실 지문 · 문장 · 인용 id 배열 · 모델 · 게이트 · 생성 시각. 불변(UPDATE 차단 트리거 — 판정 원장과 같은 방식) · (종목 · 거래일 · 지문) 유일 |
| FR-9 | 교차 스키마 조인 0 — coach 는 market 공개 API 로만 읽는다(`msa-services.md` §5) | — | — |

## 진행 — 단계 A done(2026-11-06)

| FR | 상태 | 마이그레이션 |
|---|---|---|
| FR-2 `kr_vi_event` | done | `20261106140100_kr_vi_event` — PK (code, triggered_at). **FK 없음** — 현황에 ETN(Q 접두) · 마스터 밖 코드가 섞여 온다(실측) |
| FR-3 `kr_market_action` | done | `20261106140200_kr_market_action` — PK (market, trade_date, kind, stage) · upsert 는 끝 시각만 채우고 `feed` 가 `inferred` 를 이긴다 |
| FR-6 열 추가 | done | `20261106140000_kr_stock_quote_status_columns` — 열 6, 추가만 |
| 그 밖 | 단계 B~D | FR-1 · 4 · 5 · 7 · 8 |

- 롤백 SQL 은 각 마이그레이션 머리. 로컬 운영 DB 적용(2026-11-06 10:5x, `prisma migrate deploy`)
- 실행 계획(2026-11-06 `EXPLAIN ANALYZE`): `latestViEvents` 는 지금 76행이라 순차 스캔 0.17ms — 순차 스캔을 끄면 `kr_vi_event_pkey` 비트맵 인덱스 스캔(Index Cond 에 `code = ANY` · `triggered_at >=` 둘 다)이라 표가 커지면 PK 를 탄다. `marketActions` 는 하루 0~6행 표라 순차 스캔 0.12ms. 보존 정리는 아직 없다(시장 전체 하루 수백 행 — 단계 B 정리 워커와 같이, `DB-REQ-041` FR-1 의 나눠 지우기)
- 루트 `requirements/specs/done/F016-A-market-status-tags-slice.md`

## 진행 — 단계 B done(2026-11-06)

| FR | 상태 | 마이그레이션 |
|---|---|---|
| FR-1 `kr_news_title` · `kr_news_title_symbol` | done | `20261106160000_kr_news_title` — 일련번호 PK · 본문 · 링크 열 0 · 연결 표에 게시 시각을 같이 둬 `(code, published_at desc)` 한 인덱스 · FK CASCADE(정리가 제목만 지운다) · 마스터 FK 없음(ETN) |
| FR-4 `kr_sector_index_quote` · `kr_sector_index_daily` | done | `20261106160100_kr_sector_index` — 최신 한 행 + (코드, 거래일) 한 행(장 끝 값 = 종가) |
| FR-5 `kr_flow_intraday` | 부분 | `20261106160200_kr_flow_intraday` — 프로그램 순매수 · 매수 · 매도(원) 열만. 외국인 · 기관 · 개인 열은 원천이 생길 때 추가 마이그레이션(모의 키 거부) |
| 보존 | done | 제목 30일(→ 400일 F017 단계 6) · 장중 수급 ~~7일~~ 35일(2026-11-13) · `kr_vi_event` 30일 — 5,000행씩 나눠 지운다 |

- 로컬 운영 DB 적용(2026-11-06 11:5x). `prisma migrate diff`(DB → 스키마) 남은 차이는 기존 인덱스 이름 둘뿐(이번 변경 밖)
- EXPLAIN(2026-11-06): 오늘 소식 = `kr_news_title_symbol_code_published_at_idx`(Index Cond code · published_at) → `kr_news_title_pkey` 0.14ms · 장중 수급 = `kr_flow_intraday_pkey` 역방향 0.03ms
- 루트 `requirements/specs/done/F016-B-kr-news-flows-slice.md`

## 진행 — 단계 C done(2026-11-09)

| FR | 상태 | 구현 |
|---|---|---|
| β · σ 표 · 뷰 | done | `20261109090000_forecast_move_beta` — `forecast.move_beta`(symbol, as_of) · `v_move_beta_export`(종목별 최신). 쓰기 forecast · 읽기 서버 market(export 뷰). 사용자 열 0 |
| 업종 중분류 | done | `20261109090100_kr_stock_master_sector_mid` — `kr_stock_master.sector_mid_code`(추가만, NULL 허용) |
| 지수 이름 | done | `20261109090200_kr_index_name` — 원천 이름(`전기·전자`) 한 행씩 |
| FR-7 코인 마켓 경보 | done(정정) | ~~기존 코인 마켓 표에 유의 · 주의 플래그 열 추가~~ **열을 더하지 않는다** — `forecast.v_market_warning`(F010 매일 스냅샷, 같은 공식 원천)을 서버가 읽는다 |
| 지수 일별 | done | 기존 `kr_sector_index_daily` 에 시장 지수 셋(`0001` · `1001` · `2001`)도 — KIS 가 같은 업종 코드 체계 |

- 로컬 적용 2026-11-09. 롤백 SQL 은 각 파일 머리. `forecast` 를 `public` 에서 읽는 자리 +1(`kr_sector_index_daily` · `kr_stock_master.sector_mid_code`) — `DB-REQ-036` 부록 B9
- 루트 `requirements/specs/done/F016-C-move-split-facts-slice.md`

## 진행 — 단계 D done(2026-11-12)

| FR | 상태 | 구현 |
|---|---|---|
| FR-8 `move_explanation` | done | `20261112120000_move_explanation` — 시도 하나 = 한 행(실패도 — 같은 지문 LLM 1회 · 하루 상한을 센다) · `(asset_class, symbol, trade_date, fingerprint)` 유일 · 게이트 CHECK(ok ⇔ 문장 · 인용 ≥1) · UPDATE 차단 트리거(`judgment_ledger_immutable` 재사용) · 사용자 열 0 · 원문 0. export 뷰 `v_move_explanation_export`(예측 주간 리포트만 읽는다) |
| FR-9 교차 스키마 0 | done | coach 는 market 공개 API `whyMovedCard` 로만 카드를 읽는다 — 조인 0 |

- EXPLAIN: 그날 시도 읽기 `move_explanation_day_idx` 인덱스 스캔 0.15ms(버퍼 2)

## Acceptance Criteria

- [ ] 마이그레이션 목적 하나씩(표 추가 · 열 추가 분리) · 롤백 SQL
- [x] 본문 열 0(스키마 grep) · `move_explanation` UPDATE 실패 테스트(로컬 DB 실측 — 트리거 오류)
- [ ] 새 쿼리 EXPLAIN(종목 · 시각 인덱스)

## 계약 영향

- `SRV-REQ-051` · `SRV-REQ-052` · `DB-REQ-036` 부록 A(주인 표에 행 추가)

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-11-12 | F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — FR-1 시황 · 공시 제목 보관 30 → 400일 — 측정 태그의 1년 표본(`SRV-REQ-053` FR-6). 하루 약 1,400행(관련 종목 있는 것만) → 약 56만 행. 정리는 같은 워커가 나눠 지운다 |
| 2026-11-06 | 신규(to-do) |
| 2026-11-06 | 단계 B done — FR-1 · 4 · FR-5 부분(프로그램 열만) · 보존 정리 · 로컬 적용 |
| 2026-11-06 | in-progress — 단계 A(FR-2 · 3 · 6) done · 로컬 적용. FR-2 FK 없음 결정(ETN 코드) |
| 2026-11-09 | 단계 C done — `move_beta` · `v_move_beta_export` · 업종 중분류 열 · 지수 이름 표. FR-7 정정(새 열 대신 기존 스냅샷 뷰) |
| 2026-11-09 | 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `PrismaKrMoveSourceStore.newsTitle(serial, code)` — 연결 PK(serial, code) → 제목 PK, 광고성 제외(본문 찾기 입력) |
| 2026-11-10 | `PrismaKrMoveSourceStore` 읽기 둘 — `sectorBoard`(업종 최신 값 + 이름, 20행 안팎) · `searchNewsTitles`(일주일 창 `ILIKE` · `published_at` 인덱스 0.26ms) — 검색 모달 `SRV-REQ-055` `dd0bbdcc`. DDL 0. 저장된 시황 제목 39행 제어 문자 정리(`0df7784e`, 규칙 주인 `SRV-REQ-051`) |
| 2026-11-12 | 단계 D — FR-8 · FR-9 done. 정정: 실패 시도도 행으로(같은 지문 LLM 1회의 근거 · 품질 감사) · export 뷰 더함(예측 리포트) |
| 2026-11-13 | F017 v4 순서 1b 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): `kr_flow_intraday` 보관 7 → 35일(`KR_FLOW_INTRADAY_RETENTION_DAYS`) — 스키마 변경 0 · 정리 배치가 다음 회차부터 덜 지운다(유니버스 50 × 하루 약 40행 × 35일 ≈ 7만 행). 주인 REQ `SRV-REQ-053` FR-11 · 17 · `BFF-REQ-052` FR-6(앞당김) · `FE-REQ-063` FR-9 |
| 2026-11-14 | `PrismaKrMoveSourceStore.newsTitlesForAiBody` — `kr_news_title` 읽기 하나 더함(AI 경로 본문 입력, `SRV-REQ-058` 2a) · 표 · 쓰기 무변경 |
| 2026-12-01 | `PrismaKrMoveSourceStore` 에 구멍 표 `kr_news_title_gap` 읽기 · 쓰기 넷(`fix/kr-news-title-gap`, `SRV-REQ-064`) — `kr_news_title` 쓰기 규칙 무변경 |
