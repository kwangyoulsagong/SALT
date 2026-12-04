# SRV-REQ-251 — 대형 체결 판단 재료 신선도 검증 체크리스트

- REQ: `salt-server/requirements/specs/done/SRV-REQ-251-whale-freshness.md` · 브랜치 `fix/srv-251-whale-freshness` · 2026-12-04
- 상태: **완료**

| 행 | 결과 | 근거 |
|---|---|---|
| plan 네 질문(`msa-services.md` §1) | 답함 | ① `market`(대형 체결 표 주인) ② S5 전 — Express ③ `public.whale_transactions` 는 market 것, 읽기만 · 다른 스키마 조인 0 ④ BFF 계약 무변경 — 응답 모양 그대로, 묵은 체결이 빠질 뿐 |
| 같은 원인 찾기 | 충족 | 대형 체결을 읽는 길은 `market` API `recentWhalesForSymbols` 하나(저장소 `findRecentForSymbols` 를 부르는 곳도 여기뿐 — grep). 그걸 부르는 코치 셋(종목 판단 · 원장 발행 · 코치 맥락)이 한 번에 고쳐진다. 대형 체결 목록 화면(`AnalyzeMarketIntelligence`)은 다른 읽기(`findRecent`)라 그대로 — 판단 재료가 아니라 기록 목록이다 |
| 실데이터 | 충족 | 실 DB 로 저장소를 직접: 원장 코인 52종목 중 대형 체결이 있는 37종목, 그중 29종목이 최근 20건에 하루 넘은 체결을 섞음 · 19종목은 하루 안 체결 0 → 이제 빈 결과. 새 쿼리 결과에 하루 넘은 체결 0. 임시 실계정으로 판단 유스케이스를 main worktree 와 나란히(아래 main 대조) |
| main 대조 | 충족 | 같은 계정 · 같은 시각에 main worktree 와 이 브랜치로 `GetSymbolCoach`: KAVA · SUI · CP(묵은 체결 1건씩 — 11-16 · 11-17 · 11-21) → 빠진 재료에 `whale_flow` 더함 · 대형 체결 합 0. BTC · XRP · ETH(하루 안 20건) → 같음. **점수 · 판정은 6종목 모두 같음**(단타 64/50/64/54/54/60 · 장기 56/50/56/58/58/56 · 전부 관망) |
| 감점 경계 | 충족 | 빠진 재료 셋 이상이면 −12. 12-02 ~ 12-04 원장 200줄 중 묵은 체결뿐인 줄 33, 그중 이미 빠진 재료가 둘이라 셋이 될 줄 0 |
| 화면 | 충족 | 받는 화면은 종목 판단 패널(`GET /api/coach/panel`, 저장된 판단을 읽음). 4000(main) · 4020(새 코드, 워커 없음)에 같은 토큰으로 KAVA · SUI · CP · BTC — 요청 시각 칸(`at`)을 빼면 바이트 동일. 화면 코드(`salt-microFe` apps · packages, 휴대폰 진입점 포함)에 대형 체결 칸 · 빠진 재료를 그리는 곳 0(grep — 타입 하나뿐). 그래서 브라우저 폭별 확인은 하지 않았다 — 화면에 닿는 값이 같다 |
| 실패 · 로그아웃 | 충족 | 4020 토큰 없음 401. 빈 결과 갈래 = 빠진 재료(위 KAVA). 설정 범위 밖(0 · 169)은 기동 시 env 검사가 거절 |
| 저장 추천 점수 | 확인 | 코치 맥락이 대형 체결로 "고래 순매수 · 순매도" ±15 를 준다 — 묵은 체결로 붙던 점수가 사라지는 쪽으로 같이 고쳐진다. 지금 보유 기록 0 행이라 추천 계산 자체가 돌지 않아 현재 영향 0 |
| 성능 | 충족 | `EXPLAIN (ANALYZE, BUFFERS)` XRP — `whale_transactions_symbol_traded_at_idx` 비트맵 두 갈래(체결 시각 ≥ · 체결 시각 없음) · 실행 0.12ms · 쿼리 수 그대로(종목마다 1) |
| `npm run build` · `lint` · `npm test` | 통과 | 2199 통과(새 2) |
| `npm run test:layer-check` · 레이어 훅 사후 실행 | 통과 | 차단 10 · 통과 6 · 바꾼 파일 8개 전부 exit 0 |
| 변이 | 충족 | API 가 저장소에 `new Date(0)`(나이 제한 없음)을 넘기게 바꾼 사본 → 새 시험 1 실패 · 사본으로 되돌림 |
| 버그 검증 1회차 | 결함 0 | 기본값: `limit` 안 주면 100 그대로(시험). 정렬과 거르기가 같은 시각(체결 시각 → 감지 시각). 시간대 없는 열 비교 — Prisma 가 UTC 로 보내 실 DB 결과가 판정과 맞음(새 결과에 하루 넘은 체결 0) |
| 범위 밖 | 없음 | |
| 지우기 | 충족 | 임시 계정 앱 계정 삭제 경로(BFF `DELETE /api/app/me`) 200 · `user_id` 열 표 53개 남은 행 0 · 초대 코드 0 · 4020 끔 · main worktree 지움 · `ops/salt.sh status` 시작 때와 같음(PID 그대로) |
| 머지 뒤 떠 있는 서버 | 남음 | 머지 → `ops/salt.sh restart server` → 다음 판단 회차 원장에서 `whales.newestAt` 이 결정 시각 24시간 안 |
