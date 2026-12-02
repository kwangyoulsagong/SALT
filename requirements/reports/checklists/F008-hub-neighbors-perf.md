# F008 이웃 함수 허브 성능 — 체크리스트

상세는 `salt-forecast/requirements/reports/checklists/FC-REQ-031.md` · `salt-server/requirements/reports/checklists/DB-REQ-048.md`.

| 항목 | 결과 |
|---|---|
| 원인 | `EXPLAIN (ANALYZE, BUFFERS)` — `CTE Scan on first f (rows=2346 loops=2292)` 541만 행 · 381~424ms → 고친 뒤 92~97ms(계측 포함) |
| 결과 같음 | 두 함수 각 320회(시작점 40 × 깊이 0~3 × as-of 둘) diff 0 — 적용 전 임시 SQL · 적용 뒤 실제 함수 |
| 시간 | `f_agent_neighbors` 허브 2홉 p95 291 → 82ms · `f_neighbors` 허브 2홉 454 → 83ms · 허브 3홉 2,251 → 295ms · 허브 아닌 시작점 회귀 0 |
| 마이그레이션 | `20261202170000_forecast_neighbors_last_hop` — `CREATE OR REPLACE FUNCTION` 둘 · `migrate deploy` **적용함** |
| 시험 | 허브 시험 적용 전 실패(265ms) → 뒤 3회 통과 · pytest 780 · 누수 53 · ruff · format · pyright 0 · lint-imports 3 kept |
| 서버 계약 | 열 · 결과 같음 — 서버 코드 변경 0 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 남은 비용이 시작 종목 30일 언급 수에 선형 | 결과에 필요한 읽기 — 줄이려면 미리 모은 표 | 허브 2홉이 150ms 를 넘을 때(시험은 200ms) |
| 서버 에이전트 측정 경로 실호출 | 에이전트 꺼짐(`FC-REQ-023`) — 함수 결과 대조로 닫음 | 에이전트를 다시 켤 때 |
