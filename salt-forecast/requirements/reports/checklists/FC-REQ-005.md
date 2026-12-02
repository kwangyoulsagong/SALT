# FC-REQ-005 체크리스트 — 주요 사건(거시 일정)

| FR | 구현 | 확인 |
|---|---|---|
| FR-1 일정 수집 | `ingest/events.py` — FRED release 10 · 50(월 1회: 그 달 마지막 발표일 — 계수 개정일 제외) · 연준 FOMC 페이지(2일 회의 둘째 날, 표결 · 비정례 제외) | 실행: 일정 198건(예정 포함), 2021~2027 FOMC 56 · 픽스처 테스트 |
| FR-2 발표 시각 · announced_at | `domain/events.scheduled` — ET 08:30 / 14:00, 서머타임 반영, announced_at = 7일 전 | 테스트: 1월 13:30Z · 7월 12:30Z · FOMC 18:00Z |
| FR-3 반응 · 선반영도 | `domain/events.reaction` — 기준 = 발표 전에 닫힌 마지막 봉 | 테스트: 기준 인덱스 · 창 안 닫히면 None |
| FR-4 통계 · 평소 대비 | `domain/events.stats` — 분위수 · 오른 비율 · 평소 분포 · 움직임 비 | 실행: BTC 9조합 |
| FR-5 빗나간 때 | 각 사건을 그 전 사건들의 90% 범위로 채점 | 테스트: 마지막 30% 점프가 빗나감 · 실행: 조합마다 1~3건 |
| FR-6 게이트 | 표본 < 10 · 빗나간 때 0건이면 막음 | 테스트 · 실행: 9조합 전부 통과(표본 FOMC 32~33 · CPI · 고용 47~48) |
| FR-7 멱등 · 0건 실패 | as_of = UTC 자정 · upsert · 페이지 0건이면 SourceError | 재실행 뒤 통계 9행 그대로 · 테스트 |
| FR-8 매일 배치 | `ops/daily.sh` 에 `events` | 코드 확인 |

## 실측 (as_of 2026-09-24, BTC)

| 사건 | 기간 | 표본 | 중앙값 | 90% 범위 | 평소 90% | 움직임 비 |
|---|---|---|---|---|---|---|
| FOMC | 1일 | 33 | 0.0% | −3.3 ~ +3.5% | −2.9 ~ +3.6% | 1.48 |
| CPI | 1일 | 48 | +0.5% | −2.5 ~ +4.5% | −2.9 ~ +3.6% | 1.25 |
| 고용 | 1일 | 48 | −0.1% | −3.2 ~ +2.6% | −2.9 ~ +3.6% | 1.28 |
| FOMC | 5일 | 33 | −0.5% | −8.7 ~ +6.7% | −6.6 ~ +9.3% | 1.07 |
| 고용 | 5일 | 48 | 0.0% | −7.1 ~ +7.3% | −6.6 ~ +9.4% | 0.98 |

읽는 법: 발표 **당일**에만 평소보다 크게 움직이고 5일이면 평소와 같다. 방향(중앙값)은 0 근처 — 방향 신호가 아니다.

## 검증

- `ruff` · `ruff format` · `pyright`(0) · `lint-imports`(3 kept) · `pytest` 53건(스키마 계약 포함, DB 연결로 실행) · `tests/leakage` 11건(사건 미래 오염 포함)
- 작업 1.5초(수집 포함) · 통계만 78ms. 서버 뷰 `EXPLAIN ANALYZE` 0.58ms

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 사건을 전망 피처로 | 채택은 채점이 정한다 | 도전자 실험 재개 시 |
| 서프라이즈(예상 대비) | 무료 컨센서스 소스 없음 | 소스 확보 시 |
| announced_at 실제 공개 시각 | 원문 시각 없음 — 7일 전으로 보수 추정 | 공개 시각 소스가 생기면 |
| 연준 페이지 구조 변경 감시 | 0건이면 실패로 기록만 — 알림 없음 | 운영 알림 생길 때 |

## 2026-10-28 — F000 웹 API 에러 정규화 (짝 영역 변경 없음)

웹이 이 경로의 실패를 `ApiError { status, code, retriable }` 로 받게 바뀌었다(`FE-REQ-012`). 이 영역 코드 · 계약 **변경 없음** — 파일 머리 주석 참조뿐.

## F008 슬라이스 24 국내 증시 일정 (2026-11-02)

- 변경: `domain/events` · `store/events` · `jobs/events` 를 국내로 넓혔다 — 종류 4 · KST 발표 시각 · 규칙 종류 30일 전 · 끊김 `break_cum` · 사건 종목 키(`FC-REQ-021` · `DB-REQ-034`). 코인 묶음 결과 무변화(`ref_bar_open` 식 · `_closed_by` 조건은 업비트 봉에서 전과 같다)
- 검증: 기존 `test_events` · `test_events_leakage` 그대로 통과 · 실행 뒤 KRW-BTC 통계 렌더 9행 그대로
- 미검증 · 범위 밖: 없음(슬라이스 2단계는 `FC-REQ-021` · `FE-REQ-046` 표)

## 2026-11-09 — F016 단계 C

| 항목 | 결과 |
|---|---|
| `tables.py` 에 `move_beta` 선언(F016 단계 C `FC-REQ-027`) — 사건 표 무변경 | 반영 · 영역 검증 전체 통과 |

루트 체크리스트 `requirements/reports/checklists/F016-C-move-split-facts.md`

## F017 v2 단계 2 점검 (2026-11-11, `feat/f017-s2-checks-plain-line`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `store/tables.py` 에 표 선언 `base_rate_stat` · `base_rate_trigger` · `trade_check_outcome`(스키마 대조 테스트 통과). 거시 일정 표 무변경 · ruff · format · pyright 0 · lint-imports 3 kept · pytest 전체 · 누수 검사 |

## F017 v2 단계 4 등급 (2026-11-11, `feat/f017-s4-grade`)

| 항목 | 결과 | 근거 |
|---|---|---|
| 이 REQ 에 걸린 몫 | 반영 | `salt-forecast/src/salt_forecast/store/tables.py` — 손 선언 표 `judgment_tier` 추가(스키마 계약 테스트가 DB 와 대조). 사건 표 선언은 그대로. 주인 `FC-REQ-028` FR-6 |
| 영역 검증 | 통과 | 서버 build · lint · test 1219 · test:layer-check / BFF test 449 · build / FE check-types · lint · test · test:layer-check / 예측 ruff · pyright · lint-imports · pytest · leakage |
| 이 REQ 의 기존 계약 | 변화 없음 | 칸을 더하기만 했다 — 지우거나 바꾼 필드 0 |

## F017 v2 단계 5 시나리오(`feat/f017-s5-short-direction`) (2026-11-11)

| 항목 | 결과 | 근거 |
|---|---|---|
| 사건 표 영향 | 충족 | 선언 추가만 · `test_schema_contract` 통과(실 DB 대조) |

## 2026-11-12 — F017 단계 6 덧붙임

- [x] `store/tables.py` 에 소식 태그 표 셋(`news_kind_dict` · `news_reaction_stat` · `news_pre_move`) 선언 — 스키마 계약 테스트가 실 DB 와 대조. 사건 반응(일정) 표는 그대로
- [x] 회귀: 영역 테스트 전체 통과(서버 1236 · BFF 453 · FE check-types · lint) — 기존 동작 바뀐 것 없음(태그는 덧붙임)
- 주인 REQ 의 체크리스트 · 미검증 표는 `SRV-REQ-053` · `FE-REQ-064` · `BFF-REQ-052` · `FC-REQ-028` · `DB-REQ-043`

## 2026-11-16 — F017 v4 순서 3a 짝

- `store/tables.py`(머리 주인) `base_rate_stat.horizon_unit` 선언 — 이 REQ 표 변경 0
- 검증은 루트 체크리스트 `requirements/reports/checklists/F017-v4-stage3-intraday.md` — 이 REQ 의 기존 항목은 다시 열지 않음

## 2026-11-16 — F017 v4 순서 4 짝

- tables.py 에 표 넷 선언 — 스키마 계약 시험 통과. 검증 표는 루트 `requirements/reports/checklists/F017-v4-stage4-experiment.md`

## 2026-11-16 — F017 v4 순서 5 짝

- 공유 파일에 한 자리 — 이 REQ 기능 변경 없음. 검증 표는 루트 `requirements/reports/checklists/F017-v4-stage5-ontology.md`


## 2026-11-17 — F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`)

이 REQ 몫: 짝 — `events` 국내 묶음에 종목 실적 · `reaction` 에 기준 시각(`anchor`, `event_at` 보다 늦으면 예외) 인자

| 항목 | 상태 | 근거 |
|---|---|---|
| 정적 검사 | 충족 | `ruff check` · `ruff format --check` · `pyright` 0 · `lint-imports` 3 kept |
| 시험 | 충족 | `pytest -q` 전부 · `tests/leakage` 전부(새 `test_kr_earnings_leakage` 무작위 as-of 300회 미래 공시 무영향) · `tests/store`(실DB, `test_schema_contract` 새 표 대조) |
| 실행 | 충족 | `events --skip-ingest` 34,290행 4.6초 · 다시 실행 같은 행 수(종목 사건 1,212 · 반응 240 · 창 27) · 과거 as_of `--dry-run --as-of 2026-06-30`(사건 1,053 · 창 27) |
| 전 종목 살핌 | 충족 | 51종목 창 · 월간 이름 · 짧은 일수 — 첫 판 결함 둘(현대차 월 판매 → 1일 지연 · 건수 규칙이 삼성 · POSCO 분기 공시를 월간으로) 고침 |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 공시 뒤 반응 표본 | 국내 일봉 5년 백필 진행 중 — 기아 · 하이닉스 20회는 렌더, 삼성전자 등 2년치 종목은 `insufficient_sample` | 백필이 끝나면 매일 `events` 가 채운다(`SRV-REQ-040` FR-40) |
| 매시 배치에 들어감 | 예측 배치는 머지된 main 실행 트리(`~/.salt-run`)에서 돈다 | 머지 뒤 매시 따라감(`OPS-005`) |

## 2026-11-21 날마다 다른 국내 장 시간(`fix/fc-kr-shifted-session`, 주인 `FC-REQ-009`)

- 이 REQ 머리 파일을 지나감 — 검증 표는 `FC-REQ-009` 체크리스트(pytest 780 · leakage 53). 평상일 결과 무변경
- 미충족: 없음(이 REQ 몫)

## 2026-12-02 FC-REQ-030 걸침

- 파일만 걸침 — 검증은 `salt-forecast/requirements/reports/checklists/FC-REQ-030.md`(ruff · pyright · lint-imports · pytest · dry-run)
- 미검증: 없음(이 몫 안)
