# BFF-REQ-023 (F004 FUNC) — 검증 체크리스트

- REQ: `bff/requirements/specs/in-progress/BFF-REQ-023-coach-report-api.md`
- 브랜치: `feat/f004-bff-judgment` (base `main` `ebadcf9`) · 검증일: 2026-09-22
- 상태: **부분 완료** — 종목 판단 경로 · 해설 인증에 더해 **코치 리포트 · 재생성 · 생성 상태 · 익절 · 행동 기록**(2026-09-23 슬라이스 14)이 닫혔다. 성적표 그룹(FR-20~24 · 103) · 피드백(FR-50~52) · preflight(FR-101) · 카운터(FR-7)는 미착수
- **전 영역 통합 기록**: 루트 `requirements/reports/checklists/F004-bff-symbol-judgment.md`
- **2026-09-22 슬라이스 5** (`feat/f004-bff-slice4`): 서버 4xx 전달 · `explain` 인증 · GET 재시도 — 루트 `checklists/F004-bff-upstream-errors.md`

## 1. 종목 판단 뷰모델 (FR-90~104)

| FR | 판정 | 위치 · 근거 |
|---|---|---|
| FR-90 두 모드 한 응답 | pass | `symbol-coach.viewmodel.ts` `modes` |
| FR-91 `confidence` 0건 | pass | 필드 선택 복사 · `mapDecision` 줄 삭제 · 테스트 직렬화 검사 |
| FR-92 게이트 무가공 전달 | pass | `toModeViewModel` — 여는 경로 없음 |
| FR-93 "관망" 기본 라벨 0건 | pass | `getPreview` `badge ?? null` |
| FR-94 `mode` 기본값 서버 위임 | pass | `getDetail` — 없으면 쿼리에서 뺀다 |
| FR-95 `zone` 무가공 · `notPrediction` | pass | 서버 객체 그대로 |
| FR-96 `gaugeTrackRecords` 무가공 | pass | |
| FR-97 뉴스 병렬 · 실패 격리 | pass | `allSettled` · `degradedFields: ['news']` |
| FR-98 `validity.code` 무가공 | pass | |
| FR-99 목표가 기본값 0건 | pass | 테스트 |
| FR-100 `explain` 인증 뒤로 | pass | 슬라이스 5 — `authMiddleware` 뒤 · 토큰 전달 · 응답 무가공 |
| FR-101 preflight `stopLossRate` · `maxLossOfTotalRate` | 미착수 | |
| FR-102 관심 종목 뷰모델에 판단 필드 0건 | pass | `watchlist.viewmodel.ts` 무변경 |
| FR-103 성적표 분포 · hits · misses | 미착수 | `/coach/report` 와 함께 |
| FR-104 알림 만들기 경로 0건 | pass | 추가한 경로 없음 |

## 2. 나머지 절

| FR | 판정 | 비고 |
|---|---|---|
| FR-1~6 게이트 전달만 | pass | 종목 경로 + **코치 리포트**(2026-09-23) — `toReportRecommendation` 에 여는 경로 없음 · 막힌 추천은 사유 · 표본 수만 · 테스트 5 |
| FR-7 게이트 미충족 카운터 | 미착수 | 관측 인프라 미정 |
| FR-10~14 `/coach/report` | **pass** (2026-09-23) | 서버 1회 · 800ms · 재시도 1회 · 5xx/타임아웃/계약 깨짐 → 200 `unavailable` · 4xx 는 올림 · `staleHours` 무가공. FR-11 은 **계약이 깨진 필드**를 `degradedFields` 에 적는 것으로 읽었다 — 서버의 `recommendation: null` 은 추천 없음이지 결측이 아니다 |
| FR-20~24 성적표 그룹 | 미착수 | |
| FR-30~32 익절 플랜 | **pass** (2026-09-23) | `profit-plan` 카드가 `stages` 를 통째로 넘겨 `gapFromCurrent` 가 간다 · BFF 에 `crypto` 필터 없음(서버가 건다) · 리포트 `exitPlans[].trendHold.conditionCode` 무가공 |
| FR-40~41 행동 기록 `factCode` | **pass** (2026-09-23) | `behavior-coach` 카드에 `factCode` · `params` 추가, 기존 필드 유지 · 리포트 `behaviorFacts` 무가공. FR-42 는 ADR-002 로 무효 |
| FR-50~52 피드백 `reasonCode` | 미착수 | |
| FR-60 `generate` 429 + `Retry-After` 전달 | **pass** (2026-09-23) | 에러 미들웨어가 **본문 `retryAfterSeconds` 를 떨구고 있었다**(헤더만 옮겼다) — 고쳤다. BFF 경유 실측: 429 · `Retry-After: 300` · 본문 `retryAfterSeconds: 300` |
| FR-61 · FR-62 BFF 쿨다운 상태 0 · 재시도 0 | pass | 프록시 경로 · 상태 없음 |
| FR-63 `generation-status` | **pass** (2026-09-23) | `/api/app/coach/generation-status` · 300ms · 재시도 1회 · 필드 선택. 실측 수동 생성 뒤 `retryAfterSeconds: 298` |
| FR-70~72 `explain` 인증 | pass | 슬라이스 5. FR-72 요청 제한은 서버(분당 10) — BFF 는 동시 수만 |
| FR-80~84 하지 않는 것 | pass | 점수 · LLM · 문구 · 주문 코드 0건 (이 브랜치 diff 기준) |

## 서버 선행 상태 — 2026-09-23 (BFF 변경 없음)

서버 슬라이스 12 가 BFF 가 기다리던 계약 셋을 열었다. **BFF 코드는 바뀌지 않았고** 판정도 그대로다 — 기록만 남긴다.

| FR | 서버 쪽 | BFF 상태 |
|---|---|---|
| FR-10~14 `/coach/report` | `GET /api/coach/detail` 생김 | 미착수 — 부르는 라우트가 없다 |
| FR-30~32 익절 플랜 | `stages[].gapFromCurrent` 추가 | `stages` 를 통째로 넘겨 **이미 전달된다**(코드 읽기로만 확인) |
| FR-40~41 행동 기록 | `warnings[].factCode` · `params` 추가 | 미착수 — `app-behavior-coach.service` 카드 매핑이 두 필드를 **떨군다** |

근거: `salt-server/requirements/reports/checklists/SRV-REQ-025.md` §8

## 서버 선행 상태 — 2026-09-23 두 번째 (BFF 변경 없음)

서버 슬라이스 13: `POST /api/ai-coach/generate` 가 **202**(BREAKING — 본문이 추천이 아니라 `{ requestId, requestedAt }`),
쿨다운 429 + `Retry-After`, `GET /api/coach/generation-status` 신설. BFF 의 `generate` 는 프록시라 본문 변화의 영향이 없다.

| FR | 서버 쪽 | BFF 상태 |
|---|---|---|
| FR-60 `Retry-After` 전달 | 서버가 이제 보낸다 | 부분 그대로 — BFF 경유 실측 전 |
| FR-63 `generation-status` | 서버 엔드포인트 생김 | 미착수 — 부르는 라우트가 없다 |

## 슬라이스 14 — 코치 리포트 · 재생성 전달 (2026-09-23, `feat/bff-f004-coach-report`)

BFF 경유 실측(로컬 테스트 계정 로그인 → 실제 토큰):

| 경로 | 결과 |
|---|---|
| `GET /api/app/coach/report` | 200 · **8ms** · `status: ok` · 면책 · `excluded` 국내 주식 · `degradedFields: []`. 이 계정은 보유가 없어 추천 `null` |
| `POST /api/ai-coach/generate` 1차 | **202 · 8.5ms** · `{ requestId, requestedAt }` |
| 같은 요청 2차 | **429** · `Retry-After: 300` · 본문 `code: COACH_REGENERATE_COOLDOWN` · `retryAfterSeconds: 300` |
| `GET /api/app/coach/generation-status` | 200 · 생성 뒤 `lastRequest.source: manual` · `succeeded` · `retryAfterSeconds: 298` |
| `GET /api/app/behavior-coach` · `profit-plan` | 200 · 이 계정은 거래 0 · 보유 0 이라 빈 목록 |
| 무토큰 `report` | 401 |
| 게이트 | `npm run build` · `npm test` **99 pass**(+17) |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 추천이 있는 사용자의 리포트(막힌 추천 · 익절 계획 · 행동 기록이 채워진 모양) 실측 | 로그인할 수 있는 로컬 계정은 보유 · 거래가 없다. 서버 실제 응답 모양으로 단위 테스트는 했다 | 테스트 계정에 보유를 기록한 뒤 |
| FR-7 게이트 차단 카운터 | 관측 인프라 미정 | 관측성 계측 |
| 모바일 집계 1콜 | 모바일 소비처가 없다 | `RN-REQ-*` 코치 화면 |


## F011 슬라이스 7d — 경로 두 줄 (2026-10-26)

- `GET /mirror/kr-stock` · `/outcomes?assetType=` — 서비스 테스트(경로 · 쿼리 · 400) · `npm run build` 0. 세부 `BFF-REQ-040` 체크리스트


- 2026-10-26 F011 7f: `/api/app/coach/review/monthly/kr-stock` 라우트 · build 0

## F009 슬라이스 9 (2026-10-29)

- **변경 없음.** 프론트 `entities/coach/api/endpoints.ts` 의 다른 줄(리스크 예산 경로 주석 "게이지 3" → "게이지 · 측정")만 바뀌었다 — 이 REQ 를 가리키는 경로 상수 · 주석 무변경(F009 슬라이스 9)

## 2026-10-29 REQ 전수 조사

- generate 경로 정정 · FR-91 · 93 · 94 · 97 현재형 문장이 이미 고쳐졌음

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한 (파일만 걸침)

- 파일만 걸침 — `error.util.ts` 에 `trackedCount` · `trackedLimit` 옮김 추가(`retryAfterSeconds` 옆). 쿨다운 전달 무변경
- 확인: 단위 pass

미검증: 없음 — 판단 무변경

## 2026-10-30 — F004 슬라이스 20 주의할 점 종목별 칩

- 변경 없음 — 프론트가 받은 목록을 종목으로 거를 뿐이다. `/api/app/coach/report` `risks[]` 통과 그대로
- 미검증 · 범위 밖: 없음

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 1개(경로 이동 내용 무변경 1 · 수정 0 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2

- 2026-11-02 MONEY-F1 후속 — `c5ec66ed` — 이 REQ 를 머리에 적은 `coach-console` 위젯 model 에 문구 파일 하나(`COACH_CONSOLE_MESSAGES` "내 보유"). BFF 계약 무변경

## 2026-11-10 — F018 걸침

  - `bff/src/rest/routes/coach.routes.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)


## F017 v2 단계 1 — 판단 막지 않음 (2026-11-10, `feat/f017-s1a-judgment-caveats`)

| 항목 | 결과 | 근거 |
|---|---|---|
| FR-92 · 100 — 모드 판단 `caveats[]` 그대로 · 해설 분기 없음 | 충족 | `npm test` 443/443 · `npm run build` |

| 미충족 · 미검증 | 사유 | 언제 닫히나 |
|---|---|---|
| 3종 결함 ~~160~~ → **6**(1b 2026-11-10 — 코인 · 국내 단타 과거 검산 `signal-skill@1` `f38ca6ae` · 국내 단타 원장 `326a0553`, 서버 150요청 · 300모드 실측). 남은 6 = 코인 장기 피하기 — 과거 검산 판단 날 8 < 등록 10(본 기간 뒤 9-29 ~ 만기가 온 판단만) | 규칙을 고른 기간(2018 ~ 2026-09)은 등록상 화면에 못 쓴다 — 날이 쌓이길 기다림(숨기지 않고 결함 꼬리표) | ~~판단 날 ≥ 10 이 차면 `npm run judgments:signal-skill -- --write` 재실행 — 코인 장기 격자상 11월 중~~ **닫힘 2026-11-26** — 재실행(코인 장기 피하기 판단 날 15 · 표본 32 · 빗나감 2), 이후 `backfill.sh` 가 7일마다 자동(`OPS-002`) |

## F017 v2 단계 2 점검 (2026-11-11, `feat/f017-s2-checks-plain-line`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `ai-coach.routes.ts` 에 점검 경로 `GET /api/app/ai-coach/check`(`BFF-REQ-052` FR-3) 한 줄 추가. 기존 경로 무변경 · `npm run build` · `npm test` 450 통과 · 실호출 200 |

## F017 v2 단계 4 등급 (2026-11-11, `feat/f017-s4-grade`)

| 항목 | 결과 | 근거 |
|---|---|---|
| 이 REQ 에 걸린 몫 | 반영 | `bff/src/services/symbol-coach.viewmodel.ts` — 모드 뷰모델에 `tier` · `tierBasis`(`toTier` — 모르는 값 · 옛 서버면 참고). 주인 판단은 `BFF-REQ-052` FR-1 — 이 REQ 의 기존 계약(판단 · 성적 · 사례)은 그대로 |
| 영역 검증 | 통과 | 서버 build · lint · test 1219 · test:layer-check / BFF test 449 · build / FE check-types · lint · test · test:layer-check / 예측 ruff · pyright · lint-imports · pytest · leakage |
| 이 REQ 의 기존 계약 | 변화 없음 | 칸을 더하기만 했다 — 지우거나 바꾼 필드 0 |

## 2026-11-12 `/coach/forecast` 경로 삭제

| 항목 | 상태 | 근거 |
|---|---|---|
| 소비처 0 확인 | 충족 | FE · 모바일 · BFF 다른 경로 · 서버 코치 도구 · 해설 grep 0 |
| 검증 | 충족 | 서버 tsc · lint · build · test 1223 · BFF build · test 447 · 404 통과 · 5xx 규칙은 시나리오 · 사건 테스트가 지킴 · 실호출 404(경로 없음) |

## F017 v4 1d 짝 (2026-11-13, `feat/f017-v4-s1d-coach-panel`)

| 항목 | 상태 | 근거 |
|---|---|---|
| toCaveats 내보냄 — 동작 변경 0 · `npm test` 501 | 충족 | 주인 REQ 체크리스트 |

## 2026-11-18 F006 코치 대화 1단계 — 같은 파일

- 이 REQ 항목 변경 0 · 영역 검증 전체 통과(루트 체크리스트 `F006-coach-conversation.md`)

## 2026-11-18 — F006 대화 2단계 짝(`feat/f006-coach-conversation-s2`)

- `coach.routes.ts`(머리 주인)에 대화 브리핑 경로 한 줄(주인 `BFF-REQ-028`). 리포트 계약 변경 0 — 영역 시험 전부 통과

## 2026-11-19 PC 격자 짝(`feat/f006-pc-panel-grid`, 파일만 걸침)

- 코치 경로 파일(`coach.routes.ts`)에 패널 배치 두 줄
- 미충족: 없음(이 REQ 몫 변경 0) · 근거 루트 체크리스트 `requirements/reports/checklists/F006-pc-panel-grid.md`

## 2026-12-03 BFF 린트(BFF-REQ-150)

| 항목 | 결과 | 근거 |
|---|---|---|
| 코치 리포트 테스트 반환 정리 후 동작 그대로 | 충족 | `npm test` 645 · main BFF 와 나란히 응답 같음(`bff/requirements/reports/checklists/BFF-REQ-150.md`) |
