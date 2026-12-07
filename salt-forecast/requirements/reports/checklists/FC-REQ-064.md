# FC-REQ-064 체크리스트 — 업비트 봉 길이별 작업 이름

- REQ: `salt-forecast/requirements/specs/done/FC-REQ-064-upbit-interval-lock.md` · 브랜치 `feat/fc-062-market-warning-live-stats`(사용자 결정 — 같은 브랜치) · 2026-12-07
- 상태: **완료**
- 루트 슬라이스: `requirements/specs/done/F010-market-warning-live-stats-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 원인 | 확인 | `salt-forecast-daily.log` 12-04T22:04Z · 12-06T19:52Z `ingest_prices` "이미 실행 중 — 건너뜀" · `job_run` 일봉 마지막 12-04 08:28 KST · `price_bar` 업비트 일봉 마지막 12-03 00:00 UTC. 1시간봉만 `JOB` 그대로였다(5분봉은 `_5m`) |
| 같은 원인 다른 곳 | 고침 | `job_run` 이름이 운영 점검(`ops_health`)의 기대값이라 1시간봉 성공이 일봉 점검을 채웠다 · `mark_attempts(SOURCE)` 를 세 봉 길이가 같이 써 `source_status('upbit')` 도 가려졌다 — 둘 다 봉 길이별로. 다른 작업의 `--interval` 같은 이름 공유는 grep 으로 0(`ingest_prices` 하나) |
| 실데이터 | 충족 | main worktree 와 이 브랜치에서 같은 실험 나란히: 1시간봉 `--dry-run` 을 띄운 4초 뒤 일봉 `--dry-run --symbols KRW-BTC,KRW-ETH` → main "이미 실행 중 — 건너뜀" · 브랜치 "완료 12행". 일봉 실제 실행(일봉 경로는 main 과 코드 같음 · upsert 멱등) → 1,819행 · 304종목 실패 0 · 일봉 12-04 ~ 12-07 채움 · `source_status('upbit')` 09:51 KST |
| 버그 검증 2회차 | 결함 0 | 1회차엔 dry-run 만이라 `source_status` 쓰기를 안 봤다 → 실제 실행: 1시간봉 `--days 0.25` 1,485행 · 41초 · 5분봉 `--days 0.05` 3,195행 · 38초 → `job_run` `ingest_prices_1h` · `ingest_prices_5m` ok · `source_status` 에 `upbit_1h` · `upbit_5m` 새 줄(일봉 `upbit` 와 따로). `ops_monitor --dry-run` → `ingest_prices` · `ingest_prices_1h` 경고 0(남은 경고 둘 — 목표 비중 이번 주 대기 · 판단 원장 11-30 · 12-01 없음 — 은 이 변경 전부터). `close_interrupted` 도 이름으로 걸러 이제 봉 길이별로 정리한다 |
| 누수 | 해당 없음 — 수집 작업 이름만 바꿈(as-of · 피처 경로 0) · `pytest tests/leakage` 56 통과 |
| main 대조 | 충족 | 위 실데이터 행(main worktree 와 나란히 같은 실험 — main 재현 · 브랜치 수정) |
| 변이(사본에서 되돌림) | 충족 | `names` 를 옛 규칙(5분봉만 따로 · 상태 키 하나)으로 되돌린 사본 → 시험 4 실패 |
| 버그 검증 1회차 | 결함 0 | 소비처: `job_run` 이름 `ingest_prices` 를 읽는 곳 = `ops_health` 하나(grep) · 수집 모니터는 `ops_check` 결과와 `source_status` 전체 목록만(`ops/collect-monitor/sql/opscheck.sql` · `f2.sql`) · 서버 `source_status` 읽기 0. 갈래: 일봉 · 1시간봉 · 5분봉 이름 · 상태 키 표 시험, 운영 점검 dry-run 에 `ingest_prices_1h` 줄(머지 전이라 `never` — 아래) |
| 실패 · 로그아웃 · 화면 | 해당 없음 | 배치 작업 — 토큰 · 화면 없음 |
| 검증 명령 | 통과 | `ruff` · `format`(721) · `pyright` 0 · `lint-imports` 3 kept · `pytest` 837 · 새 시험 5 · `zsh -n ops/live.sh` |
| 머지 뒤 실회차 | 남음 | 운영 점검의 `ingest_prices_1h` 는 머지 전까지 `never` — 머지 뒤 `~/.salt-run` 의 `live.sh` 첫 회차가 채운다. `source_status` 에 `upbit_1h` · `upbit_5m` 줄이 새로 생긴다 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 오늘 08:31 일일 배치의 코인 예측 · 변동성 등 | 묵은 일봉(12-03)으로 돌았다 | 다음 일일 회차(20시간 게이트 뒤)가 채운 일봉으로 다시 돈다 |
