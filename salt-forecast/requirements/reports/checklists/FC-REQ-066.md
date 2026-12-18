# FC-REQ-066 체크리스트 — 판단 원장 맥 꺼진 날

- REQ: `salt-forecast/requirements/specs/done/FC-REQ-066-judgment-ledger-off-days.md` · 브랜치 `fix/ops-monitor-clean-and-redesign` · 2026-12-18
- 상태: **완료** — #296 머지 뒤 운영 확인
- 루트 슬라이스: `requirements/specs/in-progress/monitor-all-green-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 원인 | 확인 | `last` — shutdown 12-11 18:17 · reboot 12-14 08:28 KST. 코인 라이브 원장 12-12(UTC) 0행 · 12-13 행은 12-13 23:29 UTC(부팅 직후 정규 회차). `forecast.job_run` 12-12 0행 |
| 실데이터 | 충족 | 실 DB `ops_monitor --dry-run` → `healthy: true` · 17 점검. 원장 줄 `ok` · `맥 꺼진 날 1일(12-12) — 표본에서 빠짐`. 같은 데이터에 12-12 를 깨어 있던 날로 넣으면 `missing` · `최근 7일 중 1일 없음(12-12)` |
| main 대조 | 충족 | main(실행 트리 25816d24)이 11:00 에 쓴 `ops_check` = `missing` · `최근 7일 중 1일 없음(12-12)` — 이 브랜치는 같은 입력에 `ok` + 꺼짐 메모 |
| 누수 | 해당 없음 — 운영 점검 판정만 바꿈(예측 · 피처 경로 0) · `pytest tests/leakage` 통과 |
| 변이(사본에서) | 충족 | `missing = gaps`(옛 규칙)로 바꾼 사본 → 새 경계 시험 2개 실패 · 원본 복원 뒤 통과 |
| 버그 검증 1회차 | 결함 0 | 소비처 `check_daily_ledger` = `scoring/ops_monitor.py` 하나(grep). 갈래: 꺼진 날만 · 깨어 있던 빈 날 · 섞임 · 빈 날 없음 · 오늘 꺼짐(창 밖) — 표 시험 5. 새 읽기 `active_dates` — 예측 자기 표(`job_run`, 9일 약 2,200행) · `public` 직접 읽기 늘지 않음 |
| 실패 · 로그아웃 · 화면 | 해당 없음 | 배치 점검 — 토큰 · 화면 없음. 모니터 F3 줄은 `ops_check` 를 그대로 읽는다 |
| 검증 명령 | 통과 | `ruff` · `format` · `pyright` 0 · `lint-imports` 3 kept · `pytest` 전부 · `tests/leakage` |
| 머지 뒤 운영 | 충족 | 16:05 `ops/salt.sh sync` → 실행 트리 `f84174bd = origin/main` · 실행 트리에서 `ops_monitor` → `healthy: true` · `ledger:judgment_ledger ok · 맥 꺼진 날 1일(12-12) — 표본에서 빠짐` · 모니터 F3 정상 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 12-12 원장 | 지난날 원장은 다시 만들지 않는다(라이브 표본) | 닫지 않음 — 표본에서 하루 빠짐 |
