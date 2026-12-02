# FC-REQ-008 체크리스트 — 규칙 항목별 IC (F010 슬라이스 1)

| FR | 구현 | 확인 |
|---|---|---|
| FR-1 사전등록 | `preregistration/2026-09-27-rule-ic.toml`(커밋 `836018b`, 결과 전) · `store/rule_ic.register` · `jobs/rule_ic` | DB 1행 — 원문 sha256 `839ceab1…` = 커밋 파일. 재실행 `new: False`. 같은 키 다른 내용 → `PreregistrationConflict`. UPDATE 트리거 |
| FR-2 공포탐욕 | `ingest/fear_greed.py` · `ingest_market --only fear_greed` | 3,157점(2018-02-01~). 테스트: 공개 +1시간 · 0 유지 · 범위 밖 버림. as_of 2026-06-30 드라이런 3,067점(미래 버림) |
| FR-3 대형 체결 1년 | `ingest/binance_dumps.py` · `domain/flow.py` · `jobs/backfill_whale.py` | 30종목 × 365일 → 32,232점, **실패 0**, 25분(1,503초). 하루 BTC 파일 파싱 0.05초. 테스트: 문턱 · 방향 · 체크섬 불일치 실패 · 404 = 없음 · 헤더 줄 |
| FR-4 테이커 비율 | `ingest/binance.spot_daily` → `SpotDay` | BTC 3,328점(2017-08-17~). 바이낸스 현물 183종목 247,834봉. 테스트: 비율 0.6 · 거래량 0 이면 없음 |
| FR-5 규칙 재현 | `domain/rule_items.py` | 서버 특성화 값: RSI 계단 상승 93 · 지그재그 50 · 심리 중립 59 · 공포탐욕 10 → 44 · 0 무시 · 24h 경계 초과만 · 고래 1.2배 초과만 · 둘 다 0 은 0 · 재료 없음 NaN |
| FR-6 라벨 | `domain/labels.py` | 테스트: 같은 날 둘 다 → 하단 · 수직 · 끝 h일 라벨 없음. 클래스 비율 +1/0/−1 = 1일 8/62/31% · 7일 11/58/31% · 30일 13/50/37% — **20~60% 밖**(범위 밖 표) |
| FR-7 IC · CI · 판정 | `domain/ic.py` · `scoring/rule_ic.py` | 테스트: 동점 평균 순위 · 얇은 날 제외 · 시드 고정 재현 · 판정 5종. 결과 아래 |
| FR-8 저장 · 리포트 | `store/rule_ic.save_results` · `reports/rule-ic-rule-ic-1-2026-09-27.md` | `rule_ic` 297행(99 × 국면 3). 재실행 멱등(297 → 297). 주 1회 `ops/daily.sh`(월) |

## 1차 판정 (as_of 2026-09-27, 2018-01 ~, 날짜당 평균 95종목, 실행 커밋 `a41e4fd`)

| 항목 | 모드 · 지평 | 날짜 | IC | 95% CI | 판정 |
|---|---|---|---|---|---|
| change24h | 단타 1일 | 3,015 | −0.038 | [−0.044, −0.031] | 반대 |
| sentiment | 단타 1일 | 2,282 | −0.009 | [−0.017, −0.001] | 반대 |
| whale_flow | 단타 1일 | 364 | −0.012 | [−0.035, +0.011] | 가중 0 |
| total_score | 단타 1일 | 3,047 | −0.018 | [−0.024, −0.011] | 반대 |
| change24h | 장기 30일 | 2,986 | +0.017 | [+0.011, +0.025] | 유지 |
| sentiment | 장기 30일 | 2,254 | −0.008 | [−0.018, +0.006] | 가중 0 |
| rsi_d1 | 장기 30일 | 3,004 | +0.022 | [+0.006, +0.038] | 유지 |
| whale_flow | 장기 30일 | 335 | −0.027 | [−0.054, +0.006] | 가중 0 |
| total_score | 장기 30일 | 3,018 | +0.015 | [+0.002, +0.030] | 유지 |
| fear_greed | 시장 30일(시계열) | 3,128 | +0.073 | [−0.112, +0.238] | 가중 0 |

탐색에서 눈에 띈 것(판정에 쓰지 않는다): `mom_28d` 전 지평 음수(−0.03 ~ −0.04, CI 0 밖) — 단기 반전. `funding_7d` 1일 +0.022(기대 음 → "반대").
`whale_net_7d` 는 표본이 거의 없다 — 작은 종목은 7일 동안 3.5만 달러 이상 체결이 0건이라 비율이 정의되지 않는다(고정 금액 문턱의 한계).

## 검증

| 명령 | 결과 |
|---|---|
| `uv run ruff check . && uv run ruff format --check .` | pass |
| `uv run pyright` | 0 errors |
| `uv run lint-imports` | 3 kept, 0 broken |
| `uv run pytest -q` | 98 passed · 1 skipped |
| `uv run pytest tests/leakage -q` | 15 passed — 새 `test_rule_ic_leakage`: 미래 40행을 붙여도 과거 120행의 항목 기여 · σ 동일 |
| 드라이런 as_of 2026-06-30 | `rule_ic` 297행 28초 · `backfill_whale` 90점 3초 · `ingest_market --only fear_greed` 3,067점 |
| 성능 | `rule_ic` 27~48초 · 피크 560MB(예산 5분 · 2GB) · 업비트 백필 2017~ 326초 · 바이낸스 · 공포탐욕 421초 |

## 만들다 잡은 것

- **사전등록 저장 실패(TOML date → JSON)** · **`rule_ic.mode` CHECK 에 도전자 `any` 누락** — 첫 실제 실행 둘이 등록 · 저장에서 멈췄다. 1차 결과를 계산하기 전이었다
- 누수 테스트를 처음엔 같은 시드로 길이만 다르게 만들었는데 거래량 난수가 달라져 **우연히** 통과했다(문턱 기여라 0 이 같았다). 앞 행을 잘라 쓰는 방식으로 고쳤다

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 라이브 원장 IC | 원장 시작 2026-09-27 · 사전등록 첫 확인일 | 2026-11-23 |
| 생존 편향 | 상장폐지 종목 일봉 없음 — IC 가 위로 치우칠 수 있다 | 상폐 백필 슬라이스 |
| 삼중 장벽 재설정 | +1 클래스 8~13% | 슬라이스 2 |
| BY-FDR · DSR | 탐색 99조합 × 국면 3 | 슬라이스 4 |
| 문턱 재추정 | 사전등록 밖 | `rule-ic@2`(라이브 IC 뒤) |

## FR-9 — 재현 v2 (2026-09-29)

`contributions(version="mode-decision@2")` — 서버 특성화 값(+5% 단타 −12 · 장기 −6, −5% 단타 +10 · 장기 +6, 장기 심리 0, 단타 공포 +4, 고래 0 · 결측 NaN 유지), 모르는 버전은 예외. pytest 100 passed · 1 skipped · ruff · pyright 0.

## 2026-10-29 REQ 전수 조사

- 문서 정정: BY-FDR · DSR 부분 닫힘. 근거는 코드(`ops/daily.sh` · `domain/ops_health.py` · `models/kr_stock.py`) · 같은 문서 결과 절 · 교차 REQ. 코드 무변경

## F017 v2 단계 2 점검 (2026-11-11, `feat/f017-s2-checks-plain-line`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `domain/panel.py` `Panel.open` 선택 열(기본 None — 기존 생성자 그대로) · `scoring/rule_ic_kr.py` 생성자 맞춤. `rule-ic-kr@1` 결과 불변(테스트 통과) · ruff · format · pyright 0 · lint-imports 3 kept · pytest 전체 · 누수 검사 |
| 결과 불변 대조(확인 2회차) | 충족 | `rule_ic_kr` · `rule_ic` `--dry-run --as-of 2026-11-10T08:00:00Z` 1차 줄을 main worktree 와 바이트 대조 — 같음 |

## F017 v2 단계 5 시나리오(`feat/f017-s5-short-direction`) (2026-11-11)

| 항목 | 결과 | 근거 |
|---|---|---|
| 일봉 패널 회귀 | 충족 | 기본값 하루 그대로 · 예측 전체 테스트 통과(규칙 IC · 기저율 · 메타 포함) |

## 2026-12-02 FC-REQ-030 걸침

- 파일만 걸침 — 검증은 `salt-forecast/requirements/reports/checklists/FC-REQ-030.md`(ruff · pyright · lint-imports · pytest · dry-run)
- 미검증: 없음(이 몫 안)
