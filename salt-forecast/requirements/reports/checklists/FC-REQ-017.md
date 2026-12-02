# FC-REQ-017 체크리스트 — 검색 관심 (2026-10-06)

| FR | 위치 | 결과 |
|---|---|---|
| FR-1 | `preregistration/2026-10-06-search-interest.toml` | `3c43b4c`(데이터랩 첫 요청 전 · 키도 없음) 이후 무변경 |
| FR-2 | `ingest/naver_datalab.py` | respx 테스트 4(한 묶음 · 키 헤더 · 401 재시도 없음 · 오류에 키 없음 · 0~100 밖 실패 · KST/48h 시각) |
| FR-3 | `domain/search_interest.py` | 단위 6(배율 옮기기 · 짧은/흩어진 겹침 거부 · 배율 불변 · 미래 날 무시 · 0 근처 분모 결측 · 0 채움) |
| FR-4 | `jobs/ingest_search.py` · `ops/daily.sh` | 키 없음 `--dry-run` → 건너뜀 · 성공 0행 |
| FR-5 | `scoring/search_interest.py` · `jobs/search_interest.py` | 단위 4(월요일은 토요일 KST 까지 · BY step-up · 심은 관계 검출 · 단측 방향). 데이터 없이 `--dry-run` 470주 · 판정 둘 다 ✗(검색어 0) |

## validate

- `ruff` · `pyright` 0 · `lint-imports` 3 kept · `pytest` 전체 통과

## 실행 (2026-10-06, 키 등록 뒤)

- 연결: BTC 한 요청 2016-01-01 ~ 2026-10-05 3,931점 · 빈 날 0 · 0 값 0 · 최댓값 2019-04-02
- 백필: 276요청 · 1,084,956행 · 302초 · 실패 0 · 이어 붙이기 거부 0. 두 번째 실행 0요청(멱등)
- 판정(`search_interest`, 7.9초): H1 408주 IC −0.031 [−0.127, +0.079] p 0.607 · H2 421주 · 주당 7.2종목 IC −0.034 [−0.075, +0.007] p 0.060 → BY 보정 뒤 **둘 다 근거 없음**
- 반영: 증분 수집 끔(`ops/daily.sh`). 서버 · 화면 무변경

## 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 알트 반전의 라이브 재확인 | 경계 결과(p 0.060). 같은 과거 표본으로 재등록 금지 | 사용자가 원하면 `search-interest@2` 라이브 등록 |
| HUB 요금 | 이관기 무료(안내 글 기준) · 공식 요금표 미확인. 증분을 꺼서 지금 호출 0 | 다시 켤 때 |

## F008 슬라이스 24 국내 증시 일정 (2026-11-02)

- 변경: `.env.example` 에 `FORECAST_KR_EVENT_SYMBOLS` 안내 한 줄(같은 파일 — 내용은 `FC-REQ-021` FR-6)
- 검증: 변경 없음 — 설정 이름만
- 미검증 · 범위 밖: 없음(슬라이스 2단계는 `FC-REQ-021` · `FE-REQ-046` 표)

## 2026-11-12 리포트 이름 날짜

| 항목 | 상태 | 근거 |
|---|---|---|
| 리포트 파일 날짜 = KST 날짜 | 충족 | `report_day` 경계 표 4 + naive 거절 · 작업 17곳 치환 · ruff · pyright · lint-imports · pytest 전체 통과 · 결과 숫자 변화 0(이름만) |

## 2026-12-02 FC-REQ-030 걸침

- 파일만 걸침 — 검증은 `salt-forecast/requirements/reports/checklists/FC-REQ-030.md`(ruff · pyright · lint-imports · pytest · dry-run)
- 미검증: 없음(이 몫 안)
