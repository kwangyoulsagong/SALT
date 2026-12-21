# SRV-REQ-271 체크리스트

- REQ: `salt-server/requirements/specs/done/SRV-REQ-271-worker-ledger-catchup.md` · 브랜치 `fix/collector-audit` · 2026-12-21
- 루트 슬라이스: `requirements/specs/in-progress/collector-audit-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 일부 | `collector_run` 에 `investment-insight` 행이 생김. 덮개 닫힌 채 하루를 넘기는 경우는 남음 |
| 실패 | 충족 | 단계 밖 실패는 이제 원장에 failed 로 |
| 화면 | 해당 없음 | 수집 · 원장 |
| main 대조 | 충족 | main 원장 7일 44작업에 이 워커 없음 |
| 버그 검증 | 결함 0 | 맨 `cron.schedule` 이 워커에 남았는지 grep — 0 |
| 범위 밖 | 남음 | 매체별 실패 수 · DART 받은 수를 원장에 |
| 로그아웃(토큰 없음 · 게스트) | 해당 없음 | 워커 · 저장소 안쪽 — 사람 경로 0 |
| 기계 검사 | 통과 | `tsc` · `lint` · `test` 2,347 · `test:layer-check` |
