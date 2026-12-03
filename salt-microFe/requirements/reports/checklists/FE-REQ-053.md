# FE-REQ-053 — 투자 zone 분리 — 체크리스트

스펙: `salt-microFe/requirements/specs/done/FE-REQ-053-invest-domain-package-structure.md` · 2026-11-02
브랜치: `feat/fe-req-053-invest-zone-home-cards` (base `main` `166b6f49`) · 루트 슬라이스 `requirements/specs/done/MONEY-F1-invest-zone-home-cards-slice.md`

## 1. FR ↔ 구현

| FR | 구현 | 상태 |
|---|---|---|
| FR-1 | `20971abf` shared → `packages/web-shared` · `d8692621`(이름은 `7dbb0c56` 에서 `layout`) zone 공용 레이아웃 · `b00b0cea` 슬라이스 25개 → `packages/domain-invest`(369 R100) · `layer-rules.cjs` 패키지 안 레이어(`domain-*` entities~pages, `web-shared` = shared) · zone lint 가 `packages/domain-*` 를 그 zone 앱으로 | ✅ |
| FR-2 | `apps/web-investment/app/{investments,investments/[symbol],coach/report,coach/signals/[signalType],coach/settings,search}` · `not-found` · `investments/sitemap.ts`. 셸 라우트 삭제 + `invest.hostedIn` 한 커밋 | ✅ |
| FR-3 | 홈 투자 블록 → BFF 카드(`417076d8`) | ✅ |
| FR-4 | zone 안 이동 soft — FEATURE-006 이력 | ✅(문서) |
| FR-5 | WS 실시간 표 · 해설 SSE(투자 zone 페이지에서 스트림 직접 열어 main 과 같은 이벤트) | ✅ |
| FR-6 | 이동 실측(아래 §2) | ✅ |
| FR-7 | 주인 REQ 40곳 기록(루트 체크리스트 §3) | ✅ |

## 2. 검증 (실행한 것만)

| 확인 | 결과 |
|---|---|
| 모노레포 `check-types` · `lint` · `test` | 10/10 · 10/10 · core 62 · ui 43 |
| `pnpm --filter "./apps/web*" build` | 5/5 |
| `test:layer-check` | 차단 16(+4 패키지 안 레이어) · 통과 10 |
| 훅 사후 실행 | 바뀐 프론트 TS 502 · 서버 3 — 막힘 0 |
| 번들(main 워크트리 빌드 대조, First Load) | 셸 공용 105→103 · `/home` 178→169 · `/` 149→146 · 투자 zone `/investments` 154→159(최종 — 타일 수정 포함) · `/coach/*` 131→135 · 상세 138 같음 · 검색 156→157 |
| DOM 구조 대조(main 3100 vs 3000, 숫자 지움) | 상세 · 리포트 · 검색 · 404 차이 0 · `/investments` 는 시세 타일 수정분뿐 |
| 실화면(임시 사용자) | 홈 카드 → `/investments`(`data-zone=invest`) · `/settings` → `/coach/settings` · 잘못된 종목 404 · 7화면 × 1024~1600 가로 넘침 0 · 페이지 오류 0 |
| FR-6 이동(dev · 셸 프록시 · 5회 중앙) | Chromium 홈→투자 455 · 투자→홈 476ms / WebKit 447 · 562ms · 로드 시점 숫자 5/5 |

## 3. 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 운영 빌드 · 한 origin 라우팅에서 이동 시간 | 배포 환경 없음 — 위 값은 dev 서버 | `OPS-001` · `FE-REQ-054` FR-6 |
| prerender · 문서 간 전환 | 별도 REQ | `FE-REQ-054` |
| 해설 화면 버튼으로 시작 | 모든 종목 · 관점의 코치 게이트가 닫혀 있다(표본 부족, 서버 판정) — 스트림 연결은 직접 확인 | 게이트가 열리는 날(서버 채점) |

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 앱 내비게이션

- zone 공용 레이아웃(`@repo/web-shared/layout`)이 앱 내비게이션 · prerender 규칙 · 문서 간 전환 · 이동 계측을 갖는다(`e0bce695`). 프로필 메뉴는 화면별이 아니라 머리 한 자리(`<header>` → `<div>`, 메뉴 정렬 끝). 투자 zone `next.config.js` 는 프리셋(`7b8b1110`). 이 REQ 머리 블록의 "`FE-REQ-054` 전까지 그 레이아웃이 임시로 맡는다"가 닫혔다
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행 · Storybook · 실화면(5화면 × 5폭 · 앱 웹뷰 · WebKit) — `salt-microFe/requirements/reports/checklists/FE-REQ-054.md` §2

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 커밋 대조

- 커밋 대조 — `ops/salt.sh` 머리 주석(이 REQ 의 zone 별 dev 서버 줄 아래 운영 빌드 주의 두 줄, `9ef6dc92`). 주인은 `OPS-002`, 동작 무변경

- 2026-11-03 MONEY-S1b `cdeb5f7c` — web-shared 패키지(이 REQ 가 만든)의 lib 에 `readAmountInput` · `useAmountInputGuard` · `labelOr` 추가. web-shared check-types · zone 5 빌드 · 모노레포 lint


## 2026-11-05 — FE-REQ-013 FR-80 2단계 확인 단계(주석 정정)

- FE-REQ-013 FR-80 2단계 확인 단계: 이 REQ 가 주인인 화면 파일의 낡은 이유 주석("토큰이 `localStorage` 라 클라이언트")에 정정 문장(`95829941`, 주석만 · 동작 0). 서버 조회 이관은 `FE-REQ-013` FR-81(국내 주식은 약관상 대상 아님). 루트 `requirements/specs/done/F000-cookie-session-slice.md`
- 확인: lint · check-types(web · domain-invest) · 훅 사후 실행 · 실화면(해당 화면 200 · 401 미해결 0 · 수화 오류 0)

## 2026-11-05 — 금융 팁 S2a(`MONEY-S2a-tips-content`)

- 몫: 공용 레이아웃에 `PublicShell`(공개 zone 껍데기 — 로고 머리 + main, 앱 내비 · 안내 · prerender 없음) export 추가
- 검증: 슬라이스 검증 그대로(`requirements/reports/checklists/MONEY-S2a-tips-content.md`) — 이 REQ 의 수용 기준은 바뀌지 않았다
- 미검증: 없음(이 몫 안)

## 2026-11-06 — 서버 S2c notification(`MONEY-S2c-notification`) · `9cee4715` · `33e949e8` · `2fa68f61` · `f1a3c64c`

- 패널 한 줄 · 머리 주석 정정
- 검증: check-types · lint · 실화면
- 미검증: 없음(이 몫 안)

## 2026-11-06 — 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`)

- 투자 카드 href 값 그대로 `/investments`

## 2026-11-10 — 투자 머리 메뉴 · 레일 복원 · 포트폴리오(주인 `FE-REQ-069`)

- 확인은 `FE-REQ-069` 체크리스트(실화면 24칸 · 넘침 0 · axe 0 · 운영 빌드 · zone 전환 9/10)

## 2026-11-10 — F018 걸침

  - `salt-microFe/packages/domain-invest/src/pages/coach/ui/CoachSettingsBody.tsx` — 사람 · AI 칸 유리막(`SignInRequired`)

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## 2026-11-12 — 서버 S3c 내 데이터(짝)

루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`

| 바뀐 것 | 확인 |
|---|---|
| 셸 `/settings` 페이지에 패널 둘을 붙임(투자 링크 아래 — 지우기가 맨 끝) | 웹 타입 · lint · 셸 운영 빌드(worktree, `/settings` 153kB) · 실화면 390 · 1440 |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 없음 | — | — |

## 2026-11-13 — 서버 S3d(짝 — `MONEY-S3d-identity-classify-usage`)

- 이 REQ 몫: `ops/salt.sh` 웹 zone 줄에 `web-tips` 3005(이 REQ 줄은 그대로 — 같은 줄에 이름이 나란히 있다)
- 확인: `ops/salt.sh help` · `zsh -n`
- 미검증: 없음

## 2026-11-19 `FE-REQ-047` 데스크톱 틀이 걸침

- 셸 `src/app` 재수출에서 `FONT_VARIABLES` 를 뺐다 — `fonts.ts` 삭제(시스템 서체)
- 확인은 `FE-REQ-047` 체크리스트 2026-11-19 절(실화면 1440 · 900 · 390 앱 UA · 영역 검증 · zone 다섯 빌드)

## 2026-11-20 `FE-REQ-060` 3단계 금융 팁(`feat/fe-req-060-s3-tips`, 루트 `requirements/specs/in-progress/MONEY-desktop-tips-slice.md`)

- 몫: 설정 화면 `PageFrame` · `NavChevron` · `ZoneLink` import 를 `@repo/web-shared/ui/frame` 으로(동작 변경 0)
- 확인: 셸 운영 빌드 `/settings` 크기 변화 0 · 실화면 h1 · 넘침 0 · 콘솔 0
- 미검증: 없음(이 REQ 몫)

## 2026-11-20 셸 포트 3100

- [x] 다섯 zone 다시 빌드 · BFF 재기동 뒤 `localhost:3100` 로그인 · 화면 · 웹소켓 `auth` 연결 확인 · BFF 612 · core 316 통과(상세 루트 `checklists/OPS-002.md`)

## 2026-11-20 `FE-REQ-072` 가 걸침

- 셸 `@/app` 이 다시 열던 `EMBED_SCRIPT` 를 뺐다. 투자 화면 위치 무변경
- 확인은 `FE-REQ-072` 체크리스트(390 · 360 휴대폰 UA 11화면 · main 과 나란히 데스크톱 11화면 · 영역 검증 · zone 여섯 운영 빌드)
- 미충족: 없음(이 REQ 몫 변경은 위 한 줄)

- 2026-11-20 걸침(`FE-REQ-076` 1단계): 셸 `/settings` 를 카드 판으로 — 패널 내용 그대로 — 검증은 `checklists/FE-REQ-076.md`
