# SRV-REQ-250 — 판단 피드백 저장 · 이유 목록 검증 체크리스트

- REQ: `salt-server/requirements/specs/done/SRV-REQ-250-judgment-feedback-verdict.md` · 브랜치 `feat/fe-431-coach-feedback-buttons` · 2026-12-04
- 상태: **완료**

| 행 | 결과 | 근거 |
|---|---|---|
| 이유 목록 응답 | 충족 | 새 코드 서버(워커 없이 4020)를 BFF 로 불러 네 항목 · 순서 그대로 |
| 저장 경계 | 충족 | `helpful` 201 · `not_helpful`+`weak_basis` 201 · `helpful`+이유 400 · 둘 다 없음 400 · 옛 `action:"saved"` 201 |
| 게스트 | 충족 | 토큰 없이 이유 목록 401 |
| DB 기록 | 충족 | `investment_insights.payload` 에 `verdict` · `reason` · `action` — 없는 값은 비어 있음. 화면 · API 로 보낸 7건 = 기록 7건 |
| 기존 읽는 곳 | 충족 | 피드백 기록 `payload.action` 을 읽는 코드 0(grep) — `action` 이 비어도 깨지는 곳 없음 |
| `npm run build` · `lint` · `npm test` | 통과 | 2181 통과 |
| `npm run test:layer-check` · 바꾼 파일 7개 레이어 훅 사후 실행 | 통과(차단 10 · 통과 6) · 7/7 — 2회차(1회차에 빠뜨림) |
| 경계 표 테스트 변이 | 충족 | `reason` 조건을 지우면 실패 1 — 사본으로 되돌림 |
| Swagger | 충족 | 새 경로 · 새 필드 JSDoc. `swagger.test.ts`(`failOnErrors`) 통과 |
| 지우기 | 충족 | 임시 사용자 · 기록 · 초대 코드 지움, `user_id` 열 표 53개 남은 행 0 |
| 머지 뒤 떠 있는 서버 · BFF | 충족 | 2026-12-04 #265 머지 → `ops/salt.sh restart server` · `restart bff-rest` → 4001 이유 목록 200(네 항목) · `not_helpful`+`outdated` 201 · `helpful`+이유 400 · DB `not_helpful|outdated`. 임시 계정 지움 · 남은 행 0 |
