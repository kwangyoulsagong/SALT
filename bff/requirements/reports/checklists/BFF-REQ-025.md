# BFF-REQ-025 (F004 UPSTREAM) — 검증 체크리스트

- REQ: `bff/requirements/specs/in-progress/BFF-REQ-025-stock-judgment-upstream-integration.md`
- 브랜치: `feat/f004-bff-judgment` (base `main` `ebadcf9`) · 검증일: 2026-09-22
- 상태: **부분 완료** — 종목 판단 경로(`/api/app/ai-coach/detail`)만 닫혔다. 코치 리포트 · 성적표 · 재생성 · 해설 인증은 미착수
> **2026-10-29 전수 조사:** 위 상태 줄은 작성 당시 — 이후 닫힌 절(B · C절 10-27 · 10-28, 코치 리포트 · 재생성 · 해설 인증 슬라이스 5 · 14)은 본문 표가 진실
- **전 영역 통합 기록**: 루트 `requirements/reports/checklists/F004-bff-symbol-judgment.md`
- **2026-09-22 슬라이스 5** (`feat/f004-bff-slice4`): 서버 4xx 전달 · `explain` 인증 · GET 재시도 — 루트 `checklists/F004-bff-upstream-errors.md`

## 1. 호출 맵

| BFF 함수 | 타임아웃 | 재시도 | 판정 |
|---|---|---|---|
| `symbolCoach` `GET /api/ai-coach?symbol&mode` | 300ms | 1회 요구 | 타임아웃 pass · 재시도 pass (슬라이스 5) |
| `symbolNews` `GET /api/market-intelligence/:symbol/news` | 300ms | 1회 요구 | 타임아웃 pass · 재시도 pass (슬라이스 5) · 병렬 pass |
| `coachPreview` | 기본 10s | 1회 | 재시도 pass · **타임아웃 400ms 미적용** |
| `explain` | 20s | 0회 | pass (슬라이스 5) |
| `generate` | 1s | 0회 | **pass** (2026-09-23) — 서버가 202 를 바로 준다(서버 슬라이스 13). 실측 8.5ms |
| `coachReport` | 800ms | 1회 | **pass** (2026-09-23) |
| `generationStatus` | 300ms | 1회 | **pass** (2026-09-23) |
| 나머지 7개 | — | — | 미착수 (`scoreboard` · `profile` · `feedback` · `profitPlan` · `signalPerformance` · `preflight` · `behaviorCoach` 는 기본 10s) |

## 2. 종목 판단 경로 (FR-40~46)

| FR | 판정 | 위치 · 근거 |
|---|---|---|
| FR-40 모드 `renderable` 누락 → 그 모드 unavailable | pass | `null` + `degradedFields` |
| FR-41 BFF 가 먼저 `confidence` 미사용 | pass | 서버는 이미 보내지 않는다(`ModeDecision` 에 없음) — 순서 문제 없음 |
| FR-42 병렬 | pass | `Promise.allSettled` |
| FR-43 `mode` 없으면 안 보냄 | pass | |
| FR-44 `explain` `renderable: false` 200 | pass | 슬라이스 5 테스트 |
| FR-45 계약 스냅샷 | pass | `symbol-coach.viewmodel.test.ts` 최상위 키 · `zone.kind` · `confidence` 부재 |
| FR-46 관심 종목 호출에 코치 호출 섞지 않음 | pass | 무변경 |

## 3. 나머지

| FR | 판정 | 비고 |
|---|---|---|
| FR-1 · FR-2 `explain` 20s · 재시도 0 | pass | 슬라이스 5 |
| FR-3 · FR-4 `generate` 1s · 202 계약 테스트 | **pass** (2026-09-23) | 1s 예산 · 202 무가공 · 실측 8.5ms. FR-4 의 계약 테스트는 **실측으로 대신했다** — 1s 를 넘기면 BFF 가 끊어 500 이 나고 그것이 계약 위반 신호다 |
| FR-5 mutation 재시도 0 | pass | 재시도 유틸은 GET 호출부에만 |
| FR-6 `429` + `Retry-After` · `422` · `401` 전달 | pass | 슬라이스 5 — error middleware. 실측 main 500 → 401 · 400. `Retry-After` 는 서버가 아직 안 보낸다 → 2026-09-23 BFF 경유 실측 429 · `Retry-After: 300` · 본문 `retryAfterSeconds` 까지(본문 필드는 이번에 고쳤다) |
| FR-7 동시 `explain` 2 | pass | 실측 3건 동시 → 1건 429 `explain_busy` |
| FR-10~12 `explain` 토큰 전달 | pass | 슬라이스 5. FR-11 BFF 먼저 — 서버는 아직 공개(토큰 무시) |
| FR-20 `renderable` 없으면 unavailable | pass (종목 경로) | |
| FR-21 기본값 만들지 않음 | pass | 성적표가 없으면 `trackSample: null` |
| FR-22 `disclaimer` 없으면 unavailable | pass | 502 `coach_unavailable` |
| FR-23 `scoreNote` 없으면 unavailable | pass (모드 단위) | 없는 모드는 `null` |
| FR-24 게이트 3필드 스냅샷 | 부분 | 종목 경로의 `renderable` 만. `signalTrackRecord` · `failureCases` 는 리포트 경로 |
| FR-30~35 하지 않는 것 | pass | LLM · 점수 · 게이트 판정 · 주문 · 로깅 0건 |

## 2026-09-22 — 서버가 explain 인증을 켰다 (F004 슬라이스 10)

BFF 변경 0. 슬라이스 5 에서 먼저 넣은 토큰 전달 · `AbortSignal` · `renderable:false` 200 통과가 그대로 맞았다 —
실측 BFF 경유 `POST /api/app/ai-coach/explain` 200 `{renderable:false}`, 서버 직접 무토큰 401.
preflight `stopLossRate` · `maxLossOfTotalRate` 도 `calculation` 통째 전달이라 변경 0(실측 BFF 경유 200).

## F009 슬라이스 0 — C01 (FR-34, 2026-09-24)

코드 변경 없음 — 본문을 그대로 넘긴다. `npm run build` · `npm test` **121 / 0**.

## 로그 레벨 정정 (`0d1e670`)

2026-10-28 · 브랜치 `feat/f000-notification-kind-gate`(알림 슬라이스 검증 중 사용자 "잘못된 요청 그건 고쳐야지")

| 항목 | 결과 |
|---|---|
| 단위 | `error.middleware.test.ts` +2 — 서버 400 · 401 · 422 → warn · 스택 없음, AppError 400 → warn, 모르는 예외 → error + 스택. 기존 7(FR-6 보존) 통과 |
| 실로그(BFF 4001) | 잘못된 토큰: `[warn]: Backend API rejected {"status":401,"method":"GET","url":"/investment-notifications?page=1&size=20",…}` · `Request rejected 401 UPSTREAM_4XX` · 접근 로그 `GET /api/app/alerts 401 23ms` · 정상 토큰 200 |
| 게이트 | `tsc` · `test` 284 |

미검증: 없음

## 로거 추가 인자 (`0be9644`)

단위 2(문자열 · 여러 인자 → 본문, 객체 meta 그대로) · `test` 286 · `tsc`. 실경로: 서버 404 `MARKET_SYMBOL_NOT_FOUND` 를 BFF 가 404 로 전달 · `Backend API rejected` warn. 미검증: 없음

## 2026-10-28 — F000 웹 API 에러 정규화 후속 (`f74c34f` · `2ff2ae6` · `3f38160`)

| 항목 | 결과 |
|---|---|
| `error.middleware` | `AppError.code` 가 있으면 `{ success, code, message }`, 없으면 그대로 — 테스트 1건 추가(287 pass) |
| 실측 4001 | `period=week` 422 `MARKET_CHART_PERIOD_UNSUPPORTED` · 서버 404 `MARKET_SYMBOL_NOT_FOUND` 통과 · 로그 `Request rejected 422 MARKET_CHART_PERIOD_UNSUPPORTED` |

미검증: 없음

## 2026-10-29 REQ 전수 조사

- FR-42 현재형 문장

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한 (파일만 걸침)

- error middleware 가 409 `trackedCount` · `trackedLimit` 을 옮긴다 · 로그 주소 `originalUrl` + `q=*`. 4xx 보존 규칙 무변경
- 확인: 단위 · 기존 errorMiddleware 테스트 10건(가짜 요청에 `originalUrl` 없음 → `?? req.url`)

미검증: 없음 — 판단 무변경

## F008 해설 공급자 라우팅 · 스트리밍 (2026-11-02) — 검증

`npm run build` · `npm test` 302/0 · 헤더 테스트(web · mobile)

루트 `requirements/specs/done/F008-explain-llm-routing-slice.md` · 영역 `SRV-REQ-050` · `BFF-REQ-050` · `FE-REQ-059`

- 2026-11-02 MONEY-F1 전수 점검 — `0440a654` — 서버 시간 초과(호출 맵 예산 초과)를 500 → **504 `UPSTREAM_TIMEOUT`**. 종목 코치 상세 300ms 예산을 서버 재기동 직후 첫 계산이 넘을 때 500 이 나가던 기존 결함(F1 전수 점검). 예산은 그대로(서버 측 p95 267 · p99 326ms, 178건). 테스트 +2 · 변이 실패 1 · 전체 326

## 2026-11-03 — S0 서버 스위치(`BFF-REQ-045`)

- 호출 맵 경로 전부 legacy 그대로(`npm test` 347 · 상시 BFF :4001 200) — 인터셉터가 주소 · traceparent 만 바꾼다

## 2026-11-03 — MONEY-S1a 저축 서비스 첫 판 · 저축 zone 첫 화면

- 이 REQ 에 걸린 몫(`3e5e0d42`): `proxy.routes.ts` 의 `/goals*` 프록시 8줄 삭제 — 저축은 `/api/app/savings/*`(`BFF-REQ-047`), 옛 경로는 410
- 확인: Kotlin `./gradlew check` 56(저축 종단 10 · 경계 8 · 플랫폼 14 · 도메인 15 · 커널 9) · bootJar 로컬 운영 DB 기동 · 서버 build · lint · test 936 · test:layer-check · BFF build · test 351 · 모노레포 check-types · lint · test(core 83 · ui 43) · zone 5 운영 빌드 · 훅 사후 실행 · 실스택(BFF 4001 → Kotlin 4010 → 로컬 DB) · 실화면 3화면 × 4폭(1024 · 1280 · 1440 · 1600) 넘침 0 · 콘솔 오류 0 — 루트 `requirements/reports/checklists/MONEY-S1a-savings-calculator.md`

## 2026-11-10 — F018 걸침

  - `bff/src/rest/routes/proxy.routes.ts` — `POST /api/auth/guest` 통과

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)


## F017 v2 단계 1 — 판단 막지 않음 (2026-11-10, `feat/f017-s1a-judgment-caveats`)

| 항목 | 결과 | 근거 |
|---|---|---|
| FR-40 · 44 · 45 — 깨진 모양만 `null` · 3종 결함은 보임 | 충족 | `npm test` 443/443 · `npm run build` |

| 미충족 · 미검증 | 사유 | 언제 닫히나 |
|---|---|---|
| 3종 결함 ~~160~~ → **6**(1b 2026-11-10 — 코인 · 국내 단타 과거 검산 `signal-skill@1` `f38ca6ae` · 국내 단타 원장 `326a0553`, 서버 150요청 · 300모드 실측). 남은 6 = 코인 장기 피하기 — 과거 검산 판단 날 8 < 등록 10(본 기간 뒤 9-29 ~ 만기가 온 판단만) | 규칙을 고른 기간(2018 ~ 2026-09)은 등록상 화면에 못 쓴다 — 날이 쌓이길 기다림(숨기지 않고 결함 꼬리표) | ~~판단 날 ≥ 10 이 차면 `npm run judgments:signal-skill -- --write` 재실행 — 코인 장기 격자상 11월 중~~ **닫힘 2026-11-26** — 재실행(코인 장기 피하기 판단 날 15 · 표본 32 · 빗나감 2), 이후 `backfill.sh` 가 7일마다 자동(`OPS-002`) |

## F017 v2 단계 2 점검 (2026-11-11, `feat/f017-s2-checks-plain-line`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `app-ai-coach.service.ts` 에 `getTradeCheck` — 서버 `GET /api/coach/check` 호출(제한 200ms · 재시도 1회 · 응답 모양이 깨지면 502). 기존 업스트림 호출 무변경 · `npm run build` · `npm test` 450 통과 · 실호출 200 |

## F017 v2 단계 3 해설 늘 (2026-11-11, `feat/f017-s3-explain-always`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 즉석 해설 경로 · 동시 상한 삭제 | 충족 | `app-ai-coach.service.ts` · 테스트 `explanation.test.ts` 8 · `npm test` 448 · build |

## F017 v4 1d 짝 (2026-11-13, `feat/f017-v4-s1d-coach-panel`)

| 항목 | 상태 | 근거 |
|---|---|---|
| `getPanel` — 한 콜 · 400ms · 재시도 1 · 502/401 시험 3 | 충족 | 주인 REQ 체크리스트 |

- 2026-11-26 — 코치 서비스 · 컨트롤러에 지난 날 해설 중계 `GET /api/app/ai-coach/explanation/history` 추가(`BFF-REQ-057`) — 이 REQ 의 업스트림 규칙(재시도 · 취소) 그대로

## 2026-12-03 BFF 린트(BFF-REQ-150)

| 항목 | 결과 | 근거 |
|---|---|---|
| 그대로 넘기는 경로(처리 함수를 컨트롤러로, 서버 호출을 서비스로 옮김) 반환 정리 후 동작 그대로 | 충족 | `npm test` 645 · main BFF 와 나란히 응답 같음(`bff/requirements/reports/checklists/BFF-REQ-150.md`) |
