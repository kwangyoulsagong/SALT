# DB-REQ-136 체크리스트 — 이웃 함수 묶음 정렬 바이트 순서

- REQ: `salt-server/requirements/specs/done/DB-REQ-136-neighbor-sort-collation-schema.md` · 브랜치 `fix/fc-063-graph-neighbors-perf` · 2026-12-04
- 상태: **완료**

| 행 | 결과 | 근거 |
|---|---|---|
| 마이그레이션 | 충족 | `20261204150000_forecast_neighbors_collate_c` — `CREATE OR REPLACE FUNCTION` 2 · 그 밖 DDL 0 · `migrate status` 대기 1건(이것) → `migrate deploy` 적용 · 두 함수 본문에 `COLLATE "C"` 확인 |
| 실데이터 | 충족 | 실 DB 3,488회 결과 대조 다름 0 · 성능 숫자는 `FC-REQ-063` 체크리스트 |
| 실패 · 로그아웃 | 해당 없음 — 사유 | 함수 본문만 바꿨다 — 경로 · 토큰 · 오류 갈래가 없다 |
| 화면 | 해당 없음 — 사유 | `f_agent_neighbors` 는 에이전트 도구 측정 경로만 읽는다(켜지 않음 — `ontology.md` §7) · `f_neighbors` 는 서버 읽기 0. 화면에 닿는 값 0 |
| main 대조 | 충족 | 적용 전 함수(main 본문)와 새 본문을 같은 연결에서 나란히 불러 대조 |
| 버그 검증 | 결함 0 | 서버 읽기 하나가 자기 `ORDER BY` 로 읽어 출력 줄 순서 변화 무관 · 서버 `npm test` 2197 통과 |
| 되돌리기 | 충족 | 앞 본문(20261202170000)으로 `CREATE OR REPLACE` — 표 · 데이터 무관 |
| 범위 밖 | 없음 | |
