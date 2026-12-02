# DB-REQ-048 체크리스트 — 이웃 함수 다시 씀

| 항목 | 결과 | 근거 |
|---|---|---|
| 마이그레이션 | 충족 | `20261202170000_forecast_neighbors_last_hop` — `CREATE OR REPLACE FUNCTION` 2 · 그 밖 DDL 0(grep) · `migrate status` 대기 1건(이것) → `migrate deploy` 적용 |
| 계약 | 충족 | 시그니처 · 반환 열 같음 — 서버 `PrismaAgentToolReader` 변경 0 |
| 결과 | 충족 | 적용 뒤 실제 함수 vs 옛 본문: `f_agent_neighbors` 320회 33,387행 · `f_neighbors` 320회 198,775행 diff 0 |
| 성능 | 충족 | 허브 2홉 p95 291 → 82ms · `f_neighbors` 허브 3홉 p95 2,251 → 295ms(`FC-REQ-031` 체크리스트) |
| 되돌리기 | 충족 | 앞 본문으로 `CREATE OR REPLACE` — 표 · 데이터 무관 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 서버 `npm test` | 서버 코드 · 계약 변경 0 — 함수 본문만 | 서버 코드를 바꾸는 다음 PR |
