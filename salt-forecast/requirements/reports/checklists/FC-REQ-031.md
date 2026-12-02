# FC-REQ-031 체크리스트 — 이웃 함수 허브 성능

브랜치 `fix/fc-req-031-hub-neighbors-perf` · 마이그레이션 `20261202170000_forecast_neighbors_last_hop`(`DB-REQ-048`, **적용함** — `CREATE OR REPLACE FUNCTION` 둘뿐).
실 DB(관계 102,965 · 언급 79,131 · 2026-12-02). 측정은 읽기 전용 세션(`default_transaction_read_only=on`).

## 1. 원인 — `EXPLAIN (ANALYZE, BUFFERS)` `f_agent_neighbors('asset:crypto:BTC', 2, now())`

| | 바꾸기 전 | 바꾼 뒤 |
|---|---|---|
| 실행 | 381 ~ 424ms | 92 ~ 97ms(EXPLAIN 계측 포함) |
| 버퍼 | shared 37,016 hit + 2,357 read | shared 25,584 hit |
| 걸음(`walk`) | 반복 3회 · 관계 탐색 2,294점 × 2(45ms) | 반복 1회 · 시작점 1점(4ms) — 마지막 홉은 펼침이 낸다 |
| "어디서 왔나" 조인 | 펼침 LATERAL **안**의 Hash Join — `CTE Scan on first f (rows=2346 loops=2292)` = 541만 행 훑기(약 300ms) | 펼침을 `step` 으로 모은 뒤 Hash Join **1회**(5,021 × 2,346) |
| 관계 표 접근 | 기본 키 · `relation_object_idx` 인덱스(그대로) | 같음 — 인덱스 문제가 아니었다 |

원인 한 줄: CTE 행 추정(`rows=200`)이 틀려 플래너가 점 집합 조인을 앞 홉 점 반복 안쪽에 두었다 → 점 수² . 점 수 = 시작 종목의 30일 언급 문서 수라 언급이 쌓일수록 제곱으로 느려졌다.
`f_neighbors` 는 같은 모양(언급 필터 없음) — 허브 2홉 440ms · 3홉 p95 2.3초로 같이 깨져 있었다.

## 2. 결과 같음 — `performance.md` §5

시작점 40(언급 상위 허브 5 · 무작위 종목 25 · 업종 · 회사 · 기관 8 · 시장 허브 2, 시드 31) × 깊이 0 · 1 · 2 · 3 × as-of 둘(지금 · 2026-11-20) = 함수마다 320회. 행 정렬 뒤 비교 · SHA-256.

| 비교 | 호출 | 행 | 다른 호출 | 해시(앞 16) |
|---|---|---|---|---|
| 옛 본문 vs 새 본문(적용 전, 임시 SQL) `f_agent_neighbors` | 320 | 33,387 | **0** | `368a8713e9c022d5` = 같음 |
| 옛 본문 vs 새 본문(적용 전) `f_neighbors` | 320 | 198,775 | **0** | `e3105183bd059363` = 같음 |
| 옛 본문 vs **적용 뒤 실제 함수** `f_agent_neighbors` | 320 | 33,387 | **0** | `368a8713e9c022d5` = 같음 |
| 옛 본문 vs **적용 뒤 실제 함수** `f_neighbors` | 320 | 198,775 | **0** | `e3105183bd059363` = 같음 |

- 적용 전 실제 함수 본문 = 마이그레이션 `20261118200000` · `20261118200100` 본문(`pg_proc.prosrc` 대조 diff 0) — 옛 본문 임시 SQL 이 운영 함수와 같은 것을 먼저 확인
- 옛 본문 임시 SQL 의 허브별 시간 = 실제 함수와 같음(BTC 280 vs 282ms) — 측정 경로가 같다

## 3. 시간 — 실제 함수, 바꾸기 전 · 뒤(같은 시작점 · 워밍업 1회 뒤)

| 경우 | 표본 | 전 p50 | 전 p95 | 뒤 p50 | 뒤 p95 |
|---|---|---|---|---|---|
| `f_agent_neighbors` 허브 5 · 2홉 | 25 | 51.3ms | **291.1ms** | 27.5ms | **81.9ms** |
| `f_agent_neighbors` 허브 아님 5 · 2홉 | 25 | 1.0ms | 1.6ms | 0.8ms | 1.3ms |
| `f_agent_neighbors` 허브 아님 5 · 3홉 | 25 | 1.6ms | 30.5ms | 1.7ms | 24.3ms |
| `f_agent_neighbors` 허브 5 · 3홉 | 20 | 274.1ms | 495.5ms | 122.4ms | 184.4ms |
| `f_neighbors` 허브 5 · 2홉 | 25 | 111.5ms | 454.0ms | 34.8ms | 82.6ms |
| `f_neighbors` 허브 아님 5 · 2홉 | 25 | 0.5ms | 1.0ms | 0.4ms | 0.7ms |
| `f_neighbors` 허브 아님 5 · 3홉 | 25 | 1.0ms | 29.5ms | 1.0ms | 18.2ms |
| `f_neighbors` 허브 5 · 3홉 | 20 | 886.0ms | 2,251.1ms | 181.5ms | 295.0ms |

허브별 p50(2홉, 5회): `f_agent_neighbors` 삼성전자 94 → 44 · 비트코인 282 → 76 · SK하이닉스 32 → 17 · 현대차 49 → 27 · 이더리움 48 → 24ms.
버린 안: 같이 언급(`shared`)을 문서마다 기본 키로 찾게 강제(`OFFSET 0`) — 허브마다 20ms 느려 되돌렸다(해시 조인이 지금 규모에선 낫다).

## 4. 검증

| 항목 | 결과 |
|---|---|
| 허브 시험 `test_neighbors_on_hub_assets_stay_fast`(두 함수로 넓힘) | 적용 전 실패(BTC 265ms) → 적용 뒤 3회 연속 통과(`test_agent_tools_asof.py` + `test_ontology_asof.py` 9/9 × 3) |
| ruff · format · pyright · lint-imports · 누수 · pytest 전체 | §5 |
| 서버 계약 | 시그니처 · 열 같음 — `PrismaAgentToolReader` 변경 0 |

## 5. 영역 검증 전체

| 명령 | 결과 |
|---|---|
| `uv run ruff check .` · `ruff format --check .` | 통과 · 469 파일 |
| `uv run pyright` | 0 errors(작업 트리 `uv sync --all-groups` 뒤 — 기본 sync 만이면 `nlp` 그룹 없음으로 기존 7건, 이 변경과 무관) |
| `uv run lint-imports` | 3 kept · 0 broken |
| `uv run pytest tests/leakage` | 53 통과 |
| `uv run pytest`(실 DB) | 780 passed |
| `--dry-run` | 해당 없음 — 바꾼 작업 0(SQL 함수 · 시험만) |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 남은 비용은 시작 종목의 30일 언급 문서 수에 선형(비트코인 2,292 문서 · 76ms) | 문서마다 관계를 한 번 읽는 것은 결과에 필요하다 — 더 줄이려면 미리 모은 표(요청 시 집계 금지 규칙과 같은 방향) | 허브 2홉이 다시 150ms 를 넘을 때(시험이 200ms 에서 깬다) |
| 같이 언급(`shared`)이 언급 표 전체를 해시(지금 15ms) — 언급 총량에 선형 | 문서별 탐색 강제는 지금 더 느렸다(§3) | 언급이 지금의 몇 배가 될 때 다시 잰다 |
| 서버 에이전트 측정 경로 실호출 | 에이전트는 꺼져 있다(`FC-REQ-023` 켜지 않음) · 함수 결과가 같음을 대조로 닫았다 | 에이전트를 다시 켤 때 |
