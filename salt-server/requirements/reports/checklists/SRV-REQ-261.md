# SRV-REQ-261 체크리스트 — 회사 사정 원천 없음 단

- REQ: `salt-server/requirements/specs/done/SRV-REQ-261-company-no-source-tier.md` · 브랜치 `fix/ops-monitor-clean-and-redesign`(커밋 전) · 2026-12-18
- 상태: **완료**(머지 · 재기동 뒤 확인 남음 — 마지막 행)
- 루트 슬라이스: `requirements/specs/done/F017-company-no-source-slice.md`
- 떠 있는 프로세스: 손대지 않음(4000 · 4001 · 3100 …). 새 코드는 임시 진입점 4020(워커 없음) · BFF 4011 · 웹 3110 · 3012 · 3016(별도 worktree 운영 빌드) — 끝나고 PID 로 끔 · worktree 지움

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 충족 | 실 DB 읽기만. 4020 `GET /api/coach/panel`: LPT `none` · `empty` · factCount 0 / BTC `now` · `ok` · 60 / 005930 `now` / ZEC `defect` · `degraded`(켜진 매체 제목은 있는데 사실 0). 12-17 결함 42종목 전부 HTTP 로 `none` 42. 실측 유스케이스(가짜 저장소 — DB 쓰기 0) 153종목: 회사 사정 코인 now 47 · usual 13 · none 39 · defect 1(ETC) · 국내 now 45 · usual 8, defects 1 |
| 실패 · 거절 | 충족 | 원천 읽기 실패 → `defect`(없음으로 접지 않음) · 사실 읽기 실패 → `brief: null` · `degraded`(시험). 토큰 없음 4020 401 |
| 로그아웃(토큰 없음 · 게스트) | 충족 | 4020 · 4011 토큰 없음 401. 화면 로그아웃은 패널 호출 0(FE-REQ-433 체크리스트) |
| 화면 | 충족 | 2회차(2026-12-18 14:3x, 운영 3100 · 임시 계정 초대 → 가입 → `/m/login` 로그인 → 앱 계정 삭제, 남은 행 0): BFF 패널 LPT `usual · fallback` 사실 18(Livepeer GitHub 릴리스) · BTC `now` · ZEC · CAP `none · empty` · 토큰 없음 401. 화면 데스크톱 1440 · 휴대폰 390 — LPT 칸에 릴리스 사실 3줄, CAP 칸 '이 종목은 아직 쓸 수 있는 공시 · 기사 원천이 없어요'(오류 색 0) · 콘솔 오류 0 |
| main 대조 | 충족 | main(떠 있는 4000)의 12-17 16:46 실측: 같은 42종목 `defect` · D2 결함 42. 새 코드 나란히: 같은 종목 `none`, D2 결함 1 |
| 시험 | 충족 | 경계 표: 도메인 12(원천 있음 · 없음 · 모름 × 사실 없음 · 창 밖 · 미래 · 7 · 90 · 365일) · 유스케이스 9(질문 수 0 · 1 포함) · 실측 1 · news API 2 · 상태 표 1. `npm test` 2,285 통과 |
| 변이 | 충족 | scratchpad 사본에서 `emptyCompanyTier` 를 늘 `defect` 로 → 3 실패(원천 없음 둘 · 표 하나) |
| 쿼리 | 충족 | 사실이 있는 종목은 추가 쿼리 0. 없는 종목은 제목 한 문장(EXPLAIN 5종목 13.6ms — news_ai_body 5.7만 행) + 국내면 공시 한 문장(인덱스 `dart_filing_stock_date_idx`) |
| 운영 점검 SQL | 충족 | `zsh ops/panel-cells.test.sh` 23 통과(새 3 — 소식 없음은 ok · 섞이면 결함만 ✗ · 다른 칸 글자 없음). 바꾼 줄은 단 세는 블록만(본문 덮임 블록 그대로). D2(`collect-monitor/sql/d2.sql`)는 `tier = 'defect'` 만 — 그대로 |
| 버그 검증 | 결함 0 | 소비처 grep: `assembleCompanyBrief` — 패널 · 해설 재료(`explanationGeneration` — 인자 없음 = 예전 그대로 결함, brief 만 씀). `PanelCellCheckRow` — 실측 · Prisma 저장(열 text · CHECK 없음). `panelStatus` — 패널 · 칸 표. `panel_cell_check` 읽는 곳 — panel-cells.sql · d2.sql 둘. BFF 뷰모델 · 프론트 `@repo/core` 같이 바꿈(짝 REQ) · 휴대폰 진입점은 같은 `CompanyRow` |
| 검증 명령 | 통과 | `npm run build` · `lint` 0 · `npm test` 2,285 · `test:layer-check` 통과 · Swagger 시험 통과 · 바꾼 파일 레이어 훅 rc 0 |
| 머지 뒤 | 남음 | `ops/salt.sh restart server` → 다음 실측(12:30 · 16:30)에서 `ops/salt.sh status` 회사 사정 줄 `소식 없음 n` · D2 결함이 ETC 류만 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| ETC 회사 사정 결함 | 켜진 매체 제목은 있는데 365일 사실 0 — 추출 길 쪽(이 변경 전에도 결함). 원인 미조사 | 사실 추출 점검 때 |
| 새 원천(코인 매체) 찾기 | 사용자 결정 2026-12-18 — 따로 진행. 약관 판정은 매체 원문을 읽고 켠다(`Outlets.ts`) | 별도 REQ |
