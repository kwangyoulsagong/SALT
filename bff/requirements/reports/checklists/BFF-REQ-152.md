# BFF-REQ-152 — 판단 피드백 이유 목록 연동 검증 체크리스트

- REQ: `bff/requirements/specs/done/BFF-REQ-152-judgment-feedback-reasons-api.md` · 브랜치 `feat/fe-431-coach-feedback-buttons` · 2026-12-04
- 상태: **완료**

| 행 | 결과 | 근거 |
|---|---|---|
| `GET /api/app/ai-coach/feedback/reasons` | 충족 | 새 코드 BFF 4011 → 서버 4020, 네 항목 그대로 |
| 401 | 충족 | 토큰 없이 401 |
| 저장 통과 | 충족 | `POST /api/app/ai-coach/feedback` 에 `verdict` · `reason` 이 그대로 지나가 서버가 저장(201) · 400 그대로 전달 |
| 뷰모델 거름 | 충족 | 깨진 항목 · 깨진 응답 → 빈 목록(테스트). 거름을 지운 변이 → 실패 1, 사본으로 되돌림 |
| `npm run build` · `lint` · `npm test` | 통과 | 664 통과 · 린트 위반 0 |
| 화면 | 충족 | `FE-REQ-431` 체크리스트 §1 — 같은 BFF 로 실화면 |
| 머지 뒤 떠 있는 서버 · BFF | 충족 | 2026-12-04 #265 머지 → `ops/salt.sh restart server` · `restart bff-rest` → 4001 이유 목록 200(네 항목) · `not_helpful`+`outdated` 201 · `helpful`+이유 400 · DB `not_helpful|outdated`. 임시 계정 지움 · 남은 행 0 |
