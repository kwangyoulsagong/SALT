# SRV-REQ-051 — 체크리스트

루트 슬라이스 `requirements/specs/done/F016-A-market-status-tags-slice.md` · 체크리스트 `requirements/reports/checklists/F016-A-market-status-tags.md`

## 단계 A(2026-11-06) — FR-2 · FR-3(추정) · FR-6

| 요구 | 구현 | 확인 |
|---|---|---|
| FR-2 VI 현황 · 장중 1분 · (종목, 발동 시각) 한 행 | `KisClient.viEventsPage` · `PollKrViEvents` · `PrismaKrMarketStatusStore.upsertViEvents` | 실호출(모의 키) 30행 · 해제 22 · 중복 0(PK) · 해석 테스트(실측 응답 행) · 쪽 넘기기 멈춤 표 테스트 |
| FR-3 서킷브레이커 추정 | `detectKrCircuitBreakers` · `InferKrMarketActions` | 경계 표 9 + 2026-11-06 실제 분 기록 재생(09:04~09:34) · 배포 직후 실서버 같은 행 |
| FR-3 사이드카 · 장운영정보 실시간 | — | **미검증 · 범위 밖**(아래) |
| FR-6 상태 칸 · 마지막 체결 | `KrStockQuoteFact` 칸 다섯 · `krStatusBadges` · `krVisibleLastTrade` · 저장 두 문장 | 칩 표 테스트 · 실서버 56행 중 50행 `last_trade_at` |
| 허용 목록 TR · 주문 · 계좌 0 | `KIS_QUERY_TR.viStatus` | `kisClient.test.ts` 허용 목록 · 레포 grep 테스트 통과 |
| 교차 스키마 조인 0 · 이전 막는 의존 0 | 새 표 market 소유 · 새 컨텍스트 import 0 | `npm run lint` · `test:layer-check` |

- `npm run build` · `lint` · `test` 957/0 · `test:layer-check` 통과 · `prisma migrate deploy`(로컬) · `ops/salt.sh restart server`
- 수용 기준 "KIS 처리량 악화 0": 새 호출은 분당 1건(VI) — 장중 지연 측정은 하지 않았다(아래)

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 장운영정보 실시간 필드 · 사이드카 | 발동일에만 값이 보인다(오늘 발동은 끝났다) — 추정으로 대신 | 다음 서킷브레이커 · 사이드카 발동일 |
| VI 1분 30건 초과 회차 | KIS 가 최근 30건만 준다(실측) — 그 앞쪽 종류 · 시각은 놓친다. 칩은 현재가 칸으로 선다 | ~~단계 B 에서 종목별 조회 필요성 판단(관측 로그로 초과 회차 수를 먼저 센다)~~ 단계 B 에서 셈 — 분당 최대 15 · 초과 0, 종목별 조회 불필요. 장 초반은 2026-11-09 |
| 처리량 악화 측정(장중 10분 창 초과율 전후) | 이번 회차에 재지 않았다 — 추가 호출 분당 1건 | ~~단계 B(수집 셋이 더 붙는 때 한 번에 측정)~~ 단계 B 에서 잼(아래 단계 B 절 · 루트 체크리스트 §4) |
| FR-1 · 4 · 5 · 7~10 · 12 | 단계 B~D | `F016-why-moved-global-plan.md` |

## 단계 B(2026-11-06) — FR-1 · FR-4 · FR-5(프로그램) · FR-12 · 보존

루트 슬라이스 `requirements/specs/done/F016-B-kr-news-flows-slice.md` · 체크리스트 `requirements/reports/checklists/F016-B-kr-news-flows.md`

| 요구 | 구현 | 확인 |
|---|---|---|
| FR-1 시황/공시 제목 · 광고성 · 30일 | `KisClient.newsTitlesPage` · `PollKrNewsTitles` · `PrismaKrMoveSourceStore.saveNewsTitles` | 모의 키 실호출(시장 전체 40건/쪽 · 시각 쪽 넘김) · 재기동 뒤 15분 47건 · 중복 0(PK) · 해석 테스트(실측 행) · 쪽 넘김 멈춤 표 테스트 6 |
| FR-4 업종 지수 | `PollKrSectorIndices`(지수 TR 재사용) | 업종 8개(5분 cron) · 코드 판정 경계 표 9 · 15:40 · 창 밖 테스트 |
| FR-5 장중 프로그램 | `KisClient.programFlow` · `PollKrProgramFlows` | 13:20 회차 49/50(초과 고친 뒤) → 13:30 이후 50/50 · SK하이닉스 13:20 −411,418주 · −4,655억 · 금액 단위(원) 실측 행 테스트 · 어제 행 버림 · 한도 양보 |
| FR-5 외국인 · 기관 장중 | — | **미검증 · 범위 밖**(아래) |
| FR-12 신선도 | `ops/salt.sh status` 세 줄 | 실행 확인 |
| 읽기 둘 · 소유자 전용 | `GetKrStockNews` · `GetKrIntradayFlows` · Swagger | 소유자 토큰 200 · 비소유자 404 테스트 · EXPLAIN 인덱스 |
| 허용 목록 TR | `newsTitle` · `programTrade` | `kisClient.test.ts` · 레포 grep 테스트 |
| 기사 본문 · 링크 0 | 표 · 응답 · 파서 | 스키마 · 해석 테스트 키 목록 |

- `npm run build` · `lint` · `test` 981/0 · `test:layer-check` · `prisma migrate deploy`(로컬) · `ops/salt.sh restart server`
- KIS 처리량: 실시간 종목 무관 · 폴링 9종목이 프로그램 회차 분에 한 번 약 1분 더 묵음(루트 체크리스트 §4)
- **결함 1** — 시세 사슬 끝 "10분 정각" 판정이 늦게 시작한 12:00 회차를 0행으로 버림 → 각자 cron(`158d5940`)
- **결함 2** — 초과 한 건에 회차를 접어 13:10 회차 0/50 → 연속 셋일 때만 양보 · 13:20 회차 49/50(`13b5784e`)

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 외국인 · 기관 장중 추정 | `FHPTJ04160001` 모의 키 거부(`OPSQ2001`) | 실전 키 전환 시 |
| 광고성 패턴 정확도 | 첫날 47건에 걸린 것 0 — 표본이 작다 | 2026-11-13 1주 표본 |
| 배포 당일 오전 소식 | 첫 수집은 한 쪽(그 앞을 거슬러 받지 않는다) — 영향은 배포 첫날뿐 | 닫지 않음(설계) |
| 장운영정보 실시간 · 사이드카 | 단계 A 표 그대로 | 다음 발동일 |
| VI 장 초반 분당 수 | 오늘 장 초반은 수집 전 | 2026-11-09 09:00~09:10 |
| 시간외 단일가 사슬 끝 분 판정 | 결함 1 과 같은 모양 · 기본 꺼짐이라 영향 0 | 켜는 REQ 에서 cron 으로 |
| FR-7~10 | 단계 C | `F016-why-moved-global-plan.md` |

## 단계 C(2026-11-09) — FR-7 · 8 · 9 · 10 · 지수 · 업종 일별

| 항목 | 결과 |
|---|---|
| 분해 합 = 등락 — 경계 표(β 없음 · 업종 없음 · 지수 실패 · 코인 · BTC 자체) | 통과 `whyMoved.test.ts` |
| 카드 조건 경계 표(같으면 선다 · 대칭 · σ 모름 · 사건) | 통과 |
| 원천 하나 실패 → 그 kind 만 `unavailable` | 통과 |
| 비소유자 · 없는 종목 · 형식 틀림 같은 404 · 코인 없는 종목 404 | 통과 |
| 표 행 `moveCard` — 국내 표 · 코인 개요 같은 판정 | 통과 |
| 지수 일별 — 처음 250 거래일 · 그 뒤 한 쪽 · 248행이면 한 쪽 · 199 면 다시 · 오늘 행 16:00 뒤 · 초과 한 건 그 지수만 | 통과 `krMoveSources.test.ts` |
| 업종 중분류 우선 표(서버 · 예측 같은 표) | 통과 |
| KIS 실호출(모의 키) `FHKUP03500100` | 08:40 50행/쪽 · 2025 구간도 · 09:22 19지수 4,712행 실패 0 |
| 실데이터 경로 | 09:14 삼성전자 · SK하이닉스 · 셀트리온 · ETH · BTC(benchmark) · XRP 200, 09:15 뒤 세 단 분해 |
| 카드 문턱 분포(k · 최소 %) | 지난 250 거래일 · 그 전 60일 σ — 국내 k2.5/3% 3.5%(종목당 한 달 0.7) · 코인 3.1%(0.9). k2.0 6% · k3.0 2% |
| 서버 전체 | `npm test` 1005 · lint · build · `test:layer-check` · Swagger `failOnErrors` 두 경로 |

| 미검증 · 범위 밖 | 사유 | 언제 닫히나 |
|---|---|---|
| 큰 하락 날 실데이터 카드(show=true) | 11-09 장중 큰 등락 종목이 카드 조건에 아직 — 화면은 route 강제로 확인 | 다음 큰 등락일(관찰 기록) |
| 16:05 지수 일별 회차 · 15:40 업종 회차(새 실패 셈) | 오늘 장 마감 뒤 | 2026-11-09 16:05 로그 |
| KIS 처리량 악화 0(장중) | 지수 일별은 장 마감 뒤 · 기동 때만 — 기동 회차는 시세 회차와 겹침 | 다음 장중 기동 때 측정 |

## 2026-11-09 — 기사 본문(주인 `SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068`)

- `KrMoveSourceStore.newsTitle` 포트 · `GetKrNewsBody` 테스트(`krMoveSources.test.ts`) — 검증은 주인 체크리스트(서버 1031 · BFF 430 · 실화면 1440 · 훅 사후 실행)

## 2026-11-09 — 업종 지수 종가 회차 시각(확인 3회차)

- 실측: 15:40 회차 `FHPUP02100000` 25회 중 24회 한도 초과(같은 10분 분봉 `FHKST03010230` 475회 · 현재가 235회) — 업종 19개 중 1개만 15:46 에 저장
- 2분 간격 KIS 초과 수: 15:40 139 · 15:44 185 · 15:46 217 · 15:50 48 · 15:52 0 · 15:54~ 0 → 15:55 로(창 `after_hours_close` 15:40~16:00 안)
- **미검증**: 새 시각 실제 회차 — 오늘 15:55 는 재기동이 15:55:06 에 끝나 워커 등록(+15초)이 회차를 놓쳤다. 11-10 15:55 뒤 `ops/salt.sh status` "국내 업종 지수 마지막 갱신" 15:55~15:57 이면 닫힘. 16:05 지수 일별 회차가 업종 일별 종가를 다시 덮으므로 분해(β)는 영향 없음

## 2026-11-10 — 시황 제목 글자 정리(`0df7784e`)

| 항목 | 확인 |
|---|---|
| 규칙 `cleanKrNewsTitle` 허용 · 거절 표(0x1A · 줄바꿈 · 탭 · 보통 제목) | `market/application/__tests__/searchExtras.test.ts` 통과 |
| 받는 자리 `KisClient` 제목 파싱 | 서버 재기동 · 1057 통과 · lint 0 |
| 저장 39행 | 원본 로컬 백업(csv) · `UPDATE 39` · 정리 뒤 제어 문자 0행 |
| 소비처 | 종목 상세 소식 · 뉴스 모달 · 검색 뉴스 묶음 · 기사 본문 검색어(같은 열) |
- 루트 체크리스트 `requirements/reports/checklists/FE-066-067-search-header.md`

## 2026-11-10 — F018 걸침

  - `salt-server/src/market/application/GetKrMarketSummary.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/application/GetWhyMoved.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/market/application/__tests__/krMoveSources.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
  - `salt-server/src/market/application/__tests__/whyMoved.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## F017 단계 1c 수집 따라잡기 (2026-11-11, `feat/f017-s1c-collection`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `KisClient` — 한도 초과 쉬기를 페이서로(쉬기 끝에 줄이 몰려 나가던 것) · 동시 대기 상한(`SRV-REQ-057` FR-3). 업종 · 프로그램 회차 변경 0 · `npm test` 전체 · lint · build · 레이어 훅 사후(음성 대조 exit 2) |

## 2026-11-12 — F017 단계 6 덧붙임

- [x] 왜 움직였나 같은 날 사실(국내 제목 · 코인 기사)에 측정 태그 — 목록 상한으로 남은 행만 · 원천 관련 종목으로 묶음 기사 거름
- [x] 회귀: 영역 테스트 전체 통과(서버 1236 · BFF 453 · FE check-types · lint) — 기존 동작 바뀐 것 없음(태그는 덧붙임)
- 주인 REQ 의 체크리스트 · 미검증 표는 `SRV-REQ-053` · `FE-REQ-064` · `BFF-REQ-052` · `FC-REQ-028` · `DB-REQ-043`

## F016 단계 D 확인 2회차(2026-11-12) — FR-9 사실 id

루트 `requirements/specs/done/F016-D-move-summary-slice.md` · 체크리스트 `requirements/reports/checklists/F016-D-move-summary.md`

| 바뀐 것 | 확인 |
|---|---|
| 프로그램 매매 사실 id `kr-flow:program:<시각>` → `kr-flow:program:<종목>:<거래일>` | 불변식 테스트(회차 · 값이 바뀌어도 id 같음 · 시각 · 값은 최신) · 실경로 3종목 id 고정 · 다른 사실 id(VI = 발동 시각 · 상태 · 조치 · 코인)는 사건마다 고정이라 그대로 |
| main 나란히 | BFF 뷰모델 main vs 브랜치 같은 실응답 4개 — ①② 칸 같음(id 값만 다름) |

### 미검증 · 범위 밖

없음

## F017 v4 순서 1b 짝 (2026-11-13) — 이 REQ 가 머리 주인인 파일

루트 `requirements/specs/in-progress/F017-v4-stage1-panel-slice.md` · 체크리스트 `requirements/reports/checklists/F017-v4-stage1-panel.md`

| 바뀐 것 | 확인 |
|---|---|
| `GetWhyMoved` 가 원인 → 근거 → 결과(`cause`)를 같은 응답에 — ①②(분해 · 같은 날 사실) 값 · 규칙 변경 0. 머리 주석 '원인을 고르지 않는다'를 '원인은 근거로만'(`ADR-009` v4)으로 정정 | 서버 build · lint · test 1379 · layer-check / BFF build · test 486 / FE check-types · lint 13/13 · test 361 / 훅 사후(대조군 둘 exit 2 → 18파일 0) / 변이 28/28 / 전 종목 157 실측(실패 0 · 원인 칸 null 0 · 금지어 0 · 서버 p95 25ms · BFF p95 34ms) / 실화면 국내 둘 · 코인 둘 × 1440 · 390(axe 0 · 넘침 0) · 옛 응답 · 미리보기(`route`) |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 없음 | — | — |

## 2026-11-14 — F017 v4 2a 걸침(`SRV-REQ-058`)

- `KrMoveSourceStore.newsTitlesForAiBody` 포트 · `MarketApi.krNewsTitlesForAiBody` 더함(`SRV-REQ-058` 2a — 국내 제목을 `news` 가 공개 API 로 읽음)
- 검증은 `SRV-REQ-058` 체크리스트 — 이 REQ 의 기존 항목은 다시 열지 않음

## 2026-11-16 — F017 v4 순서 3a 짝

- VI 사건 보관 30일 → 400일(`KR_VI_RETENTION_DAYS` — 장중 기저율 K5 표본, KIS 는 지난 VI 를 주지 않음). 정리 규칙 · 다른 표 무변경
- 검증은 루트 체크리스트 `requirements/reports/checklists/F017-v4-stage3-intraday.md` — 이 REQ 의 기존 항목은 다시 열지 않음

## 2026-11-16 — F017 v4 순서 5b-3 짝

- 공유 파일 한 자리 — 이 REQ 기능 변경 없음. 표는 루트 `requirements/reports/checklists/F017-v4-stage5-ontology.md`

## 2026-11-18 — `SRV-REQ-057` FR-9 짝

- `KisClient` 우선순위 한 칸 · 선택 인자 — 기능 변경 없음. 검증 표는 `SRV-REQ-057` 체크리스트

## 2026-11-20 시세 등락 기준 걸침

- [x] 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0 — 확인은 `salt-server` 짝 REQ 체크리스트(`SRV-REQ-061` · `FE-REQ-075`)
- [x] 2026-12-01 국내 제목 구멍(`SRV-REQ-064`) — 매분 수집이 구멍을 적고 메우기 유스케이스가 메운다. 검증은 `SRV-REQ-064` 체크리스트
- [x] 2026-12-02 1년 제목 백필 자정 입력(`SRV-REQ-065`) — 매분 수집 · 구멍 메우기 · 백필이 같은 쪽 입력 함수. 검증은 `SRV-REQ-065` 체크리스트

## 2026-12-02 실행 원장(`SRV-REQ-066`)

- `SyncKrMoveSources.ts` 제목 1년 백필 끝에 `reportRun`(위치 전 · 후 · 새 건수) — 동작 변경 0. 서버 시험 2046 통과
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: `salt-server/requirements/reports/checklists/SRV-REQ-066.md`

## 2026-12-02 KIS 한도(`SRV-REQ-071`)

- KIS 한도 짝(`fix/srv-req-071-kis-rate-limit`) — `KisClient.ts` 가 새 초과 신호일 때만 쉬고 쉬기를 늘림 · 감속 창 스위치(기본 꺼짐). 등락 원천 동작 무변경. 근거 `SRV-REQ-071`
- 서버 시험 2,061 통과 · 미충족: 없음(이 REQ 몫 변경 0)
- 근거: `salt-server/requirements/reports/checklists/SRV-REQ-071.md`

- 2026-12-29 VI · 서킷브레이커가 `kr-market-status` 작업으로 나옴 — 추정이 방금 쌓은 지수 분 기록을 보는 순서는 시험으로 고정. 개장일 실측 남음. 근거 · 실측 · 변이: `salt-server/requirements/reports/checklists/SRV-REQ-265.md`
