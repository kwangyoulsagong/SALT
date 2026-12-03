---
id: DB-REQ-041
feature: F016
area: db
kind: SCHEMA
title: "시장 > 등락 원천 · 분해 · 설명 스냅샷 표(market · coach) 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved.md
---

## Summary

`FEATURE-016`(왜 움직였나)이 쓰는 market 원천 표와 coach 설명 스냅샷 표를 정의한다. 시황 제목 · 변동성 중단 · 업종 지수 · 장중 수급 · 종목 상태 열 · `move_explanation` 이 여기에 든다.

주인은 market(원천)과 coach(스냅샷)이고, Express Prisma(S5 · S6 전)로 만든다. 이전 단계에서 Flyway 로 옮긴다(`DB-REQ-036` FR-4). 금액 열은 0이다(%p · 수량 · 원 단위 수급은 NUMERIC). 마이그레이션은 목적 하나씩(표 추가 · 열 추가 분리)이며 롤백 SQL 을 각 파일 머리에 둔다.

## Data Definition

### market 표

#### kr_news_title · kr_news_title_symbol — 시황 · 공시 제목 (FR-1)

`20261106160000_kr_news_title`.

| 컬럼 | 설명 |
|---|---|
| 원천 일련번호 | 기본키 |
| 제공처 · 시각 · 제목 · 대분류 | 본문 · 링크 열은 0 |
| 광고성 표시 | 본문 찾기 입력에서는 광고성을 제외한다 |

- 관련 코드는 최대 10개이며 별 연결 표 `kr_news_title_symbol` 에 둔다. 연결 표에 게시 시각을 같이 둬 `(code, published_at desc)` 한 인덱스를 쓴다. FK CASCADE(정리가 제목만 지운다). 마스터 FK 는 없다(ETN).
- 보존 400일. 하루 약 1,400행(관련 종목 있는 것만), 약 56만 행이다. 정리 워커가 5,000행씩 나눠 지운다.
- EXPLAIN(2026-11-06): 오늘 소식은 `kr_news_title_symbol_code_published_at_idx`(Index Cond code · published_at) → `kr_news_title_pkey` 0.14ms.
- 읽기: `PrismaKrMoveSourceStore.newsTitle(serial, code)`(연결 기본키 → 제목 기본키) · `searchNewsTitles`(일주일 창 `ILIKE` · `published_at` 인덱스 0.26ms) · `newsTitlesForAiBody`(AI 경로 본문 입력, `SRV-REQ-058` 2a). 구멍 표 `kr_news_title_gap` 읽기 · 쓰기 넷은 `SRV-REQ-064`.

#### kr_vi_event — 변동성 완화 장치 (FR-2)

`20261106140100_kr_vi_event`.

| 컬럼 | 설명 |
|---|---|
| (종목 · 발동 시각) | 기본키 `(code, triggered_at)` |
| 정적/동적 · 해제 시각 · 발동가 · 괴리율 · 횟수 | |

- FK 는 없다. 현황에 ETN(Q 접두) · 마스터 밖 코드가 섞여 온다(실측).
- 보존 30일, 5,000행씩 나눠 지운다.
- 실행 계획: `latestViEvents` 는 76행이라 순차 스캔 0.17ms 이고, 순차 스캔을 끄면 `kr_vi_event_pkey` 비트맵 인덱스 스캔(Index Cond `code = ANY` · `triggered_at >=`)이라 표가 커지면 기본키를 탄다.

#### kr_market_action — 시장 조치 (FR-3)

`20261106140200_kr_market_action`.

| 컬럼 | 설명 |
|---|---|
| 기본키 | `(market, trade_date, kind, stage)` |
| 시장 | 코스피 · 코스닥 |
| `kind` | circuit_breaker · sidecar |
| 단계 · 방향 · 시작 · 끝 | |
| `source` | feed · inferred |

- upsert 는 끝 시각만 채우고 `feed` 가 `inferred` 를 이긴다. 하루 0~6행 표라 순차 스캔 0.12ms(`marketActions`).

#### kr_sector_index_quote · kr_sector_index_daily — 업종 지수 (FR-4)

`20261106160100_kr_sector_index`.

| 표 | 내용 |
|---|---|
| `kr_sector_index_quote` | 업종 코드 · 값 · 등락 · 시각. 최신 한 행 |
| `kr_sector_index_daily` | (코드, 거래일) 한 행. 장 끝 값 = 종가 |

- `kr_sector_index_daily` 에 시장 지수 셋(`0001` · `1001` · `2001`)도 담는다. KIS 가 같은 업종 코드 체계라서다.
- 업종 최신 값 + 이름 20행 안팎은 `sectorBoard` 가 읽는다. `kr_stock_master.sector_mid_code`(추가만, NULL 허용)가 업종 중분류 칸이다(`20261109090100_kr_stock_master_sector_mid`).
- 지수 이름 표 `kr_index_name` 은 원천 이름(`전기·전자`) 한 행씩이다(`20261109090200_kr_index_name`).

#### kr_flow_intraday — 장중 수급 (FR-5)

`20261106160200_kr_flow_intraday`.

| 컬럼 | 설명 |
|---|---|
| 종목 · 시각 | 기본키 |
| 프로그램 순매수 · 매수 · 매도(원) | 지금 있는 열 |
| 외국인 · 기관 · 개인 순매수 | 원천이 생길 때 추가 마이그레이션(모의 키 거부) |

- 하루 지나면 일별 표(`kr_stock_investor_flows`)가 정본이다.
- 보존 35일(`KR_FLOW_INTRADAY_RETENTION_DAYS`). 프로그램 매매는 일별 표에 없어 원인 근거 "최근 거래일 평균의 n배"에 20거래일이 필요하다(`SRV-REQ-053` FR-11). 유니버스 50 × 하루 약 40행 × 35일, 약 7만 행이다.
- EXPLAIN: 장중 수급은 `kr_flow_intraday_pkey` 역방향 0.03ms.

#### kr_stock_quotes — 종목 상태 열 (FR-6)

`20261106140000_kr_stock_quote_status_columns`. 열 6개를 더했다(추가만).

| 컬럼 | 설명 |
|---|---|
| `vi_code` | 변동성 완화 장치 코드 |
| `caution_flag` · `managed_flag` · `liquidation_flag` · `short_overheat_flag` | 상태 플래그 |
| `last_trade_at` | 마지막 체결 시각 |

#### 코인 마켓 경보 (FR-7)

- 새 열을 더하지 않는다. 서버가 `forecast.v_market_warning`(F010 매일 스냅샷, 같은 공식 원천)을 읽는다.

#### 예측용 표 (단계 C)

- `forecast.move_beta`(symbol, as_of) · `v_move_beta_export`(종목별 최신). 마이그레이션 `20261109090000_forecast_move_beta`. 쓰기는 forecast, 읽기는 서버 market(export 뷰). 사용자 열 0.
- 예측이 `public` 에서 읽는 자리가 하나 늘었다(`kr_sector_index_daily` · `kr_stock_master.sector_mid_code`) — `DB-REQ-036` 부록 B9.

### coach 표

#### move_explanation — 설명 스냅샷 (FR-8)

`20261112120000_move_explanation`.

| 컬럼 | 설명 |
|---|---|
| 종목 · 자산군 · 거래일 · 사실 지문 | `(asset_class, symbol, trade_date, fingerprint)` 유일 |
| 문장 · 인용 id 배열 · 모델 · 게이트 · 생성 시각 | |

- 시도 하나가 한 행이다. 실패도 행으로 남긴다(같은 지문 LLM 1회 · 하루 상한을 세는 근거, 품질 감사).
- 게이트 CHECK: ok ⇔ 문장 · 인용 1개 이상.
- 불변이다. UPDATE 차단 트리거(`judgment_ledger_immutable` 재사용). 사용자 열 0 · 원문 0.
- export 뷰 `v_move_explanation_export`(예측 주간 리포트만 읽는다).
- EXPLAIN: 그날 시도 읽기 `move_explanation_day_idx` 인덱스 스캔 0.15ms(버퍼 2).

### 교차 스키마 (FR-9)

- 교차 스키마 조인은 0이다. coach 는 market 공개 API `whyMovedCard` 로만 카드를 읽는다(`msa-services.md` §5).

### 계약 영향

- `SRV-REQ-051` · `SRV-REQ-052` · `DB-REQ-036` 부록 A(주인 표에 행 추가)

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 단계별 진행 표를 표별 정의로 풀었다
  - 구현: 단계 A(2026-11-06, 루트 `requirements/specs/done/F016-A-market-status-tags-slice.md`) FR-2 · 3 · 6, 로컬 운영 DB 적용 2026-11-06 10:5x(`prisma migrate deploy`). 단계 B(2026-11-06, `requirements/specs/done/F016-B-kr-news-flows-slice.md`) FR-1 · 4 · FR-5 부분, 적용 11:5x. 단계 C(2026-11-09, `requirements/specs/done/F016-C-move-split-facts-slice.md`) 로컬 적용. 단계 D(2026-11-12) FR-8 · 9. 보존 정리는 단계 B 정리 워커. `prisma migrate diff`(DB → 스키마) 남은 차이는 기존 인덱스 이름 둘뿐(이번 변경 밖)
  - 수용 기준(이전 본문): 마이그레이션 목적 하나씩 · 롤백 SQL — 미완. 본문 열 0(스키마 grep) · `move_explanation` UPDATE 실패 테스트 — 완료(로컬 DB 실측, 트리거 오류). 새 쿼리 EXPLAIN(종목 · 시각 인덱스) — 미완
  - 정정: FR-7 은 "기존 코인 마켓 표에 유의 · 주의 플래그 열 추가(어느 표인지는 착수 때 — `MarketAsset` 의 고래 · 폭 경로가 `asset_type` 을 거르지 않는 문제 `DB-REQ-033` 확인)"였으나 열을 더하지 않고 기존 스냅샷 뷰를 읽는다(단계 C). FR-5 보존은 7일에서 35일로(2026-11-13). FR-1 보존은 30일에서 400일로(F017 단계 6 — 측정 태그의 1년 표본). FR-6 은 "2단계 아님(추가만)"
  - 확인: 실행 계획은 2026-11-06 `EXPLAIN ANALYZE`. `kr_vi_event` · `kr_market_action` · `kr_stock_quotes` · `forecast` 스키마 읽기는 위 단계 표대로이며, 보존 정리는 `DB-REQ-041` FR-1 의 나눠 지우기
  - 기타: 저장된 시황 제목 39행 제어 문자 정리(`0df7784e`, 규칙 주인 `SRV-REQ-051`), 검색 모달 `SRV-REQ-055` `dd0bbdcc`. 기사 본문 주인은 `SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068`. 2026-11-13 F017 v4 순서 1b 짝(`feat/f017-v4-s1-scenario-always`) 주인 REQ `SRV-REQ-053` FR-11 · 17 · `BFF-REQ-052` FR-6(앞당김) · `FE-REQ-063` FR-9
- **2026-12-01**: `PrismaKrMoveSourceStore` 에 구멍 표 `kr_news_title_gap` 읽기 · 쓰기 넷(`fix/kr-news-title-gap`, `SRV-REQ-064`) — `kr_news_title` 쓰기 규칙 무변경
- **2026-11-14**: `PrismaKrMoveSourceStore.newsTitlesForAiBody` — `kr_news_title` 읽기 하나 더함(AI 경로 본문 입력, `SRV-REQ-058` 2a) · 표 · 쓰기 무변경
- **2026-11-13**: F017 v4 순서 1b 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): `kr_flow_intraday` 보관 7 → 35일(`KR_FLOW_INTRADAY_RETENTION_DAYS`) — 스키마 변경 0 · 정리 배치가 다음 회차부터 덜 지운다(유니버스 50 × 하루 약 40행 × 35일 ≈ 7만 행). 주인 REQ `SRV-REQ-053` FR-11 · 17 · `BFF-REQ-052` FR-6(앞당김) · `FE-REQ-063` FR-9
- **2026-11-12**: 단계 D — FR-8 · FR-9 done. 정정: 실패 시도도 행으로(같은 지문 LLM 1회의 근거 · 품질 감사) · export 뷰 더함(예측 리포트)
- **2026-11-12**: F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — FR-1 시황 · 공시 제목 보관 30 → 400일 — 측정 태그의 1년 표본(`SRV-REQ-053` FR-6). 하루 약 1,400행(관련 종목 있는 것만) → 약 56만 행. 정리는 같은 워커가 나눠 지운다
- **2026-11-10**: `PrismaKrMoveSourceStore` 읽기 둘 — `sectorBoard`(업종 최신 값 + 이름, 20행 안팎) · `searchNewsTitles`(일주일 창 `ILIKE` · `published_at` 인덱스 0.26ms) — 검색 모달 `SRV-REQ-055` `dd0bbdcc`. DDL 0. 저장된 시황 제목 39행 제어 문자 정리(`0df7784e`, 규칙 주인 `SRV-REQ-051`)
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `PrismaKrMoveSourceStore.newsTitle(serial, code)` — 연결 PK(serial, code) → 제목 PK, 광고성 제외(본문 찾기 입력)
- **2026-11-09**: 단계 C done — `move_beta` · `v_move_beta_export` · 업종 중분류 열 · 지수 이름 표. FR-7 정정(새 열 대신 기존 스냅샷 뷰)
- **2026-11-06**: in-progress — 단계 A(FR-2 · 3 · 6) done · 로컬 적용. FR-2 FK 없음 결정(ETN 코드)
- **2026-11-06**: 단계 B done — FR-1 · 4 · FR-5 부분(프로그램 열만) · 보존 정리 · 로컬 적용
- **2026-11-06**: 신규(to-do)
