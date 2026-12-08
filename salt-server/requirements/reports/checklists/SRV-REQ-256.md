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
| 무효 회차 — 하네스 | 기록 | FR-4 뒤 첫 3회(13:48 · 13:53 · 13:58)는 부하가 화면용 메서드(`minuteCandles` · `dailyCandles`)로 불러 차트와 같은 우선순위였다 — 최대 약 1초 그대로. 실제 수집은 `candlesByTimeframe` — 하네스를 고쳐 다시 잼(위 행) |
| 무효 회차 | 기록 | 12:02 KST 5건씩 79 — 그 분에 예측 매시 `ingest_prices_1h`(:02, 실행 트리 · 아직 8건)가 돌았다(`salt-forecast-live.log` 03:02 UTC 진행 줄 · 25초에 25종목으로 느림). 세 프로세스라 비교에서 뺐다 |
| 예측 값이 실제로 5 | 충족 | `Settings().upbit_requests_per_second` → 5.0 · 개발 · 실행 트리 `.env` 에 덮는 키 없음(실행 트리 `.env` 는 같은 파일 링크) |
| main 대조 | 충족 | 3회차 8건씩 묶음 = main 값(서버 · 예측 둘 다 8) 그대로 |
| 변이(사본에서) | 충족 | `UpbitClient` 값을 8 로 바꾼 사본 → 합 시험 실패 `서버 8 + 예측 5 > 10` → 원본 복원. `SyncMarketData` 백필이 `minuteCandles` 를 부르게 한 사본 → `upbitViewerPriority.test.ts` 실패(화면 밖 호출) → 원본 복원 |
| 실패 | 확인 | 임시 서버 4020(이 브랜치) · 4021(main worktree), 워커 없음: 모르는 종목 `NOTACOIN` 차트 → 둘 다 404 `MARKET_SYMBOL_NOT_FOUND` · `period=year` → 둘 다 422 `MARKET_CHART_PERIOD_UNSUPPORTED`. 429 재시도 → 성공: 수집 모양 부하 중 실제 429 재시도 7번(아래 화면 행 2회차) · 13:41 3번 — 부하 60종목 `failed 0`. 5xx 는 실제로 못 만든다 — 재시도 판정 무변경(`isRetryableHttpError` 단위 시험) |
| 로그아웃 | 확인 | 게스트(로그인 안 함)로 데스크톱 · 휴대폰 상세를 열어 차트 요청 200 — 이 경로는 BFF 프록시에 인증 없음. 토큰 경로는 바꾸지 않았다 |
| 화면 | 확인 | 서버 4020 → BFF 4011 → 웹 dev(`web` · `web-investment` · `web-mobile`). **수집 모양 부하**(4종목 묶음 · 종목마다 `candlesByTimeframe` 5분봉 · 일봉 · 묶음 사이 150ms, 60종목) 중 차트. **FR-4(화면 먼저) 뒤**: 서버 직접 3회(:x3 분 · 브랜치 · main 번갈아, 2초마다 5분봉 30개) 최대 브랜치 0.20 · 0.34 · 0.20초 / main 0.61 · 0.61 · 0.59초 · 데스크톱 1440 게스트 상세 5분봉 200개 157ms(쉴 때 89) · 휴대폰 390 로그인(임시 계정 — `FE-REQ-432` 체크리스트에서 만들고 지움) 일봉 200개 128ms(쉴 때 72) — 차트 그려짐 · 오류 0. **FR-4 전**(나누기만): 최대 약 1.0초 · 데스크톱 934ms · 휴대폰 829ms — 수집 요청 뒤에 줄을 섰다. 업비트 클라이언트 직접: 12건을 줄 세운 뒤 차트 1건 — 브랜치 158ms / main 1,476ms |
| 버그 검증 | 결함 0 | 소비처: 서버 `pacers.candle` · `default` = `UpbitClient` 안 하나(정기 수집 · 따라잡기 · 백필 · 대형 체결 · 시세 · 화면). 예측 `upbit_requests_per_second` 4곳(`ingest_prices` · `ingest_market` · `ingest_search` · `news`) — 기본값만, 시험이 값을 박은 곳 0(grep). 시간: 서버 5분 정기 약 600건 / 5 = 약 2분 · 따라잡기 상한 600건 약 2분 · 예측 305종목 38초 → 약 61초 — 다 주기 안. 같은 원인: 다른 IP 단위 원천을 서버 · 예측이 같이 부르는 곳 — 바이낸스는 예측만 · KIS 는 서버만(grep) |
| 검증 명령 | 통과 | 서버 `npm run build` 0 · `lint` · `npm test` 2214(FR-4 뒤) · `test:layer-check` · 새 시험 레이어 훅 rc 0. 예측 `ruff`(1회차 주석 길이 E501 → 고침) · `format` · `pyright` 0 · `lint-imports` 3 kept · `pytest` · `pytest tests/leakage` |
| 머지 뒤 | 남음 | `ops/salt.sh restart server`(예측은 실행 트리가 매시 main 을 따라감) → 다음 장중 하루 `Upbit 재시도 … 429` 를 12-04 · 12-07 과 비교 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 예측 `Remaining-Req` 1초 쉬기 | 효과 없음을 실측했지만 해는 없음 — 지우는 것은 예측 REQ | 예측 업비트 수집을 고칠 때 |

## 같은 검증에서 찾아 따로 고친 것

- 휴대폰 게스트 상세 빈 흰 칸 · 국내 머리 401 · 유리막 높이 · 휴대폰 단추 32 — `FE-REQ-432`(PR #288, 사용자 "고쳐")
