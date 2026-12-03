# BFF-REQ-040 체크리스트 — 국내 주식 화면 계약 · 실시간 중계 (2026-10-08)

| FR | 위치 | 결과 |
|---|---|---|
| FR-1 | `kr-stock.viewmodel.ts` `toKrMarketStatusVM` | 테스트 2(슬롯 수 안 옮김 · 모르는 장 상태 = 계약 깨짐) · 실서버 소유자 200(`pre_open` · `calendarKnown:false` · provider ok) |
| FR-2 | `toKrOverviewVM` | 테스트 4(필드 골라 옮김 · 모르는 배지 버림 · 가격 null/모르는 feed = 깨짐 · 금액 null 유지) · 실서버 50행 200 |
| FR-3 | `toKrDetailVM` · `toKrChartVM` · `toKrSearchVM` | 테스트 4 · 실서버 상세(`tickSize`) · 5분봉 3개 `tradingDays:1` · 검색 "삼성" 20건(`inUniverse`) |
| FR-4 | `kr-stock.controller.ts` | 실제 Express 앱 테스트 — 400 7경우(`..%2Fadmin` · 4자리 · `period=1h` · `count=501` · `limit=101` · `offset=-1` · `q=a`) 서버 호출 0 · 소문자 코드 대문자 · 기본값 |
| FR-5 | `app-kr-stock.service.ts` | 테스트 7 — ok · 503 꺼짐 → `disabled` 호출 1회 · 404 그대로 · 5xx 2회 뒤 `unavailable` · 계약 깨짐 `unavailable` · 경로/타임아웃 · 취소. 실서버 비소유자 404 `KR_STOCK_NOT_AVAILABLE` · 비회원 401 |
| FR-6 | `kr-stock.handler.ts` · `websocket/server.ts` | 실측: 소유자 `subscribed { assetType: kr_stock }` · 같은 연결의 코인 BTC 구독 그대로 |
| FR-7 | `kr-stream.manager.ts` | 테스트(구독 코드만 · 최신 하나로 묶음 · SSE 조각 끊김) · **실측 정규장 09:00~09:02(4분 30초)**: 국내 433건(005930 217 · 000660 216) · 코인 1,068건 동시 · 체결 시각(초 단위로 잘림) → 수신 p50 694ms · p95 1,178ms · 최대 1,694ms |
| FR-8 | 〃 | 테스트 — 404 · 401 · 503 꺼짐 1회만 열고 `error` code · 401 뒤 새 토큰으로 다시 엶 · 502/끊김 뒤 다시 엶. 실측 비소유자 `error KR_STOCK_NOT_AVAILABLE` 후 해제 |
| FR-9 | 〃 | 테스트 — 해제 · 구독 0 에서 upstream abort · 코드 101개 거부. 실측 로그 "해제 — 남은 중계 1" |
| FR-10 | `upbit-ws.service.ts` | 실측 코인 `price_update.data.assetType = "crypto"` |

## validate

- `npm test` 240 / 0 · `npm run build`(tsc) 통과. lint 스크립트 없음
- 실스택: 서버 4000(`tsx`) + BFF REST 4101 · WS 4102(기존 4001/4002 프로세스와 겹치지 않게 별도 포트)
- 지연: 시세 표 50행 40회 — BFF p50 7.7ms · p95 26.1ms / 서버 직접 p50 4.6ms · p95 22.0ms → BFF 가 얹는 지연 p95 +4ms(예산 20ms)
- 비밀값: 토큰은 로그 · 소켓 객체에 없다(`[kr-stream]` 로그는 연결 id · 코드 수 · status 만)

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 체결 → 화면 반영 < 1s(F011 비기능) | KIS 체결 시각이 초 단위라 p95 1,178ms 에 잘림 오차(최대 1s)가 섞인다. 화면 렌더까지는 못 쟀다 | `FE-REQ-041` 브라우저 실측 |
| 503 `KR_STOCK_DISABLED` 실서버 | 키 없는 서버를 따로 띄우지 않았다(워커가 같이 돈다) — 단위 테스트만 | 화면 슬라이스 "키 없음" 상태 실측 |
| 토큰 만료 중 스트림 | 서버가 열 때만 인증 — 만료 뒤에도 끊길 때까지 흐른다. 다시 열 때 401 로 멈추는 것은 테스트만 | 화면 슬라이스에서 재구독 흐름과 함께 |
| 비소유자에게 `subscribed` 가 먼저 간다 | 판정은 upstream 을 열 때 서버가 한다 — 응답 뒤 `error` 가 온다. 화면은 `error` 로 지운다 | `FE-REQ-041`(화면이 error 를 처리) |
| 업비트에 6자리 코드 → 거부 | 섞지 않는 근거로만 적었다. 실측 안 함 | 필요해지면(섞을 일이 없다) |
| 모바일 집계 1콜 · `@repo/core` 타입 | RN 범위 밖 · 타입은 FE 커밋 관례 | `FE-REQ-041` · F007 |
| 정규장 장시간(1시간+) 중계 안정성 | 실측 4분 30초 | FE 슬라이스 실측 |

## 슬라이스 3 추가(2026-10-08, `36ad645`)

| FR | 결과 |
|---|---|
| FR-11 | 컨트롤러 테스트(필터 통과 · 모르는 값 400 서버 호출 0) · 실서버 `sort=trade_value&order=desc&period=7d` 200 |
| FR-12 | 뷰모델 테스트 · 실서버 005930 `openPrice` 269,500 · `highPrice` 270,000 · `lowPrice` 266,500 |
| FR-13 | 뷰모델 테스트 · 화면 별 추가 → 관심 탭 1행(가격 서버 값) → 제거 |

`npm test` 242/242 · `npm run build` 통과. 앞 표의 "비소유자 `subscribed` 선응답" · "체감 지연"은 `FE-REQ-041` 이 받는다 — 비소유자는 탭이 없어 구독 자체를 하지 않는다(닫힘). 체감 지연 수치는 여전히 미측정(`FE-REQ-041` 체크리스트).


| FR-14 | 뷰모델 테스트(필드 있음 = 옮김 · 없음 = `null`) · 화면 로고 표시(`FE-REQ-041` FR-14) |

`npm test` 243/243 · `npm run build` 통과(`ad5217a`).

## 슬라이스 3b 추가(2026-10-08, `ba2ddc6`)

| FR | 결과 |
|---|---|
| FR-15 | 새 테스트 `trade-risk.controller.test.ts` 3 — 실제 Express 앱: `kr_stock` 통과 · 없으면 crypto · `us_stock` 400(서버 안 부름) · 국내 주식 + 손절가 400(서버 안 부름). 거래 응답 `assetType` 계약 검사 — 기존 고정값 4곳 갱신 |
| FR-16 | 새 테스트 `app-portfolio.test.ts` 3 — 국내 주식 없으면 호출 1 · `codes` 경로 · 이름/로고 · 실패면 코드 + `namesDegraded` · 금액 유지 |
| 게이트 | `npm test` 249/249 · `npm run build` 통과(BFF 에 lint 스크립트 없음) |

### 슬라이스 3b 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실서버 경유 `POST /api/app/coach/trades` kr_stock | 4101 BFF 가 이 세션 전 코드로 떠 있고 재시작이 허용되지 않았다 — 경로는 실제 Express 앱 테스트, 서버 쪽은 유스케이스 통합 확인 | 다음 BFF 재시작 뒤 화면에서 1건 기록 |

## 슬라이스 4 추가(2026-10-08, `c0d9aad`)

| FR | 결과 |
|---|---|
| FR-17 | `symbol-coach.viewmodel.test.ts` +1(국내 주식 자산군 · 이력 통과 · 깨진 이력 null · 모르는 자산군 crypto) · 기존 막힘 기대값에 `assetClass` · `history: null` |
| FR-18 | `judgment-scoreboard.test.ts` +1(접두 그룹 남김 · `us_stock.` 은 버림 · 모드는 접두 뒤) |
| FR-19 | `trade-risk.controller.test.ts` — 국내 주식 + 계획 400 → 201 · 계획 손절가 서비스 전달 |
| 게이트 | `npm test` 251/251 · `tsc` · `build` |

### 슬라이스 4 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실제 BFF 경유(4101) 새 필드 | 4101 BFF 가 이 세션 전 코드로 떠 있고 재시작은 사용자 승인이 필요하다 — 뷰모델 · Express 앱 테스트와 고정 응답 화면으로 확인 | BFF 재시작 뒤 `/api/app/ai-coach/detail?symbol=005930` 1회 |

### 슬라이스 4 재시작 뒤 실측(2026-10-08 16:01 KST — 사용자 승인으로 4100 · 4101/4102 · 3100 재시작)

- 서버 첫 회차 `snapshotSymbolJudgments` "추적 53 · 기록 50" — `kr_stock.long_term.wait` 48 · `avoid` 2 · 판단 원장 국내 주식 발행 0(코인만)
- BFF 경유 `/api/app/ai-coach/detail?symbol=005930` 소유자: 장기 `reasons_missing`(이력 486 / 120 충족) · 단타 `mode_not_open` · 비소유자 404 `COACH_KR_STOCK_NOT_AVAILABLE` · BTC 무변경 · 리포트 `excluded` 진행 0 / 20 · size-check 국내 주식 `feeRatePerSide` 0.00115 · 코인 0.0005
- 3100 실데이터 `/investments/005930` 1440 · 800 — 판단 칸 · 계획 버튼 1 · 가로 넘침 0 · 콘솔 오류 0
- 같은 회차 범위 밖 오류: 옛 모듈 `portfolio-rebalance.service` 의 `investment_insights (user_id, type, dedupe_key)` upsert 유니크 위반 1/5명 — 이번 변경이 건드리지 않은 경로(같은 키 동시 upsert 경합으로 보인다, 원인 미확정). 기동 직후 KIS `EGW00201` 재시도(기존 감속으로 흡수)

## F011 5e (2026-10-23)

- 변경 없음 — 국내 코드 전망은 `BFF-REQ-037` 경로(위 체크리스트)

## 슬라이스 7 — FR-20 size-check 갭 두 줄 (2026-10-26)

- `toSizeCheckViewModel` → `gapScenarios`(`toGapScenarios`): 정상 통과 · 과거 줄 깨짐 → `null` + `insufficient_data` · 하한가 금액이 문자열이면 묶음째 `null` · 없으면 `null`(테스트 1건, 252/252)
- 실경로: BFF 4101 → 브랜치 서버 4100 `POST /api/app/coach/size-check` 005930 응답에 서버와 같은 값(하한가 −371,875 · 하위 1% −147,017)
- `npm run build` 0

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 상시 BFF 경유 | 상시 BFF 프로세스가 없다(브랜치 4101 로 확인 뒤 끔) | 배포 환경 확정 시 |

## 슬라이스 7b — FR-21 성적 출처 (2026-10-26)

- `toModeViewModel` `sampleOrigin`: backtest · live · 없음 → live · 모르는 값 → backtest(테스트 1, 253/253 — 갭 브랜치 위)
- 실경로: BFF 4101 → 상시 서버 4000, 국내 상세 화면이 `sampleOrigin: backtest` 를 받아 라벨을 그림(FE 체크리스트)
- `npm run build` 0

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 상시 BFF 경유 | 상시 BFF 프로세스가 없다(4101 로 확인 뒤 끔) | 배포 환경 확정 시 |

## 슬라이스 7c — FR-23 매도 거래세 (2026-10-26)

- `toSizeCheckViewModel` `assumptions.sellTaxRate` — 국내 0.002 통과 · 코인(없음) `null`(테스트 1, 255/255) · `npm run build` 0
- 실경로: BFF 4101 → 상시 서버 4000, 국내 거래 폼이 비용 줄을 그림(FE 체크리스트)

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 상시 BFF 경유 | 상시 BFF 프로세스가 없다(4101 로 확인 뒤 끔) | 배포 환경 확정 시 |

## 슬라이스 7d — FR-24 국내 미러 (2026-10-26)

- `toKrBehaviorMirrorViewModel` — 지표 · 기준점 · `excluded` 합 · 출처 없는 기준점 `null` · 값 없는 `ok` → `insufficient_data` · 잘린 원장 · 뼈대 깨짐 던짐 / 서비스 — 경로 · 8초 · 1회 호출 · 404 통과 · 503 → `unavailable`(테스트 5, 260/260) · `npm run build` 0
- 실경로: 상시 서버 4000 은 확인(서버 체크리스트), BFF 는 Playwright 고정 응답으로 화면까지(FE 체크리스트)

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| BFF 프로세스 경유 실호출 | 상시 BFF 가 없다 — 서버 직접 · 단위 테스트로 확인 | 배포 환경 확정 시 |

## 슬라이스 7d 후속 · 7e — FR-24 · FR-25 (2026-10-26)

- FR-24 후속: 배치 결과 구역 옮김 · 빈 구역 · `listOutcomes` `assetType` 쿼리(있을 때만) · 컨트롤러 400 / FR-25: 합산 변동성 통과 · 한 끝 없으면 `insufficient_data` · 모르는 축 `null` · 옛 서버(테스트 +3, 263/263) · `npm run build` 0
- `toAdherenceView` 를 빼며 코인 미러 기존 테스트 그대로 통과
- 화면 픽스처: 상시 서버 실제 risk-budget 응답을 `toRiskBudgetViewModel` 에 통과시켜 만듦(합산 변동성만 실측값으로 바꿈)

## 실데이터 확인 (2026-10-26)

- BFF 4101 → 상시 서버 4000, 소유자 시험 거래: `POST /api/app/coach/trades` 6건 201(계획 1 `ok`) · `/mirror/kr-stock` 200 · 1.7초 · `/risk-budget` 200 · `/outcomes?assetType=kr_stock` 이름 · 로고. 테스트 263(이름 통과 단언 추가) · build 0


## 슬라이스 7f — FR-26 월간 복기 국내판 (2026-10-26)

- 테스트 265/265(+2: 국내 경로 · `assetType` · `name` 옮김 · 소유자 404 그대로 / `assetType` 없으면 코인 · 이름 없으면 `null`) · `npm run build` 0
- 실경로: 서버 4000 국내 경로 소유자 200 · 비소유자 404 확인(서버 체크리스트 §7f). 화면 쪽 BFF 4001 은 Playwright 때 띄웠다가 내렸다(`FE-REQ-041` §7f)

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 국내 복기 p95 | 사용자 · 거래가 쌓이기 전 — 실 DB 생성 32ms 한 번 | 소유자 국내 복기가 생긴 뒤 |

- 7f 후속(2026-10-26): IPS `scope` 통과 — 테스트 265/265(합산 · 없음 단언 추가) · build 0

## 슬라이스 6 — FR-27 지수 · FR-28 투자자 순매수 (2026-10-26)

| 항목 | 결과 |
|---|---|
| 경로 순서 | `/indices` 가 `/:code` 앞 — 컨트롤러 테스트(실제 Express)로 확인 |
| 입력 검증 | `days` 1~30(기본 20) · 코드 형식 — 범위 밖 · 틀린 코드는 서버를 부르지 않고 400 |
| 뷰모델 | 필드 골라 옮김(서버가 늘려도 안 늘어남) · 지수 값 null 이면 `unavailable` · 투자자 `totals: null` 그대로 |
| 실패 규칙 | 404 그대로(비소유자 실경로 404 두 경로) |
| 실경로 | 서버 4100 → BFF 4101 소유자 200 |
| 게이트 | `npm run build` · `npm test` 270/270(265 → 270) |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 없음 | — | — |

## 슬라이스 6b — FR-29 호가 · FR-30 시세 `afterHours` (2026-10-27)

| 항목 | 위치 | 결과 |
|---|---|---|
| 호가 경로 · 형식 검증 | `kr-stock.controller` `orderbook` · 라우트 `/:code/orderbook` | 테스트: 코드 형식 틀리면 400 · 서비스 안 부름 |
| 호가 뷰모델 | `toKrOrderbookVM` | 테스트: 1단계부터 그대로 · 잔량 문자열 · 못 받았으면 `available false` · 합계 `null` 그대로 · 잔량이 숫자면 계약 깨짐 |
| 호가 타임아웃 | `KR_ORDERBOOK_TIMEOUT_MS` 5초 | 서버 장중 실측 0.4~3.5초(4000 직접) — 800ms 면 거의 늘 `unavailable` |
| 시세 `afterHours` | `toKrQuoteVM` | 테스트: 정규장 값과 따로 · 옛 서버(필드 없음) `null` · 칸 깨지면 계약 깨짐 |
| 실경로 | BFF 4001(watch) → 서버 4000 | 소유자 200(호가 10단계 · `available true`) · 상세 200 |
| 게이트 | `npm test` 276/276(270 → 276) · build | 통과 |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 호가 응답 p95 | 장중 4회 실측만(0.4~3.5초) — 분포를 낼 만큼 부르지 않았다 | 호가 화면을 하루 쓴 뒤 BFF 요청 로그 `duration` 으로 |
| 시간외 실값 통과 | 장중이라 서버가 `null` — 화면 확인은 상세 응답에 값을 끼워(route) 했다 | 2026-10-27 16:11 뒤 실제 응답 |

## 2026-10-28 — F000 웹 API 에러 정규화 (짝 영역 변경 없음)

웹이 이 경로의 실패를 `ApiError { status, code, retriable }` 로 받게 바뀌었다(`FE-REQ-012`). 이 영역 코드 · 계약 **변경 없음** — 파일 머리 주석 참조뿐.

## F009 FR-26 이 FR-25 에 얹힘 (2026-10-29)

- FR-25 기존 테스트(범위 두 끝 · 축 · 옛 서버) 그대로 통과 — 기대값에 새 두 칸만 더함

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한 (파일만 걸침)

- 파일만 걸침 — 웹 `endpoints.ts` 에 검색 경로 추가(국내 경로 옆). 국내 계약 무변경
- 확인: web build

미검증: 없음 — 판단 무변경

## 2026-10-30 — F004 슬라이스 18 설정 화면

- 파일만 걸침 — 같은 `@repo/core` 파일(`tradeRisk.ts`)에 설정 타입이 늘었다. 이 REQ 계약 무변경
- 미검증 · 범위 밖: 없음

## 2026-10-30 — F011 FR-14 미래 휴장일(KRX 공시 표)

- ~~변경 없음(짝 영역)~~ **정정 2026-10-30 같은 날 후속** FR-1 `holidayName` 추가(아래). `calendarKnown` 은 그대로 옮긴다 — 서버가 참을 내는 때가 늘어날 뿐
- 미검증 · 범위 밖: 없음. 루트 `requirements/reports/checklists/F011-fr14-future-holidays.md`

## 2026-10-30 — 후속: 휴장 사유 이름(F011 FR-41)

- FR-1 `holidayName` — 옛 서버 응답(필드 없음) `null` · 문자열 아니면 `KrContractError`. 테스트 +1 · `build` · `test` 298 pass
- 실서버 → BFF HTTP 응답에 실림(소유자 이메일 토큰). 미검증 · 범위 밖: 없음

## 2026-11-02 — F011 5분봉 보정 창(서버)

- 변경 없음 · 서버 쪽만(`SRV-REQ-040` FR-21). Action: 없음

## F008 슬라이스 24 국내 증시 일정 (2026-11-02)

- 변경: 국내 라우터에 `/schedule`(`/:code` 앞) · `getSchedule` · `toKrScheduleVM` — 공개 일정이라 서버가 소유자 · 키를 안 본다(`BFF-REQ-043` FR-3)
- 검증: 라우터 순서 테스트 · 503 unavailable 테스트 통과(309/0)
- 미검증 · 범위 밖: 없음(슬라이스 2단계는 `FC-REQ-021` · `FE-REQ-046` 표)

## 국내 탭 요약 띠 (F011, 2026-11-02)

- 변경: 국내 라우터 · 컨트롤러 · 서비스 · 뷰모델에 요약 경로
- 검증: `build` · `test` 315 / 0 · 실 BFF 4001 소유자 200 · 비로그인 401
- 미검증 · 범위 밖: 없음

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`). 파일 1개(경로 이동 내용 무변경 1 · 수정 0 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2


## 2026-11-05 — FE-REQ-013 FR-80 2단계 쿠키 세션

- 국내 중계 서버 401 → `KR_STOCK_AUTH_REQUIRED` 한 코드(웹이 세션 갱신 뒤 다시 연결) · 구독 메시지 토큰 없이 연결 쿠키로(`fb9c85b3` · `721063fc`)
- 확인: check-types · lint · test · zone 4 빌드 · 훅 사후 실행 · 실스택 — `salt-microFe/requirements/reports/checklists/FE-REQ-013.md` 2026-11-05

## 2026-11-06 — F016 단계 A(파일 걸침)

- 변경 · 검증: 시세 · 상세 뷰모델 칸(`vi` · `lastTradeAt` · `marketActions`). `npm test` 417/0
- 미검증 · 범위 밖: 없음
- 루트 슬라이스 `requirements/specs/done/F016-A-market-status-tags-slice.md` · 체크리스트 `requirements/reports/checklists/F016-A-market-status-tags.md`

## 2026-11-06 — F016 단계 B(파일 걸침)

- `kr-stock` 경로 · 서비스 · 컨트롤러 테스트(머리에 이 REQ)에 F016 경로 둘(`/:code/news` · `/:code/flows/intraday`, `BFF-REQ-051`). 기존 국내 경로 · 응답 무변경
- 검증: 영역 전체(서버 build · lint · test 981 · BFF test 421 · FE check-types · lint · test) 통과 — 체크리스트 `requirements/reports/checklists/F016-B-kr-news-flows.md`
- 미검증 · 범위 밖: 없음(이 REQ 몫 무변경)

## 2026-11-09 — F016 단계 C

| 항목 | 결과 |
|---|---|
| 국내 표 뷰모델 `moveCard` 칸(서버 판정 · 옛 서버 false) · why-moved 경로를 국내 서비스 `read` 규칙 그대로(F016 단계 C) | 반영 · 영역 검증 전체 통과 |

루트 체크리스트 `requirements/reports/checklists/F016-C-move-split-facts.md`

## 2026-11-09 — 기사 본문(주인 `SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068`)

- `kr-stock.controller` · `kr-stock.routes` 에 국내 시황 본문 `/:code/news/:serial/body`(형식 400 · 소유자 판정은 서버) · `respond` 가 `KrResult` 아닌 뷰모델도 받게 — 검증은 주인 체크리스트(서버 1031 · BFF 430 · 실화면 1440 · 훅 사후 실행)

## 2026-11-10 — F018 걸침

  - `bff/src/rest/routes/coach.routes.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/rest/routes/kr-stock.routes.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/services/app-behavior-mirror.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/websocket/handlers/kr-stock.handler.ts` — 국내 실시간 — 게스트 쿠키로도 열기 · 중계 상한 사람/게스트 따로 · 주석 정정
  - `bff/src/websocket/managers/__tests__/kr-stream.manager.test.ts` — 국내 실시간 — 게스트 쿠키로도 열기 · 중계 상한 사람/게스트 따로 · 주석 정정
  - `bff/src/websocket/managers/kr-stream.manager.ts` — 국내 실시간 — 게스트 쿠키로도 열기 · 중계 상한 사람/게스트 따로 · 주석 정정
  - `salt-microFe/packages/domain-invest/src/entities/coach/api/endpoints.ts` — "국내 소유자 전용" 주석 정정(`ADR-011`)

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## 2026-11-12 — F017 단계 6 덧붙임

- [x] 국내 소식 뷰모델 항목에 `tag`(측정 태그) — 키 목록 테스트 갱신
- [x] 회귀: 영역 테스트 전체 통과(서버 1236 · BFF 453 · FE check-types · lint) — 기존 동작 바뀐 것 없음(태그는 덧붙임)
- 주인 REQ 의 체크리스트 · 미검증 표는 `SRV-REQ-053` · `FE-REQ-064` · `BFF-REQ-052` · `FC-REQ-028` · `DB-REQ-043`

## 2026-11-20 시세 등락 기준 걸침

- [x] 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0 — 확인은 `salt-microFe` 짝 REQ 체크리스트(`SRV-REQ-061` · `FE-REQ-075`)

## 2026-12-03 BFF 린트(BFF-REQ-150)

| 항목 | 결과 | 근거 |
|---|---|---|
| 국내 주식 반환 정리 후 동작 그대로 | 충족 | `npm test` 645 · main BFF 와 나란히 응답 같음(`bff/requirements/reports/checklists/BFF-REQ-150.md`) |
