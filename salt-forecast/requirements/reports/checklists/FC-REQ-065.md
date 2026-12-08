# FC-REQ-065 체크리스트 — 목표 비중 매시 기록

- REQ: `salt-forecast/requirements/specs/done/FC-REQ-065-target-weight-hourly.md` · 브랜치 `fix/collect-findings-1208` · 2026-12-08
- 상태: **완료**(머지 뒤 첫 월요일 확인 1건 남음 — 마지막 행)
- 루트 슬라이스: `requirements/specs/done/OPS-collect-findings-1208-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 원인 | 확인 | `target_weight_live_weight` 리밸런스별 가장 이른 기록: 11-23 → 11-24 09:21 · 11-30 → 12-02 16:32 · 12-07 → 12-08 09:42 KST. `job_run` 매일 배치 12-07 08:31(봉 마감 09:00 전) · 12-08 09:33(맥 기상 08:27 — `pmset -g log` 18:00 ~ 08:00 DarkWake 만) |
| 실데이터 | 충족 | 실 DB 일봉으로 `weight_rows(live_panel(…, as_of), as_of)` — as_of 12-06 23:59 UTC 최신 리밸런스 11-30 · 12-07 00:02 · 00:05 UTC 는 12-07. 게이트 `due --weekly-weights` 지금 → "건너뜀"(12-07 기록 있음, 종료 코드 1). `target_weight_live --dry-run` 새 비중 0 · 결과 0 · `ingest_prices --days 3 --dry-run`(BTC · ETH) 완료 |
| main 대조 | 충족 | main worktree(별도 `git worktree`)에서 같은 게이트 → `unrecognized arguments: --weekly-weights` · main `live.sh` 에 `target_weight_live` 0줄 — 매시 경로에 비중 쓰기가 없다 |
| 누수 | 해당 없음 — 기록 시각만 앞당김(비중 계산 · as-of 경로 그대로, 봉 마감 뒤에만 쓴다) · `pytest tests/leakage` 통과 |
| 변이(사본에서) | 충족 | scratchpad 사본에서 판정을 셋으로 바꿈 — 라이브 시작 경계 없음 · 마감 뒤엔 안 씀 · 늘 거짓 → 각각 시험 실패 |
| 버그 검증 1회차 | 결함 0 | 소비처: `weekly_weights_due` = `due.py` 하나 · `weekly_recorded` 는 운영 점검과 같은 읽기. 갈래: 마감 전 · 뒤 · 이미 있음 · 마감 24h 뒤 · 라이브 전 — 표 시험. 락: 매일 배치와 겹치면 `target_weight_live` · `ingest_prices` 락이 한쪽을 건너뛰게 하고(이름 같음) 다음 시간에 다시 판정. 매시 비용: 판정 쿼리 한 번(원장 표 리밸런스별 최소 — 수십 행) |
| 버그 검증 2회차 | 결함 1 → 고침 | 1회차는 비중 블록을 `short_direction live` **앞**에 넣었다 — 단타 예측은 정각 뒤 15분 안에 써야 해서(`written_in_time`) 월요일 회차가 일봉 증분 48초 + 비중 2.4초만큼 밀린다. 블록을 재생(`replay`) 뒤 · `live 끝` 앞으로 옮김. 남는 결합: `short_direction live` 가 실패하면 스크립트가 `exit 1` 로 블록 전에 끝나 그 시간엔 비중을 안 쓴다 — 다음 시간에 다시 판정(기존 종료 규칙 그대로 둠) |
| 실데이터 2회차(실제 실행) | 충족 | 개발 트리 실제 실행 — `ingest_prices --days 3` 609행 · 48초 · `target_weight_live` 요약 5행 · 2.4초, 비중 행 50 → 50(멱등 · 12-07 주 이미 있음). 옮긴 블록을 `live.sh` 에서 잘라 zsh 로 실행 → 게이트 "건너뜀" · rc 0 |
| 실패 · 로그아웃 · 화면 | 해당 없음 | 배치 작업 — 토큰 · 화면 없음. 서버 `v_target_weight_live` 계약 그대로 |
| 검증 명령 | 통과 | `ruff` · `format` · `pyright` 0 · `lint-imports` 3 kept · `pytest` 전부 · 새 시험 5 · `zsh -n ops/live.sh` |
| 머지 뒤 첫 월요일 | 남음 | 12-14 09:02 KST 이후 첫 깨어 있는 매시 회차가 12-14 리밸런스를 쓰는지 — `ops_check` `ledger:target_weight_live` ok |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 늦게 쓴 세 주 | 불변 원장 — 고치지 않는다 | 닫지 않음(성적 제외 그대로) |
