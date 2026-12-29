# SRV-REQ-057 체크리스트

## 단계 1c 수집 따라잡기 (2026-11-11, `feat/f017-s1c-collection`)

| 항목 | 상태 | 근거 |
|---|---|---|
| FR-1 지표별 최소 봉 | 충족 | 경계 표 테스트 · 실 DB Q1 d1 RSI 없음(일봉 ≥ 15) **0** · 실화면 RSR 장기 이력 꼬리표 |
| FR-2 코인 5분봉 따라잡기 | 충족 | 테스트(20시간 수면 구멍 0 · 2쪽/종목 · 회차 상한 · 재쓰기 0) · 첫 30일 채움 288종목 23회차 실패 0 · Q2 상위 50 빈칸 317 전부 거래소 쪽(우리 빠짐 0) |
| FR-3 KIS 한도 | 일부 | 기동 일봉 실패 8/50 → 0 · 초과 31% → 6.5%(측정 표 spec FR-3 줄). ≤ 1% 미충족 — 받는 양 우선(결정 4). 2026-12-02 `SRV-REQ-071` 로 넘김(결정 표) |
| FR-4 · 5 국내 분봉 | 충족 | 지금 유니버스 × 5개장일 70봉 미만 0(상태 점검 · 0봉 날까지 세는 셈) · 슬롯 밖 49종목 10분마다 실패 0 · 합류 테스트 |
| FR-6 잠 감지 | 충족 | 테스트 · SIGSTOP 100초 · **실 수면 10:19~10:23** 깸 → 구독 끝 |
| FR-7 스냅샷 | 충족 | 코인 301 · 국내 50(그날 합집합 51) · 재실행 새로 0 |
| 행 쓰기 한 문장 · 같은 봉 재쓰기 0 | 충족 | `noParallelRowWrites` · `noBlindCandleRewrite` · `npm test` 1180 |
| 장중 API p95 | 충족 | 판단 상세 90요청 — 따라잡기 중 p95 160ms / 없을 때 115ms · 504 0 |
| 영역 검증 | 충족 | build · lint · test · layer-check · 레이어 훅 사후(음성 대조 exit 2) |
| 뉴스 워커 깸 | 충족 | 별도 프로세스도 같은 감지 — 깨면 바로 수집 |

## F017 v4 1f 짝 (2026-11-13, `feat/f017-v4-s1d-coach-panel`)

| 항목 | 상태 | 근거 |
|---|---|---|
| `judgeSymbols.ts`(머리 주인) — 시세 이름을 판단 머리말로 넘김(`displayName`). 재료 · 판정 변경 0 | 충족 | 주인 REQ 체크리스트(`SRV-REQ-053`) |

## 2026-11-16 — F017 v4 순서 3a 짝

- `SyncKrStock.ts`(분봉 백필 창 1년 · 밤 회차) 문서 줄이 이 REQ 를 가리켜 걸림 — 유니버스 즉시 백필(`only`) 동작 무변경
- 검증은 루트 체크리스트 `requirements/reports/checklists/F017-v4-stage3-intraday.md` — 이 REQ 의 기존 항목은 다시 열지 않음

## 2026-11-16 — FR-8 뉴스 잠든 날 메우기(`fix/news-crawler-sleep-gap`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 불변식 한 줄 + 경계 표(첫 수집 · 70분 · 1시간 59분 · 2시간 · 15시간 · 주말 · 40일) | 충족 | `news/domain/NewsGap.ts` · `refillNewsGap.test.ts` — 예측 `gap_days` 표와 같은 경계 |
| 같은 저장 경로 · 같은 `source` · 받은 시각 = 지금 | 충족 | `saveAll` → `saveIfNew`(주소로 한 번 · `created_at` 기본값) · `GoogleNews(키워드)` 시험 |
| 날짜 주소 · 차례로 1초 · (검색어, 하루) 100건 · 실패 세고 건너뜀 | 충족 | `koreanNewsFeed.test.ts`(동시 요청 0 단언) |
| 마지막 성공 — 실패면 안 옮김 · 메우는 중 겹침 0 · 정기 회차가 덮지 않음 · 원장 1회 | 충족 | `refillNewsGap.test.ts` 4건 |
| 변이로 시험 확인 | 충족 | scratchpad 사본으로 되돌림 — 겹침 하루 빼기 5 실패 · 실패에도 옮기기 2 실패 |
| 깸 구독 다음(AI 본문)을 막지 않음 | 충족(코드) | 워커가 `fill` 을 기다리지 않음(`void`) — 실 깸 로그는 아래 미확인 |
| 실측 | 충족(읽기만) | 11-15 하루 10요청 10~13초 · 465건 · 실패 0 · DB 에 없는 기사 266 · 게시 경계 08:00 UTC |
| `npm test` 1620 · `lint` · `build` · `test:layer-check` | 충족 | 이 브랜치 |
| 실 수면 깸 → 메우기 로그 · 저장 수 | **미확인** | 운영 뉴스 워커 재시작 안 함 — 머지 · `ops/salt.sh restart news` 뒤 다음 수면 |
| 메우기 도중 재시작 시 남은 날 | **한계** | 기동 신호가 `max(created_at)` — 생기면 상태 표 마이그레이션 |
| 영어 매체 RSS 3개 | **한계** | 날짜 검색 없음 |

## 2026-11-17 — FR-6 catchUp 첫 회차

- 재현(빌드본 · node 22): 분 단위 회차를 이벤트 루프 75~100초 막기로 지나침 — 고치기 전 ran 0 · 경고 0 / 고친 뒤 깸 감지 → '놓친 회차를 지금 돈다 (깸 — 잠든 사이 회차)' ran 1
- 시험 `scheduler.test.ts` 깸 길 4(첫 회차 · 회차 없음 · 둘이 같이 와도 한 번 · 제때 돈 회차는 다시 안 돎) · 서버 1,669 · lint · 레이어


## 2026-11-17 — F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`)

이 REQ 몫: 짝 — 뉴스 워커 5분 회차에 실적 공시 · 깨진 본문 다시 받기(실패해도 기사 회차는 간다)

| 항목 | 상태 | 근거 |
|---|---|---|
| 빌드 · 린트 · 레이어 | 충족 | `npm run build` 0 · `npm run lint` 0 · `npm run test:layer-check` 차단 10 · 통과 6 |
| 단위 시험 | 충족 | `npm test` 1730/1730 — 새 시험 `dartEarnings`(실제 원문 픽스처 9건 · 분류 경계 표 19 · 결산 이름 8) · `collectDartEarnings` 6 · `refetchDartBodies` 2 · `dartDecode` 2 · `earningsOutlook` 11 · `macroEvents` 경계 |
| 마이그레이션 | 충족 | `20261117120000` · `120100` · `120200` 로컬 적용 — 추가만(표 · 뷰 · CHECK 넓히기 · 열 하나) |
| 실데이터 수집 | 충족 | DART 실호출: 유니버스 51종목 2016~ 실적 공시 5,245 · IR 4,006 · 예고 586 · 최근 1년 IR · 예고 본문 561건 전부 읽음(실패 0) — 실적 IR 174 · 결산 기간 158 |
| 분류 표본 눈 확인 | 충족 | IR 12건 무작위 — 첫 판 거짓 양성 2(기아 CLSA · 신한 MS: 내용 칸만 실적) → '개최목적' 칸만 · 결산 기간으로 고침 |
| EXPLAIN | 충족 | 새 쿼리 다섯 0.4~4.9ms — 대기 본문 부분 인덱스 · 종목 날짜 인덱스 · `event_reaction_stats_latest` |
| 응답(실DB · 프로세스 안) | 충족 | `GetSymbolEvents` 실DB 005930 · 000660 · 000270 · 035420 · BTC — 창 · 적중 · 빗나간 결산 · 반응 게이트, 코인 `null`, 1~24ms |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| HTTP 실토큰 응답(서버 · BFF 경로) | 로컬 옛 HS 창이 닫혀(11-16) 소유자 토큰을 만들 수 없다 — 서명 키 읽기는 권한 거부. 같은 유스케이스 · 리더 · 정책을 실DB 로 프로세스 안에서 돌렸다 | 사용자 로그인 화면 QA(`QA-001`) |
| DART 본문 다시 받기 실회차 | 서버 · 뉴스 워커가 새 코드로 같이 재기동해야 한다(옛 서버 추출은 옛 사실을 안 지운다) | 머지 · `ops/salt.sh restart server news` 뒤 첫 회차 — 634건 · 하루 안 |


## 2026-11-17 — F008 슬라이스 24 2단계 확인 3회차 — 기존 현상 둘 고침(장중 · 재기동 뒤 504, DART 014 재시도)(`feat/f008-slice24-s2-earnings-window`)

이 REQ 몫: 짝 — 깸 따라잡기 · 수집 회차도 배치 풀로(`DB-REQ-017` 같은 날)

| 항목 | 상태 | 근거 |
|---|---|---|
| 원인 좁히기 | 충족 | 운영 BFF 탐침(0.5초) × 재기동 6회 · 장중 회차 6분 · 워커 없는 새 서버 첫 요청 · 서버 CPU 프로파일 · `pg_stat_activity` 장기 쿼리 표본 · 쿼리 버퍼(`EXPLAIN ANALYZE BUFFERS`) |
| 예측 검증 | 충족 | `ruff` · `format` · `pyright` 0 · `lint-imports` 3 · `pytest` 전체 · 누수 · `tests/store` 실DB(새 가드 2) · 결과 같음 6조합 · 변이(옛 GROUP BY) 가드 깨짐 |
| 서버 검증 | 충족 | `build` 0 · `lint` 0 · `test` 1739/1739(새: 부팅 순서 · 락 2 · 풀 라우팅 5(진짜 node-cron) · 보관 지우기 · DART 영구 실패 경계) · `test:layer-check` · 변이 둘(락 · 라우팅) 깨짐 확인 |
| 실DB · 실회차 | 충족 | `markDisclosureMissing` 두 번 = 1행 · 뉴스 워커 실회차 014 두 건 `empty` · 다음 회차 다시 부름 0 |
| 정리 | 충족 | 확인용 임시 계정 앱 삭제 경로로(계정 1) · 초대 코드 0 · 프로파일 서버 끔 · 운영 서버 launchd 다시 등록(실험 중 약 2분 꺼짐) |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 예측 수정의 운영 효과 실측(504 0) | 예측 배치는 머지된 main 실행 트리에서 돈다(`OPS-005`) — 지금 매시 · 장중 회차는 옛 쿼리. 효과는 쿼리 단위로 실측(읽기 4.5GB → 22MB) | 머지 · 매시 동기화 뒤 장중 패널 탐침(결함 줄 `패널 느림` · BFF 504 0) |
| 서버 쪽 수정 운영 실측 | 서버 · 뉴스 워커는 브랜치 코드로 재기동해 둠. 지우기 매시 :37 첫 회차 · 풀 나눔 효과는 예측 수정과 같이 봐야 갈린다 | 위와 같이 |

## 2026-11-18 — FR-9 KIS 굶는 요청 0(`fix/kis-pacer-aging`)

| 확인 | 결과 |
|---|---|
| 원인 실측 | 11-17 18:40~18:50 `FHKST03010100`(일봉) 3 · `FHKST03010230`(분봉) 1,003 · 시황 제목 `kr-news-titles` 15~18시 169번 건너뜀 · 11-18 아침 깸 회차에도 같음(status 시황 제목 ✗ 14시간) |
| 페이서 경계 표 | 3 포화에서 4 · 5 · 6 → 1 · 2 · 3초(단계 1초) 안팎 — 상한 · 하한 둘 다 · `agingMs` 0 · 음수 · 무한 · NaN 거절 |
| 변이 2(scratchpad 사본) | 옛 페이서 → 실패 4(20,200ms 굶음) · 우선순위 무시 → 실패 6(700ms 너무 일찍) |
| 분류 | 오늘 = 분봉 줄 · 지난 날 유니버스 = `bulk` · 새 종목 지난 날 = `backfill` · 전 종목 일봉 = `backfill` |
| 재현 | 진짜 `KisClient` + 가짜 지연 · 20배 압축 20분: 옛 일봉 0 · 제목 0/건너뜀 8 → 새 일봉 964 · 5분봉 188 · 제목 9/9 · 최대 3초 |
| 소비처 | `createRatePacer` = `KisClient` · `UpbitClient`(우선순위 전부 0 → 마감 = 선 시각, FIFO 그대로 — 기존 순서 시험 통과) |
| 검증 | `npm run build` · `lint` · `test:layer-check` · `npm test` 1,745/1,745 |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실 KIS 회차 | 시세 창(08:30~16:00)엔 큰 백필이 돌지 않고, 같은 앱 키로 포화 시험을 하면 서버 장중 폴링이 초과를 맞는다 | 11-18 16:15 · 16:20 회차 — 10분 지표에 `FHKST03010100` 몫 · 시황 제목 건너뜀 0 |
| 국내 장기 3종 결함 50 → 0 | 전 종목 일봉이 다 차야 백테스트(`judgments:kr-backtest`)가 돈다 — 약 190종목/시간 · 장 마감 뒤만 | 3~5평일 뒤 `status` 성적(장기) 국내 결함 0 |

## 2026-11-18 F006 포지션 1단계(`feat/f006-position-overview`)

- `salt-server/src/news/infrastructure/PrismaArticleRepository.ts` — `sentimentCounts` 쿼리를 더했다(7일 창 · 1.5ms). 기존 시험 전부 통과(서버 1895 · BFF 533 · FE check-types · lint)
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 체크리스트 `requirements/reports/checklists/F006-position-overview.md`

## 2026-12-02 실행 원장(`SRV-REQ-066`)

- `SyncMarketData.ts` 코인 5분봉 따라잡기 끝에 `reportRun`(남음 · 봉) — 동작 변경 0. 서버 시험 2046 통과
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: `salt-server/requirements/reports/checklists/SRV-REQ-066.md`

## 2026-12-02 코인 기사 종목 태그 · 매체 RSS 제목(SRV-REQ-072)

| 항목 | 결과 | 근거 |
|---|---|---|
| 걸친 변경 | 충족 | 빈 날 메우기 저장도 정기 수집과 같은 태그(`RefillNewsGap` 넷째 인자) — 시험은 태그를 그대로 넘기는 가짜로 · `npm test` 2,087 통과 · 판단과 검증은 `salt-server/requirements/reports/checklists/SRV-REQ-072.md` |
## 2026-12-02 KIS 한도(`SRV-REQ-071`)

- FR-3 ≤ 1% 를 `SRV-REQ-071` 이 이어받았다 — 원인 증거 · 재생 결과 · 결정 표는 그 스펙. 이 REQ 의 기본 동작(1건/s · 동시 무제한) 무변경
- `pacer.test.ts` 기존 쉬기 · 동시 상한 · 굶는 요청 0 묶음 그대로 통과 · 서버 시험 2,061
- 근거: `salt-server/requirements/reports/checklists/SRV-REQ-071.md`

- 2026-12-29 장중 5분봉 순서를 지수 · VI 뒤로 — 재현에서 묶음 끝 평소 40 → 46초 · 느린 날 약 100초, 10분 주기 안. 개장일 실측 남음. 근거 · 실측 · 변이: `salt-server/requirements/reports/checklists/SRV-REQ-265.md`
