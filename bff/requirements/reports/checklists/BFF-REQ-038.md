# BFF-REQ-038 거래 기록 · 계획 · 사이즈 · 리스크 예산 — 체크리스트 (2026-09-24)

| FR | 구현 | 확인 |
|---|---|---|
| FR-1 사이즈 계산 | `trade-risk.controller.ts` `sizeCheck` · `app-trade-risk.service.ts` · `trade-risk.viewmodel.ts` `toSizeCheckViewModel` | 테스트 5 — 숫자 그대로 · 깨진 숫자 `null` · 모르는 사유 버림 · `orderExecution !== false` 거부 · 켈리 부분 값 `null`. 5xx → `unavailable` · 4xx 그대로 · 재시도 0회 |
| FR-2 리스크 예산 | `riskBudget` · `updateRiskBudget` · `toRiskBudgetViewModel` | 테스트 2 — 게이지 3 · 모르는 상태 → `insufficient_data` |
| FR-3 계획 | `listPlans` · `createPlan` · `updatePlan` · `toTradePlanList` | 테스트 2 — 깨진 행만 빠짐 · 서버 `{ plans }` 풀기 |
| FR-4 거래 + 계획 | `recordTrade` | 테스트 4 — 거래 → 계획(거래 id) 순서 · 계획 없으면 1회 · 계획 실패는 거래 유지 + `unavailable` · 거래 실패 400 은 그대로 · 계획 안 만듦 |
| FR-5 Decimal 문자열 | `toRecordedTransaction` | 테스트 1 |
| FR-6 매입가 숨김 | `app-ai-coach.service.ts` 프로필 GET · PATCH | 코드 확인(테스트 없음 — 기존 프로필 매핑과 같은 한 줄) |

| 확인 | 결과 |
|---|---|
| 테스트 | `npm test` **137 pass / 0 fail**(+14) |
| 빌드 | `npm run build`(tsc) exit 0 |
| HTTP | 실행 중 BFF(watch)에서 새 경로 7개 — 토큰 없음 400 "No token provided" · 가짜 토큰 "Invalid token"(서버 인증까지 도달) · 없는 경로 "Route not found" |
| 화면 연동 | Playwright 로 BFF 응답을 고정해 웹이 이 뷰모델을 그대로 그리는 것 확인(`FE-REQ-039` 체크리스트) |

| 미검증 · 범위 밖 | 사유 | 언제 닫히나 |
|---|---|---|
| 실 토큰으로 서버까지 200 본문(사이즈 · 게이지 · 거래 + 계획) | 로컬 토큰 발급 불가(자동 모드) — 슬라이스 1 · 2 와 같은 사유 | `QA-001` 로그인 QA(사용자) · **2026-11-17 `QA-001` →** Q-2 닫힘 — 화면 폼 거래 + 계획 4건 201 · 새로고침 뒤 계획 남음 · 태그 확정 PUT 200 → 목록 · 미러 태그 비용 반영 · 투자금 저장 → 목표 비중 `investable_capital`(BTC · ETH `under`, 알트 · 국내는 `no_record` 제외) |
| p95(사이즈 계산 < 200ms 서버 + BFF 20ms) | 실 토큰 없음 | `QA-001` 로그인 QA · **2026-11-17 `QA-001` →** Q-3 닫힘 — size-check 20회 p95 서버 2.8ms · BFF 3.1ms · 월간 복기 조회 13ms(실토큰) |
| 미러 · 월간 복기 경로 | 슬라이스 4 · 6 | 미러는 슬라이스 5 에서 닫힘(아래) · 복기는 슬라이스 6 |
| ESLint | BFF 에 설정이 없다(기존) | 범위 밖 |

---

# 슬라이스 5 — 미러 · 결과 · 태그 확정 · 입력 중 미리보기 (2026-09-27)

| FR | 구현 | 확인 |
|---|---|---|
| FR-7 미러 | `behavior-mirror.controller.ts` `mirror` · `app-behavior-mirror.service.ts` `getMirror` · `behavior-mirror.viewmodel.ts` `toBehaviorMirrorViewModel` | 테스트 — 숫자 그대로 · `truncated` → `historyStatus` · 값 `null` + `ok` → `insufficient_data` · 모르는 상태 → `insufficient_data` · 모르는 준수 라벨 0 · 기준선 필드 하나라도 빠지면 기준선 `null` · 5xx/계약 깨짐 → `unavailable` · 4xx 그대로 |
| FR-8 결과 · 태그 확정 | `listOutcomes` · `confirmOutcomeTags` · `toDecisionOutcomeList` | 테스트 — 깨진 행만 빠짐 · 계약에 없는 필드(`quantity` · `feesKrw` · `planId`) 안 옮김 · limit 400 · uuid 400 · 태그 모양 400 · 확정 실패 그대로 |
| FR-9 size-check `behavior` | `trade-risk.viewmodel.ts` `toSizeCheckViewModel` · `SIZE_CHECK_KEYS` 에 `hasPlan` | 테스트 — `edgeWarnings` 는 `noEdge` 만 · `sellFraming` 에서 `planId` 버림 · `null` · `truncated` · 깨진 모양 → `behavior: null` 이고 사이즈 결과 그대로 |

| 확인 | 결과 |
|---|---|
| 테스트 | `npm test` **152 pass / 0 fail**(슬라이스 3 기록 137 → +15, 새 파일 `app-behavior-mirror.test.ts`) |
| 빌드 | `npm run build`(tsc) exit 0 |
| 화면 연동 | Playwright 로 이 뷰모델 모양을 고정해 웹이 그대로 그리는 것 확인(`FE-REQ-039` 체크리스트 §슬라이스 5) |

| 미검증 · 범위 밖 | 사유 | 언제 닫히나 |
|---|---|---|
| 실 토큰으로 서버까지 200 본문(미러 · 결과 · 태그 확정 · size-check `behavior`) | 로컬 토큰 발급 불가 — 슬라이스 1~4 와 같은 사유. 서버 쪽은 유스케이스 · 응답 변환 함수로 확인 | `QA-001` 로그인 QA(사용자) · **2026-11-17 `QA-001` →** Q-2 닫힘 — 화면 폼 거래 + 계획 4건 201 · 새로고침 뒤 계획 남음 · 태그 확정 PUT 200 → 목록 · 미러 태그 비용 반영 · 투자금 저장 → 목표 비중 `investable_capital`(BTC · ETH `under`, 알트 · 국내는 `no_record` 제외) |
| 실행 중 BFF 에 새 경로 HTTP 실측 | 떠 있는 BFF(:4001)가 이 브랜치 코드가 아니다 — 재기동하지 않았다 | 브랜치 머지 뒤 로컬 재기동 · `QA-001` 로그인 QA · **2026-11-17 `QA-001` →** Q-1 닫힘 — 실토큰 22경로 200 · 서버와 BFF 값 같음(위험 예산 · 목표 비중 · 미러) · 실로그인 7화면 `/api/app` 호출 실패 0 · 오류 문구 0 |
| 월간 복기 경로 | 슬라이스 6 | FR-7 나머지 |
| ESLint | BFF 에 설정이 없다(기존) | 범위 밖 |

---

# 슬라이스 6 — 월간 복기 · Brier · 체크리스트 · 시나리오 · 한 종목 상한 (2026-09-27)

| 확인 | 결과 |
|---|---|
| 복기 뷰모델 | 서버 숫자 · 문장 그대로 · 달 목록에서 형식 아닌 값 제외 · 깨진 Brier 사례 제외 · 값 없는 `ok` 지표 → `insufficient_data` · 모르는 IPS 상태 → `insufficient_data` · 문자열 숫자를 0 으로 읽지 않음 · `ok` 인데 본문 없음 · 13월 → 계약 깨짐 |
| 복기 서비스 | 달 쿼리 전달(`?month=2026-07`) · `no_ledger` 그대로 · 503 → `unavailable` · 400 그대로 |
| 미러 · 미리보기 | `brier` 없으면 `null`(미러 그대로) · 체크리스트 빈 질문 줄 제외 · 프리모템 없으면 체크리스트 `null` |
| 리스크 예산 | 금액 빈 충격 줄 제외 · `ok` 인데 손실 없는 구간 → `insufficient_data` · 모르는 상태 → 시나리오 `null` · `maxSingleAssetWeight` · PUT 키 통과 |
| 거래 + 계획 | 프리모템 답만 있어도 계획 생성(공백 정리) + 체크리스트 전달 · **체크리스트만으로는 계획 없음**(서버 1회) |
| 전체 | `npm test` **163 / 0**(+11) · `npm run build`(tsc) |
| 계약 | `@repo/core/coach` `monthlyReview.ts` 신설 · `tradeRisk.ts`(설정 · 시나리오 · PUT · 계획 체크리스트 · 기록 요청) · `behaviorMirror.ts`(Brier · 체크리스트) — 뷰모델 파일과 같은 모양 |

## 미검증 · 범위 밖 (슬라이스 6)

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 떠 있는 BFF · 서버로 새 경로 HTTP | 실행 중 프로세스가 이 브랜치 코드가 아니다 · 로컬 토큰 없음 | 머지 뒤 재기동 · `QA-001` 로그인 QA · **2026-11-17 `QA-001` →** Q-1 닫힘 — 실토큰 22경로 200 · 서버와 BFF 값 같음(위험 예산 · 목표 비중 · 미러) · 실로그인 7화면 `/api/app` 호출 실패 0 · 오류 문구 0 |
| 복기 첫 조회 지연(서버가 그 자리에서 만들 때) | 실 DB 유스케이스 31ms 라 1,500ms 상한 안이라고 봤다. HTTP 로 재지 않았다 | `QA-001` 로그인 QA · **2026-11-17 `QA-001` →** Q-3 닫힘 — size-check 20회 p95 서버 2.8ms · BFF 3.1ms · 월간 복기 조회 13ms(실토큰) |

---

# 슬라이스 7 — 미러 연승 · 연패 · 진입 시간대 · 요일 (2026-09-27)

| 확인 | 결과 |
|---|---|
| 연승 · 연패 뷰모델 | 서버 값 그대로 · `basis` 는 옮기지 않음 · 모르는 연속 종류 → `current: null` · 비율 값 `null` 이면 `observed: false` · 뼈대가 깨지면 `streak: null` |
| 시간대 · 요일 뷰모델 | 고정 순서(새벽 → 저녁 · 월 → 일) · 빠진 칸은 0건 · `insufficient_data` · 서버 `bands: null` → 섹션 없음 |
| 미러 | 새 두 블록이 실린다 · 서버가 아직 주지 않으면 `null` — 미러 전체는 `ok` 그대로 |
| 전체 | `npm test` **167 / 0**(+4) · `npm run build`(tsc) |
| 계약 | `@repo/core/coach` `behaviorMirror.ts`(`StreakView` · `TradeTimingView`) — 뷰모델 파일과 같은 모양 |

## 미검증 · 범위 밖 (슬라이스 7)

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 떠 있는 BFF · 서버로 새 필드 HTTP | 실행 중 프로세스가 이 브랜치 코드가 아니다 · 로컬 토큰 없음 | 머지 뒤 재기동 · `QA-001` 로그인 QA · **2026-11-17 `QA-001` →** Q-1 닫힘 — 실토큰 22경로 200 · 서버와 BFF 값 같음(위험 예산 · 목표 비중 · 미러) · 실로그인 7화면 `/api/app` 호출 실패 0 · 오류 문구 0 |
| ESLint | BFF 에 설정이 없다(기존) | 범위 밖 |

## F011 슬라이스 3b (2026-10-08, `ba2ddc6`)

| 항목 | 결과 |
|---|---|
| `POST /trades` `assetType` | 실제 Express 앱 테스트 3(`trade-risk.controller.test.ts` — 통과 · 기본 crypto · 모르는 값 400 · 국내 주식 + 계획 400, 서버 안 부름) |
| 거래 응답 `assetType` | 계약 검사 추가 — 기존 고정값 4곳(`app-trade-risk` · `app-monthly-review`)에 서버 응답처럼 `assetType` 을 넣어 갱신 |
| 회귀 | `npm test` 249/249 · `npm run build`. 코인 거래 · 계획 · 사이즈 계산 · 리스크 예산 경로 무변경 |

| 미검증 | 사유 | 언제 닫히나 |
|---|---|---|
| 떠 있는 BFF 로 국내 주식 기록 1건 | 4101 이 이 브랜치 전 코드 · 재시작 미허용 | 다음 재시작 뒤 (`BFF-REQ-040` 체크리스트와 같은 항목) |


- 2026-10-26 F011 7f: 월간 복기 서비스 경로 분기 · 뷰모델 `assetType` · Brier `name` — 테스트 265/265 · build 0

## 2026-10-28 — F000 웹 API 에러 정규화 (짝 영역 변경 없음)

웹이 이 경로의 실패를 `ApiError { status, code, retriable }` 로 받게 바뀌었다(`FE-REQ-012`). 이 영역 코드 · 계약 **변경 없음** — 파일 머리 주석 참조뿐.

## FR-14 — 흔들림 몫 · 나빴던 날 평균 (2026-10-29)

| 확인 | 결과 |
|---|---|
| 단위 | `app-trade-risk.test.ts` +1 — 온전한 두 항목 통과 · 깨진 항목 제외 · 꼬리 칸 누락/`days` 0 → `null` · 배열 아님 → `[]` · 기존 테스트 기대값에 `contributions: []` · `tail: null` |
| 실 경로 | 로컬 BFF 4001 → 서버 4000, 보유 계정 토큰 — 몫 2 · 꼬리 13일이 서버 값 그대로 |
| 전체 | `npm test` **288 / 0** · `npm run build` |

미검증 · 범위 밖: 없음(BFF 는 lint 스크립트가 없다 — 기존과 같음)
- 2026-10-29 전수 조사: FR-2 게이지 개수 문장 정정

## 2026-10-30 — F004 슬라이스 18 설정 화면

- F004 슬라이스 18 — **변경 없음.** `@repo/core` `CoachProfileSettings` 에 `defaultMode` · `panicSellWindowHours` 를 더했다(BFF 가 이미 주던 필드). `CoachProfileUpdate` 신설
- 미검증 · 범위 밖: 없음

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 1개(경로 이동 내용 무변경 0 · 수정 1 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2


## 2026-11-05 — FE-REQ-013 FR-80 2단계 쿠키 세션

- 파일만 걸침 — `packages/domain-invest/src/features/record-transaction/api/recordTransactionApi.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- 확인: check-types · lint · test · zone 4 빌드 · 훅 사후 실행 · 실스택 — `salt-microFe/requirements/reports/checklists/FE-REQ-013.md` 2026-11-05

## 2026-11-10 — F018 걸침

  - `bff/src/rest/controllers/behavior-mirror.controller.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)
  - `bff/src/services/app-behavior-mirror.service.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## 2026-12-03 BFF 린트(BFF-REQ-150)

| 항목 | 결과 | 근거 |
|---|---|---|
| 행동 거울 반환 정리 후 동작 그대로 | 충족 | `npm test` 645 · main BFF 와 나란히 응답 같음(`bff/requirements/reports/checklists/BFF-REQ-150.md`) |
