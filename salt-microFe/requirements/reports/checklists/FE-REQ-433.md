# FE-REQ-433 체크리스트 — 회사 사정 원천 없음 문구

- REQ: `salt-microFe/requirements/specs/done/FE-REQ-433-company-no-source-copy.md` · 2026-12-18 · 짝 `SRV-REQ-261` · `BFF-REQ-154`
- 상태: **완료**(머지 뒤 운영 웹 다시 빌드 — 남음)
- 환경: 별도 `git worktree`(HEAD + 바꾼 세 파일) 운영 빌드 6 zone · 합침 → 셸 3110 · 투자 3012 · 휴대폰 3016, BFF 4011 → 서버 4020(새 코드 · 실 DB 읽기만). 떠 있는 3100 · 300x 는 손대지 않음. 시험 토큰은 4020 안에서만 통한다 — 회사 사정과 무관한 `/api/app/me/usage` · `alerts/unread-count` 둘만 Playwright `route` 로 막음(그대로 두면 identity 401 로 게스트가 된다). 스크린샷 `/private/tmp/claude-501/s/368017354213/scratchpad/shots`

| 행 | 결과 | 근거 |
|---|---|---|
| 원천 없음(none) | 충족 | LPT — 본문 `이 종목은 아직 쓸 수 있는 공시 · 기사 원천이 없어요` · 보조 문구, 오류 요소(alert · error · danger) 0 |
| 원천 있음 · 사실 없음(defect) | 충족 | ZEC — 옛 문구 `확인된 공시 · 기사 사실이 아직 없어요` 그대로 |
| 사실 있음 | 충족 | BTC — 한 줄 · 실적 · 오늘 · 최근 칸 그대로 |
| 폭 1440 · 1280 · 1024 · 900 · 768 | 충족 | 다섯 폭 모두 회사 사정 줄 · 원천 없음 문구 1(`desktop-*-LPT*.png`) |
| 휴대폰 390 · 360 | 충족 | 아이폰 UA `/m/investments/LPT` — 같은 문구(`mobile-390-LPT-view.png` · `mobile-360-LPT-*.png`) · ZEC 390 옛 문구 |
| 로딩 | 충족 | 패널 응답을 `route` 로 붙잡음(호출 1) — 패널 자리 스켈레톤, 회사 사정 줄 없음(`loading-1440-LPT.png`) |
| 실패 | 충족 | 패널 `route` 500(호출 2 — 재시도 포함) — `패널을 지금 불러오지 못했어요` 1 · 회사 사정 줄 없음 |
| 로그아웃 | 충족 | 쿠키 없음 — 머리 `로그인` 버튼 · 패널 호출 0 |
| main 대조 | 충족 | 같은 worktree 에서 main(HEAD) 먼저 빌드 → 나란히 First Load: `/investments/[symbol]` 7.32 kB · 160 kB = 같음 · `/m/investments/[symbol]` 5.31 kB · 174 kB = 같음 |
| 버그 검증 | 결함 0 | `CompanyRow` 소비처 — `widgets/scenario-panel` 하나 → 데스크톱 `InvestmentDetailBody` · `KrScenario` · 휴대폰 `DetailMobileBody`. `PanelTier` · `PanelStatus` 를 쓰는 다른 화면 분기(`status === "degraded"` 등)는 내 기준 칸뿐 — 영향 없음 |
| 검증 명령 | 통과 | `pnpm check-types` · `pnpm lint` · `pnpm test`(core 424 · ui 136 · web-shared 52 …) 통과 · worktree 운영 빌드 web · web-investment · web-mobile · web-savings · web-household · web-tips 통과 · `static:merge` 충돌 0 · 바꾼 세 파일 레이어 훅 rc 0 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 떠 있는 운영 웹(3100 · 3002 · 3006) | 새 문구는 다시 빌드해야 보인다 — 다른 작업이 같은 트리를 고치는 중이라 손대지 않음 | 머지 뒤 `ops/salt.sh web prod` |

| 화면 2회차 | 충족 | 2회차(2026-12-18 14:3x, 운영 3100 · 임시 계정 초대 → 가입 → `/m/login` 로그인 → 앱 계정 삭제, 남은 행 0): BFF 패널 LPT `usual · fallback` 사실 18(Livepeer GitHub 릴리스) · BTC `now` · ZEC · CAP `none · empty` · 토큰 없음 401. 화면 데스크톱 1440 · 휴대폰 390 — LPT 칸에 릴리스 사실 3줄, CAP 칸 '이 종목은 아직 쓸 수 있는 공시 · 기사 원천이 없어요'(오류 색 0) · 콘솔 오류 0 |