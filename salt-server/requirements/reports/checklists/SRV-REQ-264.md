# SRV-REQ-264 체크리스트 — 코인 프로젝트 공식 원천

- REQ: `salt-server/requirements/specs/done/SRV-REQ-264-coin-official-sources.md` · 2026-12-18
- 루트 슬라이스: `requirements/specs/in-progress/monitor-all-green-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 약관 원문 | 확인 | GitHub 이용 정책 · 약관 D · H(API 한도) 원문 grep · Kite AI · Livepeer · Sia 약관 전문 · ENS(개인 · 비상업만 → 뺌) · hive.blog(개인 이용 → 뺌) |
| robots | 확인 | 서버 판정기 — 원천 20곳 전부 `allowed`(api.github.com 404 · docs.gokite.ai AI 봇 명시 허락 · livepeer.org · sia.tech 허락) |
| 실데이터 | 충족 | 운영 조립 그대로 실 원천 한 회차를 임시 DB(`salt_tmp_srv263` — 전체 마이그레이션 + 이 마이그레이션 적용, 운영 DB 쓰기 0): `official.polled 20 · failed 0 · newRows 154` · 피드 원문 받기 ok 전부 · 14종목(표는 스펙). 2회차 `skipped 20`(간격) · 새 행 0 |
| 추출 대기 | 충족 | 같은 임시 DB 에서 `pendingExtraction(400)` — 154행 전부 후보 · 원장 제목(0~8번) 뒤 9번부터. `symbolsWithAllowedTitle` 이 공식 원천 종목(AKT · KITE · POL · SC)을 원천 있음으로 |
| 실패 | 충족 | 원천 실패는 그 원천만 · 상태 `failed` · 30분 뒤 다시(시험 `collectAiBodies.test.ts` · `officialSources.test.ts` 경계). 실 회차 실패 0 |
| 로그아웃(토큰 없음 · 게스트) | 해당 없음 — 뉴스 워커 회차 · 사람 경로 0 |
| 화면 | 충족 | 2회차(2026-12-18 14:3x, 운영 3100 · 임시 계정 초대 → 가입 → `/m/login` 로그인 → 앱 계정 삭제, 남은 행 0): BFF 패널 LPT `usual · fallback` 사실 18(Livepeer GitHub 릴리스) · BTC `now` · ZEC · CAP `none · empty` · 토큰 없음 401. 화면 데스크톱 1440 · 휴대폰 390 — LPT 칸에 릴리스 사실 3줄, CAP 칸 '이 종목은 아직 쓸 수 있는 공시 · 기사 원천이 없어요'(오류 색 0) · 콘솔 오류 0 |
| main 대조 | 충족 | 운영 DB(main 코드) `via = 'official'` 0행 · 그 14종목 회사 사정 `none`(12-18 03:34 실측). 이 브랜치 같은 원천으로 154행 |
| 변이 | 확인 | 사본(`scratchpad/mut`)에서 시험판 거르기 · 실패 뒤 30분 · 80자 문턱을 각각 깨면 시험 1건씩 실패 |
| 버그 검증 1회차 | 결함 0 | 같은 표(`news_outlet`)를 매체 · 원천이 같이 다시 써야 서로 끄지 않음(`syncOutlets` 목록 밖 끔) — 한 회차에 같이 씀. 받기 · 추출 · 원천 유무 쿼리 셋이 `o.enabled` 로 원천도 막음. `via` 허용 목록 둘(도메인 · coach 타입) · DB 제약 셋 다 `official` |
| 기계 검사 | 통과 | `npm run build` · `lint` · `test` 2,325(새 시험 40) · `test:layer-check` · 새 파일 훅 사후 실행 0 |
| 운영 반영(2026-12-18) | 충족 | `prisma migrate deploy` · 뉴스 워커 재시작 13:27 — 공식 20곳 중 11곳 GitHub 403(조사 · 검증이 비인증 한도 60/h 를 씀, 13:37 회복) → 30분 뒤 재시도 13:58 11곳 성공 · 본문 154(14종목). **서버도 재시작해야 했다** — 13:03 에 뜬 옛 서버가 `official` 을 몰라 줄 맨 앞 공식 행을 거르고 추출 "후보 0" 이 12회. 14:06 재시작 뒤 회차마다 후보 12 · 사실 53 · 68 (LPT 54 · ENS 37 · SC 14) |
| 범위 밖 | 남음 | 운영 반영 — `npx prisma migrate deploy`(제약 하나) 뒤 `ops/salt.sh restart news`. HTML 목록 원천(ARK · AVNT · FLUID · LSK · VTHO 블로그) · 거래소 공지(약관 영리 금지)는 넣지 않음. `none` 남는 종목(ARX · AVNT · AXIS · BARD · BIRB · CAP · CASHCAT · CHIP · CP · CT · ELSA · ERA · FF · FLUID · HIVE · LSK · MIRA · MMT · MVL · NMR · PONS · POWR · PROM · PROS · SLX · TRUST · VIRTUAL)은 국내 매체 태그에 기댄다 |
