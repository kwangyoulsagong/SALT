# FC-REQ-062 체크리스트 — 거래 유의 · 주의 라이브 통계

- REQ: `salt-forecast/requirements/specs/done/FC-REQ-062-market-warning-live-stats.md` · 브랜치 `feat/fc-062-market-warning-live-stats` · 2026-12-07
- 상태: **완료**
- 루트 슬라이스: `requirements/specs/done/F010-market-warning-live-stats-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| plan | 답함 | 소스 새것 0(스냅샷 `forecast.market_warning_snapshot` · 업비트 일봉 `price_bar` 둘 다 이미 있음) · 온톨로지 0 · 피처 0 · 모델 0 · 채점 = 사전등록 `market-warning@1` [live] 통계 · DB 계약 0(DDL 0 · 뷰 0 — 결과는 리포트, 쓰기는 사전등록 한 행 · `job_run`) |
| 기존 코드 먼저 | 확인 | 사전등록 등록은 `jobs/target_weight.register_prereg`, 봉 읽기는 `store/prices.load_ohlcv_window`, 리포트 이름은 `calendar.report_day` 를 그대로 씀. 부트스트랩은 `domain/ic.block_bootstrap_mean` 이 순서열 평균이라 "같은 날 사건을 한 덩어리로 · 사건 가중 평균"을 못 해 `date_block_ci` 를 새로 둠 |
| 등록 그대로 | 충족 | 사건 · 7일 재켜짐 · 1 · 7일 · 동일가중 · 블록 7일 · 2000회 · seed 20260930 · 사건 30 · 첫 확인일 11-25 — `test_constants_match_preregistration` 이 TOML 과 코드 상수를 대조. TOML 은 `f368464` 뒤 무변경(sha256 `a1234d15544b…` 같음) |
| 등록이 정하지 않은 것 | 결과 전 결정 | 전날 = 직전 스냅샷 36시간 안 · 진입 = 본 뒤 첫 일봉 · 안 닫힘 vs 봉 없음 · 부트스트랩 날 = 진입 일봉 — 스펙 표와 `domain/market_warning.py` 머리글에 이유와 함께 |
| 실데이터 | 충족 | 실 DB `--dry-run --as-of 2026-11-24T23:00Z` → `looked: false`(첫 확인일 전 · 계산 0) · `--as-of 2026-11-30T00:00Z` 두 번 → 출력 md5 같음(`077d5d7b…`) · 스냅샷 18회 · 사건 163. 지금으로 실제 실행 한 번 → `job_run` ok · 240행 · 1.17초 · 사전등록 1행(`new`) · 리포트 1개. 개발 트리 결과라 리포트 · `job_run` · 사전등록 행은 지움(남은 행 0) — 운영 결과는 머지 뒤 `~/.salt-run` 매일 회차 |
| 첫 측정 숫자(개발 트리) | 기록 | 스냅샷 23회(11-16 01:07 ~ 12-06 23:29 UTC · 36시간 넘는 구멍 3) · 켜짐 240 · 구멍 뒤 뺌 72 · 7일 안 재켜짐 뺌 36. 사건 30 이상인 칸: 거래량 급등 1일 104건 −1.03% [−1.45, −0.80] · 7일 84건 −5.68% [−7.02, −2.56] · 입금량 급등 1일 39건 −0.62% [−1.37, −0.09] · 7일 33건 −3.97% [−5.68, −3.97] — 넷 다 CI 상한 < 0. 나머지 여덟 칸(투자유의 5 · 가격 급등락 8 · 가격 차이 4 · 소수 계정 3)은 보류. 진입 일봉이 6~7일뿐이라 CI 가 거칠다(7일 칸 상한 = 평균) |
| 누수 | 충족 | `tests/leakage/test_market_warning_leakage.py` — as_of 뒤 스냅샷 20일 · 봉을 더해도 통계 · 창 · 구멍 · 마지막 봉 · 사건 수가 같음. `pytest tests/leakage` 56 통과 |
| 변이(사본에서 되돌림) | 충족 | 7일 재켜짐 거르기 뺌 · 36시간 구멍 거르기 뺌 · 진입을 본 시각 "이전" 봉으로 · 안 닫힘을 as_of 로 판정 · 봉 as_of 자르기 뺌 — 다섯 다 시험 실패(scratchpad 사본 + `PYTHONPATH`) |
| main 대조 | 충족 | main worktree 와 나란히 `ingest_market --dry-run --only upbit_warning` → 둘 다 304행 · `tests/ingest/test_upbit_market_warning.py` 둘 다 2 통과(스냅샷 쓰기 모듈에 읽기 함수만 더함). main 엔 `market_warning` 작업이 없다(`No module`) |
| 버그 검증 1회차 | 결함 3 → 고침 | (1) 끝 봉이 아직 안 들어온 것(업비트 일봉이 12-03 에서 멈춤 — 아래 범위 밖)을 "봉 없음 47"로 셈 → 시장 격자 기준으로 안 닫힘 · 봉 없음을 가름 (2) 부트스트랩 날을 `seen_at // 1일` 로 매겨 UTC 자정 앞뒤 회차(23:47 · 00:10)가 한 날로 겹침 → 진입 일봉으로 (3) 시험 기대값 오류(`[꺼짐, 켜짐, 꺼짐, 켜짐]` 은 1건) |
| 버그 검증 2회차 | 결함 0 | 바꾼 모듈 소비처: `store/market_warning.py` 를 쓰는 `ingest/upbit.py` · `jobs/ingest_market.py` 는 쓰기 함수 그대로(위 main 대조). 서버가 읽는 `v_market_warning`(coach `PrismaForecastReader` · market `PrismaForecastMoveReader`)은 DDL 0 이라 그대로. 갈래: 첫 확인일 전 · 스냅샷 0 · 보류 · 충분 · 안 닫힘 · 봉 없음 · 구멍 · 재켜짐 · 새 상장 · 투자유의 — 각각 시험 또는 실데이터 |
| 실패 · 로그아웃 · 화면 | 해당 없음 | 배치 작업이라 토큰 · 화면이 없다. 결과는 리포트 파일뿐이고 서버 · BFF · 프론트가 읽는 새 경로 0 |
| 성능 | 충족 | 실제 실행 1.17초(스냅샷 1쿼리 · 일봉 창 1쿼리 — 첫 스냅샷 하루 전부터). `load_snapshots` `EXPLAIN (ANALYZE, BUFFERS)`: Seq Scan 6,932행 → Sort(quicksort 762kB) · 실행 21ms · 버퍼 읽기 58 — as_of 까지 전부 읽는 게 목적이라 순차 스캔이 맞다. 하루 약 300행이라 1년 11만 행 |
| 검증 명령 | 통과 | `ruff check` · `ruff format --check`(718) · `pyright` 0 · `lint-imports` 3 kept · `pytest` 832 통과 · 새 시험 21(domain 16 · 누수 1 · 저장 1 · 리포트 3) · `zsh -n ops/daily.sh` |
| 일봉 멈춤 고친 뒤 다시 잼 | 기록 | 일봉이 1시간봉과 같은 락에 막혀 12-03 봉에서 멈춘 결함을 같은 브랜치 `FC-REQ-064` 로 고치고 일봉을 12-07 봉까지 채운 뒤 `--dry-run`: 거래량 급등 1일 151건 −0.76% [−1.37, −0.59] · 7일 104건 −5.26% [−6.24, −3.08] · 입금량 급등 1일 66건 −0.29% [−1.44, −0.12] · 7일 39건 −3.49% [−6.75, −2.78] — 넷 다 음 그대로, 여덟 칸 보류 그대로 · 봉 없음 0 |
| 머지 뒤 실회차 | 남음 | 예측 배치는 `~/.salt-run`(main)에서 돈다(`OPS-005`). 머지 뒤 매일 `daily.sh` 끝 단계가 리포트를 쓰고 사전등록 행을 처음 한 번 넣는다 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 09-30 ~ 11-15 스냅샷 없음 | DB 에 11-16 부터만 있다 — 되살릴 수 없다(원천이 지금 상태만 준다) | 닫히지 않음 — 리포트에 적는다 |
| 사건 30 미만 여덟 칸 | 등록대로 보류 | 스냅샷이 쌓이면 매일 회차가 바꾼다 |
