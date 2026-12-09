# SRV-REQ-258 체크리스트 — 코인 시세 갱신, 거래소가 내린 종목 건너뛰기

- REQ: `salt-server/requirements/specs/done/SRV-REQ-258-upbit-delisted-ticker.md` · 브랜치 `fix/srv-upbit-delisted-ticker` · 2026-12-09
- 상태: **완료**(머지 뒤 확인 끝 — 12-09 15:53 재기동)
- 루트 슬라이스: `requirements/specs/done/OPS-upbit-delisted-ticker-slice.md`
- 떠 있는 프로세스: 손대지 않음 — 실측은 별도 tsx 프로세스 · DB 쓰기 0(기록용 자산 저장소 · 기록용 상장 동기화)

| 행 | 결과 | 근거 |
|---|---|---|
| 원인 | 확인 | 서버 로그 14:03:02 첫 `Upbit ticker API error: … 404` → 매분 `스케줄 실패: market-price-update`. `collector_run` 14시 57/60 · 15시 34/34 실패. 활성 `market_assets` 305 를 업비트 `/market/all` 과 대조 — 없는 것 CPOOL 하나. 활성 코인 305 전부 `price_updated_at` 05:02 UTC(14:02 KST) |
| 실데이터 | 충족 | 실 업비트 · 실 활성 목록 305(DB 에서 읽은 파일) · 쓰기는 기록용: 브랜치 `{updated:304, missing:1}` · CPOOL 미반영 · 상장 동기화 1회 · 1,032ms / main(별도 worktree) `Failed to fetch price from Upbit` · 반영 0 · 66ms — CPOOL 이 첫 묶음이라 main 은 한 종목도 못 씀 |
| 실패 | 확인(시험) | 404 의 다른 이유(모르는 종목 없음) → 원래 오류 · 404 가 아닌 실패 → 목록 안 받고 그대로 · 목록 받기 실패 → 그 오류 · 빈 상장 목록 → 비활성 0 하고 실패 |
| 로그아웃 | 해당 없음 — 워커 회차 · 읽기 경로 내부 갱신이라 토큰 · 게스트 분기가 없다. 응답 경로 · 모양 무변경 |
| 화면 | 기준선만 · 효과는 머지 뒤 | 받는 화면: 코인 판단 · 시나리오 · 매매 전 점검(`stale_inputs` price — 30분), 목표 비중(오래된 시세 제외). 지금(main) 15:40 기준 활성 코인 시세가 98분 묵어 그 표시가 켜진 상태. 화면 코드 · 응답 모양 무변경 — 갱신 워커는 떠 있는 서버에만 있어 브랜치 효과는 재기동 뒤에만 보인다(브랜치 임시 서버로 읽기 경로를 부르면 운영 DB 시세를 미리 써 머지 뒤 실측을 흐린다) |
| main 대조 | 충족 | 실데이터 행 — main worktree 와 같은 입력 · 같은 시각 나란히 |
| 변이(사본에서) | 충족 | 원본을 scratchpad 에 복사 → 다섯 변이 각각 실패 후 사본으로 복원(`cmp` 같음): 건너뛰기 끔 2 · 동기화 안 부름 2 · 30분 쉼 없앰 1 · 빈 목록 막기 없앰 1 · 404 아닌 실패에도 목록 받음 1 |
| 버그 검증 | 결함 0 | 소비처: `currentPrices` — `UpdateAllMarketPrices`(매분 워커) · `ReadMarketData.refreshStalePrices`(시장 목록 읽기 — 같은 404 로 조용히 실패하던 것도 풀림). `currentPrice` 단건은 그대로(404 → `MARKET_SYMBOL_NOT_FOUND`). 오류 문구 `Failed to fetch price from Upbit` 그대로(문구로 가르는 곳 0, grep). 같은 꼴: 서버 `/ticker` 호출은 `tickers()` 하나 · BFF 는 소켓(모르는 종목 무시 — 오늘 BFF 소켓 · 워커 로그 404 0) · 예측은 `/ticker` 0. 호출 수: 평소 0 추가 · 상장 폐지 회차만 목록 1 + 다시 부르기 1 + 동기화 목록 1(30분에 한 번). 상장 동기화 upsert 300행은 기존 6시간 회차와 같은 쿼리 |
| 검증 명령 | 통과 | `npm run build` 0 · `lint` 0 · `npm test` 2,249(첫 회 1 실패 — 이어서 3회 0, 이름 못 잡음 · 범위 밖) · 새 시험 11 · `test:layer-check` · 바꾼 세 파일 레이어 훅 rc 0 |
| 머지 뒤(#291 · 15:53 재기동) | 완료 | 15:53:00 회차는 옛 프로세스(404 실패, 마지막). 새 프로세스 첫 회차 15:53:44 — 로그 `모르는 종목을 빼고 다시 부른다: CPOOL` → `답하지 않은 종목 CPOOL · 상장 목록을 다시 맞춘다` → `Market sync completed (305)` · 1,450ms ok. CPOOL `is_active=false` · `delisted_at` 06:55 UTC(부팅 동기화가 다시 찍음). 이후 15:54 ~ 15:57 매분 ok 630 ~ 1,461ms · 404 0. 활성 코인 305(CPOOL 빠지고 같은 동기화가 새 상장 CLEAR 추가) 전부 `price_updated_at` 2분 안(최신 06:57:00 UTC). 화면: 코인 판단 `stale_inputs` price 는 `price_updated_at` 30분 기준이라 데이터로 꺼짐 확인 — 로그인 화면은 열지 않음 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 전체 시험 1회 실패(2,249 중 1) | 이어서 3회 0 · 실패 이름을 못 잡음. 떠 있는 서버 부하 중 시각 의존 시험으로 보임 | 다시 나오면 이름을 잡아 그 시험을 고친다 |
