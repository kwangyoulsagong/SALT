# BFF-REQ-041 체크리스트 — 목표 비중 안내 중계 (F010 슬라이스 5)

| FR | 구현 | 확인 |
|---|---|---|
| FR-1 중계 | `services/app-target-weight.service.ts` · `rest/controllers/target-weight.controller.ts` · `rest/routes/coach.routes.ts` | 테스트: 경로 `/coach/target-weights` · 503 → `unavailable` · 행 배열 깨짐 → `unavailable` · 401 그대로 |
| FR-2 뷰모델 | `services/target-weight.viewmodel.ts` | 테스트: 금액 그대로 · 실패 사례 빈 배열 · 과거 성적 결측 · `backtest` 없음 → `disclosure_missing` · claims 문자열 → false · 깨진 행 3종 제외 · 남은 행 0 → `no_volatility` · `renderable: false` → blocked · `orderExecution: true` → 던짐 |
| FR-3 투자금 | `trade-risk.controller.ts` 허용 키 · `trade-risk.viewmodel.ts` `positive` | 테스트: 없음 → null · 20,000,000 · 0 → null |
| 실데이터 | 서버 유스케이스 실응답(로컬 DB)을 이 뷰모델에 통과 → 프론트 Playwright 고정 데이터 | 2행 · 고지 전부 통과(`blocked` 아님) |

## 검증

| 명령 | 결과 |
|---|---|
| `npm run build` | 통과 |
| `npm test` | 195 / 0(+7 — 이 REQ 테스트 파일) |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실행 중 BFF 로 인증된 요청 | 로컬 토큰 발급 불가 | `QA-001` 로그인 QA(사용자) · **2026-11-17 `QA-001` →** Q-1 닫힘 — 실토큰 22경로 200 · 서버와 BFF 값 같음(위험 예산 · 목표 비중 · 미러) · 실로그인 7화면 `/api/app` 호출 실패 0 · 오류 문구 0 |
| 모바일 집계 1콜 | 모바일 앱 미착수 | F007 |

## FR-4~6 — target-weight@2 (2026-09-29)

| FR | 위치 | 결과 |
|---|---|---|
| FR-4 | `services/target-weight.viewmodel.ts` | 테스트: `no_room` · `gapCapped` · `no_record` · `outsideRuleWeight` 옮김 |
| FR-5 | 같은 파일 `toAltShare` | 테스트: 채택 없음 `null` 유지 · 후보 2 · 키 없는 기록은 `null` |
| FR-6 | 같은 파일 `toLive` · `liveComplete` | 테스트: 30주 `live` · 12주 · 낙폭 없음 · 실패 주 없음 → `backtest` · 서버 문턱 5 여도 30 · 서버 `backtest` 면 `backtest` |

- `npm test` 198 / 0 · `tsc --noEmit` · lint 통과. prettier 설정 없음(main 도 같은 파일이 걸린다) — 돌리지 않았다
- 미검증: 인증된 HTTP(로컬 토큰 없음) — `QA-001` 로그인 QA **2026-11-17 `QA-001` →** Q-1 닫힘 — 실토큰 22경로 200 · 서버와 BFF 값 같음(위험 예산 · 목표 비중 · 미러) · 실로그인 7화면 `/api/app` 호출 실패 0 · 오류 문구 0

## FR-7 재료 정지 `stale_inputs` (F010 슬라이스 7, 2026-10-07)

| FR | 위치 | 결과 |
|---|---|---|
| FR-7 | `services/target-weight.viewmodel.ts` `TargetWeightBlockedReason` · 막힘 매핑 | `__tests__/target-weight.test.ts` 단언 추가: 서버 `stale_inputs` → `stale_inputs` · 모르는 사유 → `no_volatility` |

- `npm run build` 통과 · `npm test` **202 / 0**. lint 스크립트 없음
- 계약: 목표 비중 막힘 사유에 추가 값 — 소비처 `@repo/core` `targetWeight.ts` 같은 커밋(`1efb44d`)
- 미검증: 인증된 HTTP(로컬 토큰 없음 · 로컬 재료 신선) — `QA-001` 로그인 QA **2026-11-17 `QA-001` →** Q-1 닫힘 — 실토큰 22경로 200 · 서버와 BFF 값 같음(위험 예산 · 목표 비중 · 미러) · 실로그인 7화면 `/api/app` 호출 실패 0 · 오류 문구 0

## F009 슬라이스 9 (2026-10-29)

- **변경 없음.** 프론트 `entities/coach/api/endpoints.ts` 의 다른 줄(리스크 예산 경로 주석 "게이지 3" → "게이지 · 측정")만 바뀌었다 — 이 REQ 를 가리키는 경로 상수 · 주석 무변경(F009 슬라이스 9)

## 2026-12-03 BFF 린트(BFF-REQ-150)

| 항목 | 결과 | 근거 |
|---|---|---|
| 목표 비중 반환 정리 후 동작 그대로 | 충족 | `npm test` 645 · main BFF 와 나란히 응답 같음(`bff/requirements/reports/checklists/BFF-REQ-150.md`) |
