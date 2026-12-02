---
id: SRV-REQ-051
feature: F016
area: server
kind: FUNC
title: "market — 등락 원천 수집(국내 시황/공시 제목 · VI · 장운영 · 업종 지수 · 장중 수급) · 등락 분해 · 시장 상태 태그"
priority: high
created: 2026-11-06
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved.md
---

## Summary

`FEATURE-016` 의 ①(숫자 분해) · ②(같은 날 사실) · 상태 태그 몫. 서비스 = **market**(Express — S5 전, `msa-services.md` §3 "이전 전 서비스 기능은 Express · 이전을 막는 의존 0").
원천은 KIS 조회 TR(모의 키로 2026-11-06 확인 — 리서치 §0-3)과 기존 코인 수집. LLM 0.

## 착수 전 네 질문(`msa-services.md` §1)

| 질문 | 답 |
|---|---|
| 서비스 | market |
| 단계 | Express(S5 전). 새 표는 S5 이전 때 Flyway 로 같이 옮긴다 |
| 표 주인 | 전부 market(`DB-REQ-041`). coach 의 `move_explanation` 은 `SRV-REQ-052` |
| BFF 계약 | 새 경로 · 기존 국내 시세 응답에 칸 추가(`BFF-REQ-051`) |

## FR

| FR | 내용 |
|---|---|
| FR-1 | **시황/공시 제목 수집** — KIS 종합 시황/공시(제목) `FHKST01011800` 을 추적 국내 종목(유니버스 · 관심)마다 장중 5분 · 장외 30분. 저장: 제공처 · 시각 · 제목 · 관련 종목 코드 · 대분류 코드 · 원천 일련번호(유일). **본문 0 · 링크 없음(원천에 없다)**. 광고성 거르기 규칙(제목 패턴 · 제공처 목록 — 서버 설정) · 보관 30일 |
| FR-2 | **VI 현황 수집** — `FHPST01390000` 시장 전체 한 번 호출 · 장중 1분. 발동 · 해제 시각 · 정적/동적 · 발동가 · 괴리율 · 횟수. 같은 (종목 · 발동 시각) 한 행 |
| FR-3 | **시장 조치(서킷브레이커 · 사이드카)** — 장운영정보 실시간(KRX) 필드 실측 후 수신(웹소켓 슬롯 하나). 실측 전 · 수신 실패 땐 추정: 지수 전일 대비 -8% 이하 + 지수 · 대형주 체결 멈춤 1분 → `kind=circuit_breaker, source=inferred`. 사이드카는 실측된 필드로만(추정 0) |
| FR-4 | **업종 지수** — 국내업종 현재지수(유니버스 종목의 ~~`sector_code`~~ 업종 — **정정 2026-11-09: 중분류 `sector_mid_code` 우선**) ~~장중 1분~~ · 일별 종가. 지수 3종(0001 · 1001 · 2001) 기존 그대로 |
| FR-5 | **장중 수급** — 종목별 투자자(외국인 · 기관 · 개인) · 프로그램 매매(체결) 장중 10분 — 유니버스만 · KIS 우선순위 맨 뒤(시세 먼저 — `FEATURE-011` FR-91) |
| FR-6 | **종목 상태 칸 넓히기** — 현재가 응답의 `vi_cls_code` · `ovtm_vi_cls_code` · `invt_caful_yn` · `mang_issu_cls_code` · `sltr_yn` · `short_over_yn` 를 `kr_stock_quotes` 에. 기존 `krStatusBadges` 를 VI · 투자유의 · 관리 · 정리매매 · 단기과열로 넓힌다 · **마지막 체결 시각** 칸(정지 · 단일가 때 표시용) |
| FR-7 | **등락 분해** `SplitDailyMove` — 국내: 시장 몫 = β_시장 × 지수 등락 · 업종 몫 = β_업종 × (업종 − 지수) · 고유 = 나머지. 코인: BTC 몫 = btc_beta × BTC 등락 · 고유 = 나머지. β 는 forecast export 뷰(`FC-REQ-027`) — 못 읽으면 β=1(시장 조정) + `method=market_adjusted` 라벨. 합 = 등락(반올림 전 정확히). 금액 아님 — %p |
| FR-8 | **카드 조건** — |등락| ≥ max(최소 %, k × σ60) 또는 오늘 VI · 시장 조치 · 정지 · 경보. k · 최소 % 는 서버 설정 · ~~σ 창은 서버 설정~~ σ60 은 예측 배치 설정(정정 2026-11-09) · ~~값은 분포 보고 — `FEATURE-016` Q6~~ k 2.5 · 최소 3%(분포, 2026-11-09) |
| FR-9 | **같은 날 사실 목록** `ListMoveFacts` — 시각순 · id · kind(news · disclosure · vi · market_action · halt · warn · flow · crypto_news · crypto_warning) · 출처 · 시각 · 제목/값. 원천 하나 실패 = 그 kind 만 `unavailable` |
| FR-10 | **코인 쪽** — 기존 `NewsArticle`(코인 태그) · 업비트 마켓 상세 유의/주의 플래그(공식 `market/all` 상세 — 수집 워커에 칸 추가) · ~~거래소 공지(비공식 공지 JSON)~~ **안 쓴다**(사용자 결정(2026-11-06): *"업비트 공지는 안한다"*) |
| FR-11 | 소유자 판정 — 국내 경로는 기존 `assertViewer`. 코인은 로그인 사용자 |
| FR-12 | 신선도 — 원천별 마지막 수집 시각을 `ops/salt.sh status` 신선도 쿼리에(`OPS-002` · `workers-external.md`) |

## 진행 — 단계 A done(2026-11-06)

| FR | 상태 | 구현 |
|---|---|---|
| FR-2 VI | done | `KisClient.viEventsPage` · `PollKrViEvents`(정규장 · 종가 단일가 매분, 한도 맨 뒤) · `kr_vi_event`. **실측: KIS 는 최근 30건 한 쪽만 준다**(연속 조회 머리 빈 값) — 1분에 30건 넘게 발동하면 앞쪽 종류 · 시각을 놓친다(칩은 현재가 `vi_cls_code` 로 선다) |
| FR-3 시장 조치 | 부분 | 서킷브레이커 **추정** done — `detectKrCircuitBreakers`(지수 분 기록이 60초 이상 같은 값 + 전일 대비 -8 · -15 · -20% 이하 · 1 · 2단계는 14:50 뒤 0) · `InferKrMarketActions`. ~~지수 · 대형주 체결 멈춤 1분~~ → 지수 분 기록 멈춤 1분(대형주 체결 칸이 폴링 종목엔 1분 오차라 지수만 — 2026-11-06 재생에서 같은 답). 장운영정보 실시간(feed) · 사이드카는 남음(발동일 실측) |
| FR-6 상태 칸 | done | 현재가 응답 필드 다섯 · `last_trade_at`(실시간 = 체결 시각 · 폴링 = 누적 거래량이 는 회차). `krStatusBadges` 에 `paused` · `vi` · `attention` · `liquidation`(+ 관리 · 단기과열 플래그). 응답의 `lastTradeAt` 은 값이 멈춘 이유가 있을 때만(`krVisibleLastTrade`) |
| 그 밖 | ~~단계 B~D~~ 단계 C · D | ~~FR-1 · 4 · 5(B)~~ · FR-7~10(C) · FR-11 기존 판정 그대로 · ~~FR-12 신선도(B 수집 워커와 함께)~~ |

루트 `requirements/specs/done/F016-A-market-status-tags-slice.md`

## 진행 — 단계 B done(2026-11-06)

| FR | 상태 | 구현 |
|---|---|---|
| FR-1 시황/공시 제목 | done(정정) | ~~종목마다 장중 5분 · 장외 30분~~ → **시장 전체 한 번**(종목 칸 빈 값 — 실측 40건/쪽) · KST 07~20시 2분 · 그 밖 30분 · 받은 마지막 게시 시각까지 쪽 넘김(5쪽 상한). 관련 종목 없는 제목은 버림 · 공시 = 제공처 이름에 "공시" · 광고성 `KR_NEWS_PROMO_PATTERNS`(표시만 뺌) · 30일 정리. `PollKrNewsTitles` · `GetKrStockNews` |
| FR-4 업종 지수 | done | 유니버스 종목의 `sector_code`(→ `krSectorIndexCodeOf`, `0000` · `x001` 제외) · 지수 TR 그대로 · ~~정규장 매분~~ ~~5분~~ 장중 :15 · :45 + 15:40 종가(cron — 매분 · 5분 판이 다음 분 현재가 폴링을 건너뛰게 했다, 측정 `c7ba1262`) · 최신 + 일별. `PollKrSectorIndices` |
| FR-5 장중 수급 | 부분 | **프로그램 매매 누적(체결, `FHPPG04650101`)만** — 유니버스 장중 10분(cron :x3 — 회차가 걸친 분에 실시간 슬롯 밖 폴링 종목 현재가가 한 번 건너뜀은 남음, 체크리스트) · 금액 원(실측) · 초과 한 건은 그 종목만 건너뛰고 연속 셋이면 양보(첫 판의 "초과 = 양보"가 장중 매 회차 0/50 — `13b5784e`). 외국인 · 기관 장중 추정(`FHPTJ04160001`)은 모의 키 거부(`OPSQ2001`) — 실전 키 때. `PollKrProgramFlows` · `GetKrIntradayFlows` |
| FR-12 신선도 | done | `ops/salt.sh status` 세 줄(시황 제목 6시간 ✗ · 프로그램 · 업종은 시각만) |
| 보존 | done | `PruneKrMoveSources` 평일 15:55 — 제목 30일 · 장중 수급 7일 · VI 30일(단계 A 가 남긴 것), 5,000행씩 |

- 허용 목록 TR 둘 더(`FHKST01011800` · `FHPPG04650101`). 새 경로 `GET /api/market/kr/:code/news` · `/:code/flows/intraday`(소유자 전용 · 저장값만)
- 부가 호출 사이 1초(`KR_SUPPLEMENT_SPACING_MS`) — 몰리면 KIS 초과 → 클라이언트 감속이 현재가까지 세운다(13:40 측정 폴링 종목 75~105초, `b36bd57a`)
- 업종 · 프로그램은 시세 사슬(`kr-quote-poll`)에 붙이지 않는다 — 사슬이 1분을 넘기면 사슬 끝 "10분 정각" 판정이 회차를 버렸다(12:00 0행, `158d5940`)
- 루트 `requirements/specs/done/F016-B-kr-news-flows-slice.md`

## 진행 — 단계 C done(2026-11-09)

| FR | 상태 | 구현 |
|---|---|---|
| FR-7 분해 | done | `domain/MoveSplit.ts` `splitDailyMove` — 시장 = β × 지수 · 업종 = β × (업종 − 지수) · 종목 = 등락 − 둘(뺄셈이 정의 · 합 = 등락). β 는 `forecast.v_move_beta_export`(7일 넘으면 없음) — 못 읽으면 β=1 `market_adjusted` · 코인 BTC 는 `benchmark`. 업종은 30분 박자라 장중 40분 안 · 같은 거래일 값만(`isUsableSectorQuote`). 지수가 다른 거래일이면 분해 없음 |
| FR-8 카드 조건 | done(정정) | `moveCardReasons` — \|등락\| ≥ max(`MOVE_CARD_MIN_RATE` 3, `MOVE_CARD_K` 2.5 × σ) 또는 그날 VI · 시장 조치 · 정지 · 경보. **σ 창은 서버 설정이 아니라 예측 배치 설정**(~~σ 창은 서버 설정~~ 정정 2026-11-09 — 요청 때 일봉을 집계하지 않으려 배치가 σ60 을 미리 낸다). k · 최소 % 는 분포로 정했다(체크리스트 — 종목당 한 달 약 0.7회). 표 행 `moveCard`(국내 표 · 코인 시장 개요)도 같은 판정(`moveCard.ts`) |
| FR-9 같은 날 사실 | done | `GetKrWhyMoved` — 시황/공시 제목 · VI(최근 하나) · 시장 조치 · 정지/경보 상태 · 프로그램 순매수(원). 원천 하나 실패면 그 kind 만 `unavailable` · 시각순 상한 30 |
| FR-10 코인 | done(정정) | `GetCryptoWhyMoved` — 그날(09:00 KST 뒤) 기사 제목 · 거래소 유의/주의. ~~업비트 마켓 상세 플래그를 수집 워커에 칸 추가~~ **새 열 대신 매일 스냅샷 `forecast.v_market_warning`**(같은 공식 원천 — 두 곳에 두지 않는다, 2일 넘으면 없음) |
| 지수 · 업종 일별 | done | KIS `FHKUP03500100`(허용 목록 +1) — 지수 셋 + 유니버스 업종 1년 · 매일 16:05 + 기동 때. 200행 미만이면 다시 거슬러 · 오늘 행은 16:00 뒤만 · 이름은 원천 값(`kr_index_name`). **업종 = 중분류 우선**(대분류 0027 제조업이 반도체 지배 — 동화약품 업종 β −3.5 → 중분류 0009 제약 0.40) |
| 부가 작업 실패 셈 | done | `SupplementFailures` 한 곳 — 업종 15:40 종가 회차가 초과 하나로 0행이던 것(11-06 서버 로그) · 프로그램 · 지수 일별 같은 규칙 |

- 경로 `GET /api/market/kr/:code/why-moved`(소유자) · `GET /api/investment/crypto/:symbol/why-moved`(로그인) — 저장값만 · Swagger `failOnErrors` 생성 확인
- 루트 `requirements/specs/done/F016-C-move-split-facts-slice.md`

## Acceptance Criteria

- [x] 분해 합 = 등락 — 경계 표 테스트(β 없음 · 업종 없음 · 지수 실패 · 코인) — `whyMoved.test.ts`
- [ ] 수집 워커 실호출(모의 키) — 시황 제목 · VI · 업종 · 수급 행 생김 · 중복 0(같은 원천 일련번호 · 발동 시각)
- [ ] 기사 본문 열 0 · 포털 검색 호출 0 · 주문/계좌 TR 0(허용 목록 테스트에 새 TR 넷)
- [ ] 정지 중 마지막 체결 시각이 응답에 · 1분 안
- [ ] KIS 처리량: 수집 추가 뒤 시세 갱신 지연 악화 0(장중 측정)

## 계약 영향

- DB `DB-REQ-041` · coach `SRV-REQ-052` · 예측 `FC-REQ-027`(β 뷰) · BFF `BFF-REQ-051` · 기존 국내 시세 응답 칸 추가(`SRV-REQ-040` · `BFF-REQ-040`)

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-11-12 | F017 단계 6(측정 태그 · `SRV-REQ-053` FR-6)이 이 REQ 자리에 더함 — 왜 움직였나 같은 날 사실(국내 제목 · 코인 기사)에 측정 태그 — 목록 상한으로 남은 행만 · 원천 관련 종목으로 묶음 기사 거름 |
| 2026-11-06 | 신규(to-do) — 딥리서치 `requirements/reports/research/2026-11-06-why-moved.md` · `ADR-009` |
| 2026-11-06 | ~~사용자 결정 — 업비트 비공식 공지 사용(저빈도 · 차단 시 중단)~~ 곧이어 정정(아래) |
| 2026-11-06 | 사용자 결정(2026-11-06): *"업비트 공지는 안한다"* — FR-10 거래소 공지 뺌(공식 마켓 플래그만) |
| 2026-11-06 | 단계 B 확인 2회차 — 레이어 훅 사후 실행을 제대로 다시(첫 보고는 검사 없이 통과) · 단계 A 가 넘긴 VI 30건 초과를 셈(분당 최대 15 · 초과 0) · 로딩 상태 실화면 |
| 2026-11-06 | 단계 B done — FR-1(정정: 시장 전체 한 번) · FR-4 · FR-5 부분(프로그램만 — 외국인 · 기관 장중 원천 거부) · FR-12 · VI 보존 정리. 허용 목록 TR 둘 |
| 2026-11-06 | in-progress — 단계 A(FR-2 · FR-3 추정 · FR-6) done. FR-3 추정 근거를 "지수 분 기록 멈춤"으로 정정(진행 표). 허용 목록 TR 하나 더(`FHPST01390000`) |
| 2026-11-09 | 단계 C done — FR-7~10 · 지수 · 업종 일별 이력(새 TR 하나) · 업종 중분류 · 부가 작업 실패 셈 한 곳. FR-8 σ 창 · FR-10 코인 경보 원천 정정 |
| 2026-11-09 | FR-1 읽기 — 오늘 소식 항목에 관련 종목(이름 · 등락률) — 뉴스 모달 칩(`FE-REQ-065`). 하위 쿼리 한 문장 · 새 경로 0 |
| 2026-11-09 | 확인 2회차 — 결함 1: 주말 재기동 때 지수 첫 회차가 장 밖에서도 돌아 지수 시각(토)이 종목(금)보다 늦어 "같은 날만" 판정이 주말 내내 분해를 지웠다 → 지수가 **오래될 때만** 막는다(테스트). FR-4 · FR-8 본문 정정 |
| 2026-11-09 | 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `KrMoveSourceStore.newsTitle` 포트 · `GetKrNewsBody` 테스트(`krMoveSources.test.ts`) |
| 2026-11-09 | 업종 지수 종가 회차 15:40 → **15:55** — 분봉 보정(`kr-minute-bars` 15:40)과 같은 분이라 KIS 한도에 밀려 25회 중 24 초과 · 업종 1개만 저장(실측). 15:52 뒤 KIS 호출 0 · 장후 시간외 종가 창(~16:00) 안 |
| 2026-11-10 | **제목 글자 정리** — 원천 시황 제목에 줄바꿈 · `0x1A`(원천 문자셋이 못 옮긴 글자)가 섞여 와 화면에 깨진 글자(3,059건 중 39). `cleanKrNewsTitle`(0x1A → 가운뎃점 · 나머지 제어 문자 → 띄어쓰기) 를 받을 때 한 번 · 저장 39행 같은 규칙 SQL(`0df7784e`). 검색 모달 실호출에서 발견 |
| 2026-11-10 | `KrMoveSourceStore` 포트에 `sectorBoard` · `searchNewsTitles`(검색 모달 2단계 `SRV-REQ-055`) — 이 REQ 의 수집 · 저장 무변경 `dd0bbdcc` |
- 2026-11-10: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-server/src/market/application/GetKrMarketSummary.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/application/GetWhyMoved.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/application/__tests__/krMoveSources.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
  - `salt-server/src/market/application/__tests__/whyMoved.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
- 2026-11-11(1c): `feat/f017-s1c-collection`: `KisClient` — 한도 초과 쉬기를 페이서로(쉬기 끝에 줄이 몰려 나가던 것) · 동시 대기 상한(`SRV-REQ-057` FR-3). 업종 · 프로그램 회차 변경 0
| 2026-11-12 | F016 단계 D 확인 2회차 — **결함**: FR-9 프로그램 매매 사실 id 에 회차 시각이 들어가 장중 10분마다 바뀌었다(③ 인용이 끊김). id = 종목 · 거래일로(`32441fd2`) · 불변식 테스트 |
| 2026-11-13 | F017 v4 순서 1b 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): `GetWhyMoved` 가 원인 → 근거 → 결과(`cause`)를 같은 응답에 — ①②(분해 · 같은 날 사실) 값 · 규칙 변경 0. 머리 주석 '원인을 고르지 않는다'를 '원인은 근거로만'(`ADR-009` v4)으로 정정. 주인 REQ `SRV-REQ-053` FR-11 · 17 · `BFF-REQ-052` FR-6(앞당김) · `FE-REQ-063` FR-9 |
| 2026-11-14 | `KrMoveSourceStore.newsTitlesForAiBody` 포트 · `MarketApi.krNewsTitlesForAiBody` 더함(`SRV-REQ-058` 2a — 국내 제목을 `news` 가 공개 API 로 읽음) |
| 2026-11-16 | F017 v4 순서 3a 짝(루트 `requirements/specs/in-progress/F017-v4-stage3-intraday-slice.md`) — VI 사건 보관 30일 → 400일(`KR_VI_RETENTION_DAYS` — 장중 기저율 K5 표본, KIS 는 지난 VI 를 주지 않음). 정리 규칙 · 다른 표 무변경 |
| 2026-11-16 | F017 v4 순서 5b-3 짝(루트 `requirements/specs/in-progress/F017-v4-stage5-ontology-slice.md`) — `KisClient.ts`(머리 주인) `dailyCandles` 에 `backfill` 선택(전 종목 백필만 백필 우선순위 — 주인 `SRV-REQ-040` FR-40). VI · 업종 · 프로그램 수집 무변경 |
| 2026-11-18 | `SRV-REQ-057` FR-9 짝(`fix/kis-pacer-aging`) — `KisClient.ts`(머리 주인) `KIS_PRIORITY.bulk` · `dayMinuteCandles` `history` 선택. 이 REQ 기능 변경 없음 |
| 2026-11-20 | 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0 |
| 2026-12-01 | 국내 제목 구멍(`fix/kr-news-title-gap`, `SRV-REQ-064`) — 매분 수집이 못 닿고 멈추면 구간을 적고(`krNewsGapAfterPoll`) `FillKrNewsTitleGaps` 가 메운다. `KR_NEWS_MAX_PAGES` 의 "그 앞은 버린다" 정정(1년 표본 뒤로 버린 구간은 결함) |
| 2026-12-02 | 1년 제목 백필 헛돌기(`fix/kr-news-backfill-floor`, `SRV-REQ-065`) — 원천이 시각 `000000` 을 그날 맨 끝으로 읽어 자정에서 위치가 저녁으로 되돌아갔다. 쪽 입력은 `krNewsPageCursor`(자정 → 전날 235959) 한 곳 · 백필 위치는 뒤로만 |
| 2026-12-02 | 실행 원장 짝(`feat/srv-req-066-collector-run`) — `SyncKrMoveSources.ts` 제목 1년 백필 끝에 `reportRun`(위치 전 · 후 · 새 건수) — 동작 변경 0. 근거 `SRV-REQ-066` |
| 2026-12-02 | KIS 한도 짝(`fix/srv-req-071-kis-rate-limit`) — `KisClient.ts` 가 새 초과 신호일 때만 쉬고 쉬기를 늘림 · 감속 창 스위치(기본 꺼짐). 등락 원천 동작 무변경. 근거 `SRV-REQ-071` |
