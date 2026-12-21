# FC-REQ-068 체크리스트

- REQ: `salt-forecast/requirements/specs/done/FC-REQ-068-honest-success.md` · 브랜치 `fix/collector-remaining` · 2026-12-21

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 일부 | 개발 트리에서 국내 5분봉 `--dry-run` 3,903봉. 운영은 머지 뒤 실행 트리가 맞춰지면 |
| 누수 | 통과 | 피처 · 라벨 변경 없음 · 누수 시험 포함 전체 통과 |
| main 대조 | 충족 | main 은 구글 10개 전부 실패를 성공으로 적는다(시험의 경계) |
| 버그 검증 | 결함 0 | 새 기준 작업은 최근 14일 모두 성공 기록이 있다 — 머지 직후 빨강이 되지 않는다 |
| 범위 밖 | 없음 | — |
| 기계 검사 | 통과 | `ruff` · `pyright` · `lint-imports` · `pytest` · `live.test.sh` 3 |
