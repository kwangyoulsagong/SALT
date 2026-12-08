# SRV-REQ-256 체크리스트 — 업비트 같은 IP 한도 나누기

- REQ: `salt-server/requirements/specs/done/SRV-REQ-256-upbit-shared-ip-limit.md` · 브랜치 `fix/srv-upbit-daily-429` · 2026-12-08
- 상태: **완료**(머지 뒤 장중 로그 확인 1건 남음 — 마지막 행)
- 루트 슬라이스: `requirements/specs/done/OPS-collect-findings-1208-slice.md`(범위 밖 업비트 줄)
- 떠 있는 프로세스: 손대지 않음 — 실측은 별도 tsx 프로세스(scratchpad 로그 · 임시 스크립트는 끝나고 지움)

| 행 | 결과 | 근거 |
|---|---|---|
| 원인 | 확인 | 서버 로그 `Upbit 재시도 … 429` 12-04 2,632 · 12-07 1,790(분 = 5의 배수 · 08 ~ 17시). 서버 `UpbitClient` 초당 8 · 예측 `upbit_requests_per_second` 8 — 한도는 IP 단위 10. 실패 원인 분리: 12-04 `API error` 80 중 `ENOTFOUND` 79 · 429 로 끝난 실패 5일 1건 |
| 헤더 확인 | 확인 | `curl` 1건 → `remaining-req: group=candles; min=600; sec=2` — 내 1건에 남은 2, 같은 IP 를 다른 프로세스가 쓰는 중 |
| 실데이터 1회차 — 헤더로 쉬기 | 무효 설계 | 같은 160건 묶음 고정 vs 새로 번갈아 7회: 429 합 37 vs 50 · 혼잡 회차 20초 vs 74초. 2회차 첫 실행은 교체가 안 된 채(파일 그대로) 돌아 같은 설계를 다시 잰 것 — 회차로 남긴다 |
| 실데이터 2회차 — AIMD | 무효 설계 | 5회: 429 합 33 vs 24 · 혼잡 회차 20초 vs 62 ~ 79초 → 사용자 결정 "속도 나누기" |
| 실데이터 3회차 — 속도 나누기 | 충족 | 두 프로세스 동시 200건씩(합 400), 5분 경계 + 2분: 8건씩 135 · 133 · 138 · 5건씩 16 · 34 · 13. 남은 429 는 같은 분의 떠 있는 서버 5분봉 따라잡기(`2-59/5`) 몫 |
| 무효 회차 | 기록 | 12:02 KST 5건씩 79 — 그 분에 예측 매시 `ingest_prices_1h`(:02, 실행 트리 · 아직 8건)가 돌았다(`salt-forecast-live.log` 03:02 UTC 진행 줄 · 25초에 25종목으로 느림). 세 프로세스라 비교에서 뺐다 |
| 예측 값이 실제로 5 | 충족 | `Settings().upbit_requests_per_second` → 5.0 · 개발 · 실행 트리 `.env` 에 덮는 키 없음(실행 트리 `.env` 는 같은 파일 링크) |
| main 대조 | 충족 | 3회차 8건씩 묶음 = main 값(서버 · 예측 둘 다 8) 그대로 |
| 변이(사본에서) | 충족 | `UpbitClient` 값을 8 로 바꾼 사본 → 합 시험 실패 `서버 8 + 예측 5 > 10` → 원본 복원 |
| 실패 | 확인 | 429 · 5xx 재시도 · 404 → `UnknownMarketSymbolError` 경로 무변경 |
| 로그아웃 | 해당 없음 — 외부 호출 속도만, 토큰 · 게스트 경로 없음 |
| 화면 | 해당 없음 — 응답 모양 무변경. 차트 직접 조회(`ReadMarketData`)는 같은 캔들 페이서를 써 수집 중에 대기가 125ms → 200ms 간격으로 는다(수집 묶음 4종목) |
| 버그 검증 | 결함 0 | 소비처: 서버 `pacers.candle` · `default` = `UpbitClient` 안 하나(정기 수집 · 따라잡기 · 백필 · 대형 체결 · 시세 · 화면). 예측 `upbit_requests_per_second` 4곳(`ingest_prices` · `ingest_market` · `ingest_search` · `news`) — 기본값만, 시험이 값을 박은 곳 0(grep). 시간: 서버 5분 정기 약 600건 / 5 = 약 2분 · 따라잡기 상한 600건 약 2분 · 예측 305종목 38초 → 약 61초 — 다 주기 안. 같은 원인: 다른 IP 단위 원천을 서버 · 예측이 같이 부르는 곳 — 바이낸스는 예측만 · KIS 는 서버만(grep) |
| 검증 명령 | 통과 | 서버 `npm run build` 0 · `lint` · `npm test` 2213 · `test:layer-check` · 새 시험 레이어 훅 rc 0. 예측 `ruff`(1회차 주석 길이 E501 → 고침) · `format` · `pyright` 0 · `lint-imports` 3 kept · `pytest` · `pytest tests/leakage` |
| 머지 뒤 | 남음 | `ops/salt.sh restart server`(예측은 실행 트리가 매시 main 을 따라감) → 다음 장중 하루 `Upbit 재시도 … 429` 를 12-04 · 12-07 과 비교 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 화면 차트 요청을 수집보다 앞세우기(업비트 페이서 우선순위) | 지금 0 · FIFO — 대기 증가는 간격 75ms | 화면 지연이 보이면 |
| 예측 `Remaining-Req` 1초 쉬기 | 효과 없음을 실측했지만 해는 없음 — 지우는 것은 예측 REQ | 예측 업비트 수집을 고칠 때 |
