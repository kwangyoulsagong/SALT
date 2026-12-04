# FC-REQ-063 체크리스트 — 이웃 함수 정렬 비용

- REQ: `salt-forecast/requirements/specs/done/FC-REQ-063-neighbor-sort-collation.md` · 브랜치 `fix/fc-063-graph-neighbors-perf` · 2026-12-04
- 상태: **완료** · 짝 `DB-REQ-136`(마이그레이션)

| 행 | 결과 | 근거 |
|---|---|---|
| 원인 | 확인 | 3홉 국내 종목 하나(`asset:kr:003670`) `EXPLAIN (ANALYZE, BUFFERS)` 283ms — 걷기 8ms · 펼치기 32ms, 점 집합 정렬 약 118ms · 마지막 정렬 약 113ms(work_mem 4MB 넘쳐 디스크 1.8MB). DB 정렬 규칙 en_US.UTF-8 — 같은 3만 줄 정렬 130 · 143ms vs `COLLATE "C"` 7 · 7ms |
| 실데이터 | 충족 | 실 DB(관계 17.7만 · 언급 15.3만)에서 새 본문을 `pg_temp` 함수로 띄워 지금 함수와 나란히 → 적용(`migrate deploy`) 뒤 시험 |
| 결과 대조 | 충족 | 시작점 218(국내 · 코인 200 · 허브 5 · 시장 · 문서 · 사건 · 회사 · 업종 15) × 깊이 0~3 × as-of 둘(지금 · 30일 전) × 함수 둘 = 3,488회 · 정렬한 결과 다름 0 |
| 성능 | 충족 | 3홉 200종목 p50 7.4 → 2.0 · p95 224.6 → 25.0 · 최대 473 → 78ms. 허브 2홉 일반 이웃 삼성전자 241 → 101 · BTC 91 → 54ms, 에이전트 이웃 BTC 128 → 49ms |
| 누수 | 해당 없음 — 사유 | as-of 거르기(`available_at` · `valid_*`) 줄을 건드리지 않았다. as-of 둘로 결과 대조가 같고 `test_ontology_asof` 의 as-of 시험(관계를 알기 전 · 3홉 상한)이 통과 |
| main 대조 | 충족 | 위 결과 대조가 main 의 함수(적용 전 본문)와 나란히 한 것. 적용 뒤 `test_ontology_asof` · `test_agent_tools_asof` 세 번 연속 9 통과(적용 전엔 main 에서도 두 시험 실패) |
| 변이 | 충족 | 옛 본문 = 변이 — 같은 시험이 224 · 241ms 로 실패하던 상태(위 숫자). 묶음 키를 되돌리면 그 숫자로 돌아간다 |
| 버그 검증 1회차 | 결함 0 | 소비처: `f_agent_neighbors` 는 서버 `PrismaAgentToolReader` 하나(자기 `ORDER BY shared_documents DESC, hop, entity`로 읽어 출력 순서 무관), `f_neighbors` 는 시험만(grep). 같은 점 안 고르기 순서(관계 · 앞 점)는 기존 정렬 규칙 그대로라 고르는 줄이 같다 — 대조 다름 0 이 그것을 보인다 |
| 검증 명령 | 통과 | 예측 `pytest` 798 통과(실패 0 — 적용 전엔 이 두 시험이 실패) · 파이썬 코드 변경 0 · 서버 `npm test` 2197 · `build` 통과 |
| 범위 밖 | 없음 | |
