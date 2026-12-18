# SRV-REQ-263 체크리스트 — 코인 국내 매체 넷 켜기

- REQ: `salt-server/requirements/specs/done/SRV-REQ-263-coin-outlets-kr-four.md` · 2026-12-18
- 루트 슬라이스: `requirements/specs/in-progress/monitor-all-green-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 약관 원문 | 확인 | 넷 다 `com/service.html` 제10조 · `com/copyright.html` 제2조를 받아 읽음 — 승낙 없는 복제 · 전송 · 배포 금지뿐, 크롤 · 수집 · AI · 로봇 · 학습 낱말 0(이메일 무단수집 거부 문구만) |
| 기사 하단 | 확인 | 매체마다 최신 기사 2건(코인 기사 우선) — 하단 `저작권자 © <매체> 무단전재 및 재배포 금지` 뿐. `noai` · `AI학습` 0 · `/.well-known/tdmrep.json` 404 · 403 |
| robots | 확인 | 서버 판정기로 실 robots → 넷 다 `allowed`(임시 DB `news_outlet.robots_verdict`) |
| 실데이터 | 충족 | 실 RSS · 실 기사 페이지 · 실 코인 마스터 · 원장 2일 사본으로 운영 조립 한 회차(임시 DB `salt_tmp_srv263`, 운영 DB 쓰기 0) — 넷 켜짐 · 본문 20건 ok(IT타임스 8 · 제민 12) · 받기 실패 0 |
| 실패 | 해당 없음 — 매체 목록 행만 추가. RSS 실패 · 받기 실패 갈래는 기존 시험(`collectAiBodies.test.ts`) 그대로 통과 |
| 로그아웃(토큰 없음 · 게스트) | 해당 없음 — 뉴스 워커 회차 · 사람 경로 0 |
| 화면 | 충족 | 2회차(2026-12-18 14:3x, 운영 3100 · 임시 계정 초대 → 가입 → `/m/login` 로그인 → 앱 계정 삭제, 남은 행 0): BFF 패널 LPT `usual · fallback` 사실 18(Livepeer GitHub 릴리스) · BTC `now` · ZEC · CAP `none · empty` · 토큰 없음 401. 화면 데스크톱 1440 · 휴대폰 390 — LPT 칸에 릴리스 사실 3줄, CAP 칸 '이 종목은 아직 쓸 수 있는 공시 · 기사 원천이 없어요'(오류 색 0) · 콘솔 오류 0 |
| main 대조 | 충족 | 운영 DB(main 코드)에서 꼬리가 넷인 원장 제목 201건 전부 `no_outlet`(제민 127 · 핀포인트 39 · IT타임스 27 · 국제 8). 이 브랜치 같은 RSS 로 매체 행 |
| 덮는 몫 | 측정 | `none` 41종목 중 원장 90일 제목 태그 3종목(KITE · CFG · PROS) · 연구 표본 제목 136건 중 태그 7 → 5종목. 묶음 기사가 1~2종목 문턱에 걸린다 |
| 버그 검증 1회차 | 결함 0 | 이름 겹침 시험(`aiBody.test.ts`) 통과 · `Korea IT Times` 는 다른 매체라 별칭에 넣지 않음 · 태그 정밀도 표본 — 실 RSS 넷의 코인 태그 제목 25건 전부 실제 코인 제목 |
| 기계 검사 | 통과 | `npm run build` · `lint` · `test` 2,325 · `test:layer-check` |
| 범위 밖 | 남음 | 구글 뉴스 RSS 가 12:49 부터 운영 뉴스 워커에 503(연구 측정 몰림 추정 — 측정 스크립트는 멈춤). 1~2종목 문턱 자체는 바꾸지 않음 |
