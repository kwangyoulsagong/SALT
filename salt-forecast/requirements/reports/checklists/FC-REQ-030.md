# FC-REQ-030 체크리스트 — 라이브 원장 늦은 봉 · 소스 부분 실패 · 바이낸스 현물 대상

브랜치 `fix/fc-req-030-ledger-pending-bar`(2026-12-02). DB 쓰기 0 — 시험 픽스처(테스트 소스 이름, 끝에 지움)만.

| 항목 | 확인 | 결과 |
|---|---|---|
| FR-1 늦은 봉 미룸 | `outcome_rows` — 없는 종목이 as_of 까지의 봉으로 t+7 에 닿지 않았으면 그 목표 멈춤 · 뒤 봉이 as_of 안에 있을 때만 `missing_bar` | pass |
| FR-2 경계 표 | `tests/scoring/test_target_weight_live.py` 새 7(ETH 늦음 · BTC 늦음 · 진짜 구멍 · 뒤 봉이 as_of 뒤에만 · 정상 · 앞주 미정 → 뒷주 0 · 늦게 들어온 뒤 = 처음부터) · 기존 7 그대로 | pass |
| FR-2 변이 | 판정 줄을 `if False:` 로(scratchpad 사본에서 되돌림) → 새 시험 5 실패(정상 · 구멍 둘만 통과 — 기대대로) | pass |
| FR-1 실데이터 | `target_weight_live --dry-run`(지금) → 아직 `LedgerMismatch`(11-23 주 저장값 `missing_bar` 5행 — 사용자 삭제 전이라 기대대로) · `--as-of 2026-11-29T12:00Z` → 통과(새 0) | pass |
| FR-1 삭제 모의 | 읽기 전용 스크립트 — 저장 결과에서 11-23 5행을 뺀 채 대조 → 통과 · 새 결과 5행 전부 `late`(11-23 주) · 새 비중 5행(11-30 리밸런스 — 12-01 부터 멈춰 못 쓴 것) | pass |
| FR-3 판정 | `tests/domain/test_source_status.py` 경계 9(할 일 없음 · 깨끗 · 하나 실패 · 하나만 성공 · 전부 실패 · 키 없음 · 문구 10개 상한 · 음수 거절) | pass |
| FR-3 · 4 저장 | `tests/store/test_source_status_store.py`(실 Postgres) — 부분 실패 → 성공 시각 + 메모 · 깨끗 → 메모 NULL · 전체 실패 → 성공 시각 그대로 | pass |
| FR-3 다섯 곳 | `ingest_market` · `ingest_search`(401/403 = 전체 실패) · `ingest_prices` · `events`(시도 수 셈) · `backfill_whale`. `news` 는 이미 "RSS 전부 실패일 때만"(네이버는 보조) — 판정 그대로, 성공 회차 메모만 새 규칙으로 남음 | pass |
| FR-5 현물 대상 | 픽스처 시험(녹화 응답 2026-12-02, 필요한 칸만): 현물 {BTC, ETH, XRP} — ETHBTC · BTCUSDC · BCCUSDT(BREAK) 제외 · 선물 ∩ 현물에 AKT · BSV · ARX 0 · 요청에 `symbolStatus=TRADING` | pass |
| FR-5 실측 | `ingest_market --dry-run --only binance` — 대상 234 · 현물 189(45 제외) · **실패 0**(전엔 매일 spot 44) · 118,047행(세기만) · 132초 | pass |
| FR-6 문서 | `security-sources.md` 데이터랩 상태 · 바이낸스 현물 행 · `data-pipeline.md` §3 — 규칙 문서 200줄 안 | pass |
| 검증 명령 | `ruff check` 통과 · `ruff format --check` 472 · `pyright` 0(`--group nlp` 동기화 뒤 — 작업 트리에 nlp 그룹이 없으면 torch 7건) · `lint-imports` 3 kept · `pytest` 797 통과 / 1 실패(아래) · `tests/leakage` 53 통과 | pass |
| done 전 검사 | `node scripts/check-done.mjs` 통과 | pass |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| **원장 5행 삭제(사용자 손)** | 이 REQ 는 DB 를 쓰지 않는다(사용자 결정). 지우기 전엔 `target_weight_live` 가 계속 `LedgerMismatch` | 사용자가 아래 SQL 실행 → 다음 매일 배치 |
| **`kis_hourly` 죽은 행(사용자 손)** | 11-16 커밋 안 된 시제품이 남긴 `source_status` 행 — 쓰는 코드 0, 수집 모니터 F2 에 "26시간 넘음"으로 잡힘 | 사용자가 아래 SQL 실행 |
| 머지 뒤 실회차 | 예측 배치는 `~/.salt-run`(main) 에서 돈다(`OPS-005`) — 이 브랜치 코드는 머지 전엔 안 돈다 | 머지 + 다음 매일 배치: `target_weight_live` ok · `binance` `last_success_at` 찍힘 · `last_error` NULL |
| `naver_datalab` 행 `last_success_at` NULL | 수집이 꺼져 있다(`FC-REQ-017` FR-6) — 판정 규칙을 고쳐도 돌지 않으니 그대로. 모니터 F2 "성공 기록 없음"에 계속 나온다 | 수집을 다시 켜거나 행을 지울 때(사용자 결정 — 아래 SQL 선택) |
| `test_neighbors_on_hub_assets_stay_fast` 실패 | 실 DB 성능 시험 — `f_agent_neighbors(asset:crypto:BTC, 2홉)` 290ms > 200ms. 이 브랜치가 건드린 코드 0(SQL 함수 · 에이전트 도구 무변경) — 언급 간선이 늘어난 데이터 성장 | `FC-REQ-023` 후속(별도 브랜치) |
| 진짜 구멍이 나중에 메워지는 경우 | 뒤 봉이 있는 상태에서 `missing_bar` 를 쓴 뒤 그 봉이 백필되면 여전히 대조가 갈린다. 업비트 증분은 종목마다 마지막 봉부터 이어 받아 가운데 구멍이 생기지 않는다(`ingest_prices.resume_start`) — 실제로 난 적 0 | 생기면 그때 |

### 사용자가 실행할 SQL

```sql
-- 1) 잘못 박힌 원장 5행 (12-01 08:34 KST 실행이 쓴 missing_bar — 불변은 UPDATE 트리거만, DELETE 는 된다)
BEGIN;
DELETE FROM forecast.target_weight_live_outcome
 WHERE prereg_key = 'target-weight@2' AND universe = 'core'
   AND rebalance_at = '2026-11-23 00:00:00+00' AND status = 'missing_bar';
-- 기대: DELETE 5
COMMIT;

-- 2) 죽은 원천 행
DELETE FROM forecast.source_status WHERE source = 'kis_hourly';
-- 기대: DELETE 1

-- (선택) 수집을 끈 데이터랩 행 — 모니터 F2 에서 빼려면
-- DELETE FROM forecast.source_status WHERE source = 'naver_datalab';
```

## 2026-12-02 사용자 승인 뒤 DB 정리 · 실회차

| 항목 | 결과 | 근거 |
|---|---|---|
| 지우기 전 백업 | 6행 | `salt-forecast/reports/ledger-fix-2026-12-02-target-weight-outcome.csv`(5) · `…-source-status-kis-hourly.csv`(1) |
| 삭제 | 충족 | 사용자 "다해줘" — outcome 11-23 `missing_bar` 5행 · `source_status` kis_hourly 1행. 뒤 조회 0 · 0 |
| `target_weight_live` 실회차(실행 트리 · 옛 코드) | 통과 | rows 15 — 11-23 결과 5행 `late`(0.1 → −0.00661 … 0.5 → −0.03347, 읽기 전용 재계산과 같음) · 11-30 비중 5행. 이 브랜치의 가드는 같은 일이 다시 박히지 않게 하는 몫 |
