# FC-REQ-061 체크리스트 — 규칙 IC 라이브 원장 측정

- REQ: `salt-forecast/requirements/specs/done/FC-REQ-061-rule-ic-live-ledger.md` · 브랜치 `feat/fc-061-rule-ic-live-ledger` · 2026-12-04
- 상태: **완료**
- 루트 슬라이스: `requirements/specs/done/F010-rule-ic-live-ledger-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| plan | 답함 | 소스 새것 0(서버 원장 `public.judgment_ledger` 는 이미 `ops_monitor` 가 읽는 표) · 온톨로지 0 · 피처 0 · 모델 0 · 채점 = 규칙 IC 라이브 절 · DB 계약: `forecast.rule_ic` 의 `source` 열에 `live` 를 쓴다(DDL 0 · 서버는 이 표를 안 읽는다) |
| 기여를 원재료로 다시 매김 | 충족 | 원장 220줄이 전부 `mode-decision@2` 로 매겨졌고 그 버전은 대형 체결 · 장기 심리 가중 0 — 원장 기여로 재면 늘 상수. 원재료(1시간봉 RSI · 매수 · 매도 합 · 서버 심리 점수)에 사전등록 버전 `mode-decision@1` 표를 다시 적용. 표는 `rule_items` 한 벌(`sentiment_points` · `rsi_points` · `whale_points`) |
| 실데이터 | 충족 | 실 DB `--dry-run --live-only`(지금) → 15칸 · 창 18일(11-17 ~ 12-04) 중 원장 있는 날 7 · 종목 20개 이상 3 · 단타 종목 평균 16. `rsi_h1` 단타 1일 유효 2일 IC +0.273 · 나머지 1차 넷 0일 — 전부 보류. 실제 실행(`--live-only --as-of 2026-12-04T05:30Z`) 두 번 → 두 번 다 15행(멱등) · `job_run` ok · 사전등록 `new: false`. 개발 트리 결과라 그 15행은 지움(`source = live` 남은 행 0) |
| 0일인 이유 | 확인 | 12-02 ~ 12-04 원장: 심리 70 이상 0 · 35 이하는 12-04 만 9 → 12-03 은 모두 기여 0, 대형 체결은 매도 우세만 18 · 27 · 30 · 매수 우세 0 → 모두 −8. 그날 기여가 모두 같으면 순위가 없어 빠진다 — 리포트에 그 줄을 적음. 11-21 ~ 12-01 원장 빈 날은 서버 쪽 결함(`SRV-REQ-068` 12-02 고침)이고 되살릴 수 없다 |
| 누수 | 충족 | `tests/leakage/test_rule_live_leakage.py` 2 — as_of 뒤 원장 열흘 · 봉을 더해도 IC · 창 · 빈 날 · 규칙 버전 수 같음 · as_of 뒤 결정 줄은 무시. 라벨 경계 시험(결정 + 1일 − 1초면 없음 · 정각이면 있음). `pytest tests/leakage` 55 통과 |
| 변이(사본에서 되돌림) | 충족 | 라벨 as_of 경계를 하루 늦춤 · 원장 버전으로 매김 · RSI 봉 길이 거르기 뺌 · 묵은 봉 거르기 뺌 · 사전등록 min_dates 대신 기본값 — 각각 시험 실패. as_of 뒤 원장 줄 거르기를 뺀 변이는 처음엔 살아남음(시험이 IC 만 비교) → 창 · 빈 날까지 비교하게 고쳐 실패 확인 |
| main 대조 | 충족 | main worktree 와 같은 `--as-of 2026-12-02T00:00Z` 로 `rule_ic --dry-run` → 리포트의 백테스트 부분(실행 커밋 줄 뺌)이 바이트 동일 — 점수표를 공용 함수로 뺀 리팩터가 결과를 안 바꿈. 커밋된 12-02 리포트는 사본으로 되돌림(diff 0) |
| 성능 | 충족 | 라이브 절 1.4초(원장 1쿼리 + 1시간봉 1쿼리, 원장 종목만). 전체 작업 `--dry-run --no-report --as-of 2026-12-02` main · 이 브랜치 번갈아 두 번: main 37.4 · 17.5초, 브랜치 16.8 · 16.8초(첫 main 은 캐시 전). 처음 적은 "39초대"는 재지 않은 숫자라 고쳤다 |
| 버그 검증 1회차 | 결함 0 | 바꾼 함수 소비처: `contributions` 를 쓰는 국내 규칙 IC(`@2`)는 특성화 시험 그대로 통과 · `render_report` 새 인자는 선택 · `forecast.rule_ic` 를 읽는 곳은 `latest_backtest`(meta_model) 하나 — `source = 'backtest'` 만 읽어 라이브 행이 안 섞인다 · 서버 · BFF · 프론트에 `rule_ic` 0(grep). 갈래: 첫 확인일 전(계산 안 함 문구) · 원장 없음 · 종목 모자란 날 · 기여 상수인 날 · h일 안 지남 · 봉이 묵음 — 각각 시험 또는 실데이터 |
| 실패 · 로그아웃 · 화면 | 해당 없음 | 배치 작업이라 토큰 · 화면이 없다. `forecast.rule_ic` 를 읽는 화면 · 서버 경로 0 |
| 검증 명령 | 통과 | `ruff check` · `ruff format --check`(686) · `pyright` 0 · `lint-imports` 3 kept · `pytest` 810 통과 / 1 실패(아래 범위 밖) · 새 시험 13(domain 7 · 누수 2 · 저장 1 · 리포트 3) · 기존 rule_items 7 그대로 |
| 머지 뒤 실회차 | 남음 | 예측 배치는 `~/.salt-run`(main)에서 돈다(`OPS-005`). 머지 뒤 매주 `rule_ic` 회차(156시간마다)가 리포트에 라이브 절을 붙이고 `source = live` 15행을 쓴다 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 1차 판정은 오래 보류 | 사전등록 문턱이 유효 날짜 250일이고 지금 3일 — 원장이 날마다 30종목 이상 쌓여도 단타 1일은 약 8개월, 장기 30일은 그보다 한 달 뒤 | 원장이 쌓이면 매주 회차가 판정을 바꾼다 |
| 대형 체결 원재료가 묵음 | 12-03 원장 한 줄의 `whales.newestAt` 이 11-26 — 서버가 종목마다 최근 20건을 나이 없이 읽었다 | 서버 `SRV-REQ-251`(브랜치 `fix/srv-251-whale-freshness`)이 하루 넘은 체결을 뺀다 — 머지 뒤 원장부터 |
| `test_ontology_asof` · `test_agent_tools_asof` 성능 시험 실패 | 실 DB 그래프 응답 시간(p95 200ms 문턱) — main 에서도 실패. 이 브랜치가 건드린 코드 0 | `FC-REQ-063` · `DB-REQ-136`(브랜치 `fix/fc-063-graph-neighbors-perf`)이 고침 — 마이그레이션 적용 뒤 두 시험 통과 |
