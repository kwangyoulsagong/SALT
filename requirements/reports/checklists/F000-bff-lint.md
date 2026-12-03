# F000 BFF 린트 슬라이스 체크리스트

| 항목 | 결과 | 근거 |
|---|---|---|
| BFF 린트 (`BFF-REQ-150`) | 충족 | `bff/requirements/reports/checklists/BFF-REQ-150.md` |
| 화면 · 서버 계약 그대로 | 충족 | main BFF 와 나란히 30경로 응답 같음 |
| 영역 검증 줄 | 충족 | `.claude/rules/done-checklist.md` 3절 6번 BFF `npm run build` · `lint` · `test` |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 금액 기본값 `0` 8곳 | 화면 계약 변경이 프론트까지 간다 | `BFF-REQ-151` |
| WebSocket 에러 응답 두 곳 실측 | 소켓 프로세스를 다시 띄우지 않았다 | 다음 `ops/salt.sh restart bff-ws` 때 |
