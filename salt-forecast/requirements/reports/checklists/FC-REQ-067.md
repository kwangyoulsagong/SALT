# FC-REQ-067 체크리스트

- REQ: `salt-forecast/requirements/specs/done/FC-REQ-067-ledger-off-day-by-server.md` · 브랜치 `fix/collector-audit` · 2026-12-21
- 루트 슬라이스: `requirements/specs/in-progress/collector-audit-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 충족 | 실 DB 점검 `missing · 최근 7일 중 1일 없음(12-19)` · 12-12 는 서버 0회라 꺼짐 |
| 누수 | 해당 없음 | 운영 점검 판정 · `tests/leakage` 통과 |
| main 대조 | 충족 | main 실행 트리 11:00 `ok · 맥 꺼진 날 1일(12-19)` |
| 버그 검증 | 결함 0 | `active_dates` 소비처 = 점검 하나 · `public` 읽기 하나를 계약 문서에 적음 |
| 범위 밖 | 남음 | 12-19 원장 하루는 되살릴 수 없다 — 12-27 까지 모니터 F3 에 결함으로 보인다(사실대로) |
| 기계 검사 | 통과 | `ruff` · `pyright` · `lint-imports` · 점검 · 누수 시험 |
