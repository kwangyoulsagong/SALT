# BFF-REQ-039 슬라이스 2 값 화면 계약 · 판정 성적표 중계 — 체크리스트 (2026-09-29)

| FR | 구현 | 확인 |
|---|---|---|
| FR-1 베타 합 | `services/trade-risk.viewmodel.ts` `toRiskBudgetViewModel` | `app-trade-risk.test.ts` — 옮김 · 서버 미제공 → `insufficient_data` · 합 없음 `ok` · `exceeded` 거부 |
| FR-2 국면 | 같은 파일 `toMarketRegime` | 같은 테스트 — 전체 모양 · `null` · `asOf` 깨짐 · 모르는 이벤트 · 200일선 없음 → `trendOpen: null` |
| FR-3 손실 비대칭 | `services/behavior-mirror.viewmodel.ts` `toLossAsymmetryView` | `app-behavior-mirror.test.ts` 3건 |
| FR-4 `basis` | `symbol-coach.viewmodel.ts` `toZone` · `coach-report.viewmodel.ts` `toExitPlan` · `app-profit-plan.service.ts` | 뷰모델 테스트 2건(열린 · 막힌 모드, 리포트). `/profit-plan` 은 코드 확인(테스트 없음 — 화면 소비처 없음) |
| FR-5 성적표 | `rest/controllers/judgment-scoreboard.controller.ts` · `services/app-judgment-scoreboard.service.ts` · `judgment-scoreboard.viewmodel.ts` · `routes/coach.routes.ts` | `judgment-scoreboard.test.ts` 6건(경로 · 5xx · 계약 깨짐 · 401) |

| 확인 | 결과 |
|---|---|
| 테스트 | `npm test` **188 / 0**(+13) |
| 타입 · 빌드 | `tsc --noEmit` · `npm run build` 통과 |
| 계약 | 응답 필드 추가(`gauges.btcBeta` · `market` · `lossAsymmetry` · `basis`) · 새 경로 `/api/app/coach/scoreboard`. 소비처 `salt-microFe/packages/core/src/coach/*` 같이 바꿈 |
| 공통 수용 기준 | 계산 0 · 문구 0 · 주문 경로 0 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실제 서버 응답으로 HTTP 왕복 | 로컬 인증 토큰 발급 불가 — 뷰모델 테스트 · 화면은 Playwright 고정 데이터 | `QA-001` 로그인 QA(사용자) · **2026-11-17 `QA-001` →** Q-1 닫힘 — 실토큰 22경로 200 · 서버와 BFF 값 같음(위험 예산 · 목표 비중 · 미러) · 실로그인 7화면 `/api/app` 호출 실패 0 · 오류 문구 0 |
| 성적표 실제 그룹 값 | `mode-decision@2` 표본이 20 전(판단 블록 막힘) | v2 채점 표본 축적 |

## FR-6 거래소 투자유의 · 주의 (2026-09-30, `feat/f010-slice6-independent-data`)

| FR | 위치 | 결과 |
|---|---|---|
| FR-6 | `services/symbol-coach.viewmodel.ts` `toExchangeFlag` · `blockWarned` · `services/app-ai-coach.service.ts` `getPreview` | `symbol-coach.viewmodel.test.ts` +4(서버가 막은 유의 · 서버가 안 막은 유의를 막는 쪽으로 · 주의만 · 모양 틀림) · 최상위 키 스냅샷에 `exchangeFlag` |

| 확인 | 결과 |
|---|---|
| 테스트 | `npm test` **202 / 0** |
| 타입 · 빌드 | `tsc --noEmit` · `npm run build` 통과 |
| 계약 | 응답 필드 추가(`exchangeFlag`) · 판정 막힘 사유 유니온에 `exchange_warning` — 소비처 `salt-microFe/packages/core/src/coach/symbolCoach.ts` 같은 브랜치 |
| 공통 수용 기준 | 계산 0 · 문구 0(주의 코드 → 문구는 프론트) · 주문 경로 0 |

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| `getPreview` 유의 분기 테스트 | 서비스가 백엔드 호출을 직접 부른다 — 뷰모델 함수(`toExchangeFlag`)만 테스트 | 서비스 테스트 하네스가 생길 때 |
| 실제 서버 응답으로 HTTP 왕복 | 로컬 인증 토큰 발급 불가 | `QA-001` 로그인 QA(사용자) · **2026-11-17 `QA-001` →** Q-1 닫힘 — 실토큰 22경로 200 · 서버와 BFF 값 같음(위험 예산 · 목표 비중 · 미러) · 실로그인 7화면 `/api/app` 호출 실패 0 · 오류 문구 0 |

## FR-7 재료 정지 `stale_inputs` (F010 슬라이스 7, 2026-10-07)

| FR | 위치 | 결과 |
|---|---|---|
| FR-7 | `services/symbol-coach.viewmodel.ts` `JudgmentBlockedReason` | 유니온에 값 추가 — 서버 값을 그대로 옮긴다. 전용 테스트 없음(타입 · 빌드로 확인) |

- `npm run build` 통과 · `npm test` **202 / 0**. lint 스크립트 없음
- 계약: 판정 막힘 사유에 추가 값 `stale_inputs` — 소비처 `salt-microFe/packages/core/src/coach/symbolCoach.ts` 같은 커밋(`1efb44d`)
- 해설 비용 상한(`SRV-REQ-025` FR-62)은 `source: "template"` 로 기존 모양 — BFF 무변경
- 공통 수용 기준: 계산 0 · 문구 0 · 주문 경로 0

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실제 서버 `stale_inputs` 응답으로 HTTP 왕복 | 로컬 재료가 신선해 상태가 안 났다 · 로컬 인증 토큰 발급 불가 | `QA-001` 로그인 QA(사용자) · **2026-11-17 `QA-001` →** 실토큰 왕복 200 — `stale_inputs` 상태 자체는 재료가 신선해 안 남(고정 응답 확인 그대로, 재료가 묵는 날) |

## F009 슬라이스 9 (2026-10-29)

- F009 슬라이스 9 — **변경 없음.** 같은 뷰모델 파일(`trade-risk.viewmodel.ts`)에 `portfolioVolatility` 두 칸이 붙었고(주인 `BFF-REQ-038` FR-14), 프론트가 BTC 베타 덮은 몫 표시를 내림으로 고쳤다(`FE-REQ-040` FR-2) — FR-1 `btcBeta` · FR-2 `market` 뷰모델 · 테스트 무변경(288/0)

## F004 슬라이스 17 (2026-10-30) — FR-8

| 항목 | 확인 |
|---|---|
| 구간 순서 · 횟수 | 단위 테스트 — 서버 순서를 뒤집어 보내도 `lte_m20` … `gte_p20` 순, 횟수 그대로 |
| 깨진 분포 → `null` | 없음 · 구간 누락 · 음수 · 소수 · `horizonDays` 0 · `buckets` 배열 아님 6경우 |
| 사분위 하나만 빔 | 그 칸만 `null`, 막대 6개 유지 |
| 실응답 | BFF 4001(이 브랜치로 재시작) — 3그룹 구간 합 = 표본(3 · 4 · 47) |
| 검증 | `npm run build` · `npm test` 289 |

## 2026-10-30 — F004 슬라이스 18 설정 화면

- 파일만 걸침 — 같은 `@repo/core` 파일(`tradeRisk.ts`)에 설정 타입이 늘었다. 이 REQ 계약 무변경
- 미검증 · 범위 밖: 없음

## 2026-11-10 — F018 걸침

  - `bff/src/services/judgment-scoreboard.viewmodel.ts` — "국내 소유자 전용" 주석 · Swagger 문구 정정(판정은 서버 — 이제 사람 · 게스트 누구나)

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## 2026-12-03 BFF 린트(BFF-REQ-150)

| 항목 | 결과 | 근거 |
|---|---|---|
| 판단 채점표 반환 정리 후 동작 그대로 | 충족 | `npm test` 645 · main BFF 와 나란히 응답 같음(`bff/requirements/reports/checklists/BFF-REQ-150.md`) |
