# FE-REQ-432 — 휴대폰 상세 로그인 유리막 검증 체크리스트

- REQ: `salt-microFe/requirements/specs/done/FE-REQ-432-mobile-detail-signin-glass.md`
- 발견: `salt-server/requirements/reports/checklists/SRV-REQ-256.md` 화면 행(범위 밖으로 적었다가 사용자 "고쳐", 2026-12-08)
- 브랜치: `fix/fe-mobile-detail-signedout` · 검증일: 2026-12-08
- 상태: **완료**

## 0. 스펙과 다르게 한 것

| 처음 | 한 것 | 이유 |
|---|---|---|
| 빈 흰 칸 하나(유리막 감싸기) | + 게스트 경로 · 유리막 높이 채우기 · 휴대폰 단추 44 · 같은 탭 세션 알림(2회차) | 같은 화면을 검증하다 셋을 더 찾았다(main 에서도 같음) — 범위 안 후속은 묻지 않고 끝낸다(`done-checklist.md` 3-5) |

## 1. 화면 — 실데이터 · 실화면

서버 4020(`SRV-REQ-256` 브랜치, 워커 없음) → BFF 4011 → 이 브랜치 웹 dev(`web` · `web-investment` · `web-mobile`). 비교는 main worktree 웹을 같은 4011 에 붙여 같은 스크립트. 시작 상태: 웹 여섯 다 꺼짐 — 끝나고 그대로(`~/.salt-web-dev` 빈 파일).
임시 계정: 초대 코드(note "확인용 FE-REQ-432") → platform `invite/accept` → 휴대폰 유리막 단추 → `/m/login` 으로 로그인.

| 행 | 결과 | 근거 |
|---|---|---|
| 게스트 코인 상세 | 충족 | `/m/investments/BTC` 390 · 360: `로그인한 사람만 볼 수 있는 칸이에요` · 단추 `로그인하고 다음 시나리오 보기` · 막 480 = 칸 480 · 가로 넘침 0 · 오류 0. main: 유리막 없음 · 흰 칸 48 |
| 게스트 국내 상세 | 충족 | `/m/investments/005930` 390 · 360: 머리 `삼성전자` `186,100원` · 401 0 · 유리막 같음. main: 이름 자리 `005930` · 가격 `—` · `/api/app/market/kr/005930` 401 두 번 |
| 단추 → 로그인 → 돌아옴 | 충족 | 단추 `href=/?next=%2Fm%2Finvestments%2FBTC` → 휴대폰 UA 라 `/m/login?next=…` → 로그인 → `/m/investments/BTC` |
| 로그인함 | 충족 | 유리막 0 · 패널 칸 `다음 시나리오` · `점검` · `원인 · 근거 · 결과` · 차트 요청 200 |
| 로딩 | 충족 | 로그인 · `route` 로 `/api/app/ai-coach/panel` 3초 지연(가로챈 1건) — `aria-busy` 대기 모양 · 유리막 비침 0 |
| 실패 | 충족 | 로그인 · `route` 로 패널 청크 abort(1건) — `한 장 패널을 불러오지 못했습니다…` 한 줄 · 머리 남음 · `pageerror` 0 |
| 로그아웃 | 충족 | 게스트 행 = 로그아웃 상태(쿠키 없음) — 위 두 행 |
| 휴대폰 390 · 360 | 충족 | 위 행들 · 휴대폰 단추 높이 44(main 32) · 휴대폰 코치 리포트 유리막도 44 · 막 480 = 칸(main 140) |
| 폭 1440 | 충족 | 게스트 `/investments/BTC` · `005930`: 시나리오 막 480 = 칸(main 140) · 주문 전 체크 · 거래 기록 140 = 140 · 단추 32 그대로 · 넘침 0. `/coach/report` 320 = 320(main 140) |
| 폭 1280 | 충족 | `/investments/BTC` 시나리오 480 = 480 · 오른쪽 둘 140 · `/plan` 360 = 360(main 140) · 넘침 0 |
| 폭 1024 | 충족 | 시나리오 480 = 480 · 오른쪽 둘은 이 폭에서 `내 거래` 탭 안이라 0(main 도 0) · 넘침 0 |
| 폭 900 | 충족 | 1024 와 같음 |
| 폭 768 | 충족 | `/investments/BTC` · `005930` 시나리오 480 = 480 · 넘침 0 · 오른쪽 둘 0(main 도 0) |
| main 대조 | 충족 | 같은 스크립트로 main 웹: 막 140 / 칸 480 · 320 · 360 · 휴대폰 단추 32 · 휴대폰 상세 유리막 0 · 국내 401. First Load: `/m/investments/[symbol]` 174 kB = main 174 kB · `/investments/[symbol]` 160 = 160 · `/m/coach/report` 156 = 156 |
| 죽은 세션(2회차) | 결함 → 고침 | 로그인 표지 · 가짜 토큰 쿠키로 휴대폰 상세를 열자 로그인으로 안 튕기고 머리는 나왔지만 **패널 자리가 비었다**(데스크톱은 유리막). 원인 `useHasSession` 이 같은 탭 쿠키 변화를 모름 → `subscribeSession`(FR-6). 고친 뒤: `/m/investments/005930` 유리막 · 머리 `삼성전자` · `/m/coach/report` 유리막(전엔 리포트 자체 문구) · `/m/home` 그대로 |
| 로그인 · 로그아웃(2회차) | 충족 | 새 임시 계정 — 휴대폰 유리막 단추 → 로그인 → 상세로 돌아와 패널 · 로딩(패널 3초 지연 `aria-busy`) · 청크 실패 한 줄 다시 확인. 데스크톱 로그인 → `/investments/BTC` 유리막 0 → 프로필 메뉴 로그아웃 → `/` · 표지 쿠키 지워짐 · 오류 0 |
| 나머지 유리막 소비처(2회차) | 충족 | `/portfolio` 360 · `/portfolio/transactions` 320 · `/investments/bookmarks` 400 · `/coach/settings` 520 · `/coach/signals/…` 320 — 1440 · 768 둘 다 막 = 칸 · 넘침 0 · 오류 0. `/coach/report` · `/plan` 768 · `/m/coach/report` 360(단추 44) 같음 — 소비처 10곳 전부 |
| 지우기 | 충족 | 앱 계정 삭제 `DELETE /api/app/me` 200 · 초대 코드 지움 — `identity.users` 그 이메일 0 · `invite_codes` 0 · `user_id` 열이 있는 표 전부 그 사용자 행 0 |

## 2. 기계 검사

| 명령 | 결과 |
|---|---|
| `pnpm lint` · `check-types` · `test` | 0 · 0 · 통과(core 21 · ui 12 · web-shared 7 · domain-invest 4 … 파일) |
| `pnpm --filter web` · `web-investment` · `web-mobile` `build` | 0 · 0 · 0 |
| `pnpm test:layer-check` | 통과(차단 22 · 통과 15) · 바꾼 파일 레이어 훅 rc 0 |
| `@repo/ui` `lint` · `check-types` · `build-storybook` | 0 · 0 · 0 |
| 변이(사본에서) | `GUEST_READABLE_PATHS` 에서 `/m/…` 둘을 뺀 사본 → `publicPath.test.ts` 6 실패 → 원본 복원. `clearSession` 의 알림 줄을 뺀 사본 → `session.test.ts` 1 실패 → 원본 복원 |
| 2회차 다시 | `lint` · `check-types` · `test`(web-shared 52) · `test:layer-check` · `web` · `web-investment` · `web-mobile` 빌드 0 · First Load 같음 |

## 3. 버그 검증

| 묻는 것 | 결과 |
|---|---|
| 소비처 | `SignInGlass` 를 부르는 곳은 `SignInRequired` 하나 · `SignInRequired` 10곳(데스크톱 상세 셋 · 코치 리포트 · 신호 근거 · 코치 설정 · 적립 · 거래 기록 · 저장한 뉴스 · 휴대폰 코치 리포트) — 높이 채우기는 전부에 걸린다. 대표 다섯(상세 · 코치 리포트 · 적립 · 휴대폰 코치 리포트 · 휴대폰 상세)을 화면에서 쟀다. `placeholder` 를 넘기는 곳 0(grep) — 흐린 아래 칸 갈래는 바뀐 동작 없음 |
| 게스트 경로 판정 소비처 | `apiFetch` 첫 호출 전 게스트 받기 · `refreshSession` 죽은 세션에 로그인으로 보내지 않기 · 401 뒤 게스트 받기 — 휴대폰 투자 화면도 데스크톱 투자 화면과 같은 동작이 된다(의도) |
| 같은 원인 | `ScenarioPanel` 을 감싸지 않은 곳 — `SymbolAnalysis` · `KrScenario` 는 감쌌고 `DetailMobileBody` 만 빠졌었다(이번에 고침). 휴대폰 화면 주소(`MOBILE_ROUTES`) 중 게스트로 보는 투자 화면은 셋 — 전부 시험에 |
| 분기 | 게스트 · 로그인 · 세션 확인 전(로딩 행 — 유리막 비침 0) · 청크 실패 · 죽은 세션(2회차) |
| 세션 알림 소비처 | `useHasSession` 을 쓰는 칸 전부가 같은 탭 세션 쓰기 · 비우기에 다시 읽는다 — 더 그리는 때는 로그인 · 로그아웃 · 세션 죽음 셋뿐(반복 알림 0) |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 휴대폰 유리막 높이 480 이 한 화면의 반 | 데스크톱 · 휴대폰 코치 리포트와 같은 값으로 맞춤 — 줄이면 휴대폰만 다른 값이 생긴다 | 휴대폰 상세 디자인을 다시 볼 때 |
