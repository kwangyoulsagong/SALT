# FE-REQ-043 체크리스트 — 좁은 화면 안내 (2026-09-30)

- REQ: `salt-microFe/requirements/specs/done/FE-REQ-043-narrow-screen-notice-ui.md`
- 커밋: `f2ae96c`(안내) · `c09ee6c`(카드 눌림 · main) · `60136f9`(앱 기본 버튼) · `206e219`(main 을 AppShell 하나로)

| FR | 위치 | 결과 |
|---|---|---|
| FR-1 CSS 로만 가름 | `app/ui/AppShell.tsx` · `NarrowScreenNotice.css.ts` `NARROW_MAX` | 390 · 360 · 767 × `/` · `/investments` · `/investments/BTC` 9조합: 안내만 보임 · 본문 `display:none` · 안내 밖 보이는 요소 0 · 가로 넘침 0. 768 · 1440: 안내 없음 · 본문 그대로 |
| FR-2 문구 | `shared/i18n` `NARROW_SCREEN_MESSAGES` | "거래" 0 · 휴대폰 그림 없음 |
| FR-3 스크린샷 · lazy | `public/narrow-screen/{investments,detail}.webp`(67 · 40KB, 고정 데이터 1440 × 900) | 좁은 화면에서 두 장 로드. 768 · 1440 에서 **요청 0건**(6조합) |
| FR-4 링크 복사 | `app/ui/CopyPcLinkButton.tsx` | 권한 허용: "링크를 복사했어요" · 클립보드 = 현재 URL. 거부: 실패 안내 |
| FR-5 버튼 대비 | `@repo/ui` `Button` primary(#7949FF) | 흰 글자 4.99:1(AA). 사용자 결정 2026-09-30 — 앱 기본 보라 |

- 레이아웃: 첫 실측에서 부모(높이 = 뷰포트 flex column)에 갇혀 카드가 눌렸다(360×740 125/363px) → `flexShrink: 0`. 재측정 카드 높이 = 내용 높이(382 · 363 · 408) · 잘림 0
- axe(moderate 포함): 좁은 화면 3폭 **0건**(첫 실측의 `landmark-one-main` 은 안내 루트 `<main>` 으로 해소)
- `pnpm check-types` · `pnpm lint` 5/5

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실기기(iOS Safari · Android Chrome) | 헤드리스 Chromium 만 | `QA-001` 로그인 QA(사용자) · **2026-11-17 `QA-001` →** 남음 — 설치 Chrome(헤드리스 아님) · 앱 웹뷰 UA 까지만, 실기기는 앱 착수(`RN-REQ-001`) 뒤 |
| 휴대폰에서도 본문이 뒤에서 렌더 · 조회된다 | CSS 로만 가르는 설계의 비용(서버는 폭을 모른다) | RN 앱(`RN-REQ-001`)이 생기면 휴대폰은 앱으로 |
| 실제 로그인 화면 스크린샷 | 고정 데이터로 찍었다 | 사용자가 캡처를 주면 교체 |

## `206e219` 뒤 재측정 (2026-09-30)

- 390×844 `/investments` 안내: 버튼 #7949FF · 흰 글자 4.99:1 · **페이지 전체 axe 0건** · 카드 · 캡처 온전
- 1440 에서 보이는 main 1개(AppShell) · 로그인 `/` 페이지 전체 axe 0건
- 같은 측정이 잡은 **이 변경의 부작용** — 종목 상세 `aside` 가 main 안이 되어 `landmark-complementary-is-top-level` → 오른쪽 열을 div 로. 그리고 기존 critical `aria-valid-attr-value`(`@repo/ui` Tabs 가 패널을 그리지 않을 때도 `aria-controls`) → 패널을 그릴 때만

## FR-6 앱 웹뷰 (`3c46f37`, 2026-09-30)

| 경우(390×844 · `/investments` · `/home`) | `data-embed` | 안내 | 본문 | 로드 중 안내가 보인 프레임 |
|---|---|---|---|---|
| 휴대폰 Safari UA | 없음 | 보임 | 숨김 | 전 프레임(기존과 같음) |
| + ` SALTApp/1.0.0` | `app` | **없음** | 보임 | **0/219 · 0/143** |
| 1440 데스크톱 | 없음 | 없음 | 보임 | 0 |
| + ` NotSALTApp/1` | 없음 | 보임(앱 아님) | 숨김 | — |

- 첫 페인트: `addInitScript` 의 MutationObserver · rAF 로 안내 노드가 들어오는 순간(29~41ms)부터 매 프레임 display 를 기록
- 콘솔: hydration · React 경고 0, pageerror 0 (503 은 막은 백엔드, 404 는 외부 폰트)
- `@repo/core` `isAppWebView` 테스트 2건

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실제 RN 웹뷰(`react-native-webview`)에서 UA 붙이기 | 앱이 없다 | `RN-REQ-001` (계약을 적어 뒀다) |
| 앱 웹뷰로 띄울 화면의 휴대폰 폭 레이아웃 | 어느 화면을 웹뷰로 쓸지 미정 | 화면이 정해지면 그 화면 REQ |

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`). 파일 5개(경로 이동 내용 무변경 3 · 수정 2 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 앱 내비게이션

- `AppShell` 이 본문을 앱 내비게이션으로 감싼다(`e0bce695`). 768 미만 안내 · main 랜드마크 하나 · 앱 웹뷰 안내 끔은 그대로 — 실측: 앱 웹뷰 390 에서 레일 · 하단 탭 · 머리 모두 숨김, 넘침 0
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행 · Storybook · 실화면(5화면 × 5폭 · 앱 웹뷰 · WebKit) — `salt-microFe/requirements/reports/checklists/FE-REQ-054.md` §2

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 커밋 대조

- 커밋 대조 — `@repo/ui` `AppNavigation` 스타일이 이 REQ 의 768 경계를 같이 쓴다(768 미만에는 레일 · 하단 탭 · 머리 없음, `5a86dafa` · `4c234835`). 안내 화면 무변경

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 퇴행 수정

- **퇴행 수정** `6ddcb284` — 내비 틀이 768 미만에서도 화면 높이를 잡아 일반 브라우저 390 에서 좁은 화면 안내가 844px 아래(빈 한 화면 뒤)에서 시작했다 → 0. 앱 웹뷰 태블릿(820)의 숨은 하단 탭 여백 56px → 0(일반 820 은 56 유지)
- 확인: 일반 390 · 웹뷰 820 · 일반 820 계산 스타일(안내 top · 여백 · 하단 탭 표시)

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 커밋 대조

- 커밋 대조 — `378d8a1c` 공개 화면용 `columnBare`(하단 탭 여백 없음) · 이 REQ 의 768 경계 그대로. 퇴행 수정은 `6ddcb284`

## 2026-11-03 — MONEY-F2 커밋 대조(d80a7ac8)

- `d80a7ac8` 레일 라벨 색만 — 768 경계 · 안내 무변경

- 2026-11-03 MONEY-S1b `cdeb5f7c` — 공용 문구 파일(머리에 이 REQ)에 `AMOUNT_INPUT_MESSAGES` 추가. web-shared check-types · zone 5 빌드 · 모노레포 lint


## 2026-11-05 — FE-REQ-013 FR-80 2단계 쿠키 세션

- 앱 머리(이 REQ 가 `AppNavigation.css.ts` 머리 주석 주인) — 계정 메뉴가 본문에 깔리던 것 `zIndex` 로 고침(`99efcd15`, `FE-REQ-054` 결함)
- 확인: check-types · lint · test · zone 4 빌드 · 훅 사후 실행 · 실스택 — `salt-microFe/requirements/reports/checklists/FE-REQ-013.md` 2026-11-05

## 2026-11-05 — 금융 팁 S2a(`MONEY-S2a-tips-content`)

- 몫: **제외 하나** — 공개 zone(`web-tips`)은 `PublicShell` 이라 768 미만 안내를 띄우지 않는다(`FE-REQ-058` FR-7). 문구 파일(머리 주인)에 `TIMELY_TIP_MESSAGES` 추가 — 기존 export 무변경
- 검증: 슬라이스 검증 그대로(`requirements/reports/checklists/MONEY-S2a-tips-content.md`) — 이 REQ 의 수용 기준은 바뀌지 않았다
- 미검증: 없음(이 몫 안)

## 2026-11-09 — 검색 모달 · 머리 내비(주인 `FE-REQ-066` · `067`)

- `AppNavigation.css.ts` 폭 주석 — 768 미만 안내 그대로(머리 · 하단 탭 없음). 390 웹뷰에서 검색 모달 358 폭 · 넘침 0
- 검증은 주인 체크리스트(실화면 네 zone × 네 폭 · 모달 흐름 · axe 0 · 모노레포 검증 · zone 빌드 다섯 · 훅 사후 실행)

## 2026-11-10 — 투자 머리 메뉴 · 레일 복원 · 포트폴리오(주인 `FE-REQ-069`)

- 확인은 `FE-REQ-069` 체크리스트(실화면 24칸 · 넘침 0 · axe 0 · 운영 빌드 · zone 전환 9/10)

## 2026-11-10 — F018 걸침

  - `salt-microFe/packages/web-shared/src/i18n/messages.ts` — 유리막(`SignInGlass` · `SignInRequired`) · 머리 프로필 자리 "로그인"

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)

## 2026-11-17 — F017 v4 순서 6 화면 정리(파일만 걸침)

- `@repo/core/embed` 에 `IN_APP_WEBVIEW` 선택자 — 앱 웹뷰에서만 패널 글자 13 · 누름 칸 44(`RN-REQ-032` FR-7). 좁은 화면 안내 규칙은 그대로
- 확인: `pnpm check-types` · `lint` · `test` 통과 · 투자 zone 운영 빌드 · 실화면 1440 · 390 · 360(임시 사용자 실로그인) — 본문 `FE-REQ-064` 체크리스트 같은 날 절
- 미검증: 없음(이 REQ 몫)

## 2026-11-18 F006 알림 화면(`feat/f006-alerts-screen`)

- 390 앱 웹뷰 가로 넘침 0
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 체크리스트 `requirements/reports/checklists/F006-alerts-screen.md`

## 2026-11-19 파일만 걸침(`WEB-perf-req-close-slice.md`)

- 청크 차단 실측: 거래 시트 · 뉴스 창 — 실패해도 화면 그대로 · 한 줄 · 다시 누르면 다시 받음(pass)

## 2026-11-20 `ADR-012`(`F019-s0-decision-slice.md`)

- 문구 "데스크톱으로 이동해 주세요" — `messages.ts` `NARROW_SCREEN_MESSAGES.prompt` 한 줄(pass · 화면 확인은 순서 1 이동 실측과 함께)
- FR-6 앱 웹뷰 계약 — 쓰는 앱이 없어졌다. 코드는 `FE-REQ-072` FR-4 까지 그대로

## 2026-11-20 `FE-REQ-072` 가 걸침

- 768 미만 안내에서 앱 웹뷰 예외(`data-embed`)를 뺐다 — 앱이 없다(`ADR-012`). 휴대폰은 `/m` 으로 이동, 대응표 밖은 안내 그대로
- 확인은 `FE-REQ-072` 체크리스트(390 · 360 휴대폰 UA 11화면 · main 과 나란히 데스크톱 11화면 · 영역 검증 · zone 여섯 운영 빌드)
- 미충족: 없음(이 REQ 몫 변경은 위 한 줄)

## 2026-11-26 `FE-REQ-062` 걸침

- [x] 본문 `main` 을 `RouteMain`(같은 zone 안 이동 때 본문 투명도)으로 — 768 미만 안내 · 랜드마크 하나 그대로 — 실화면 1440 15화면 · 390 4화면 · 줄인 모션 — 측정은 `checklists/FE-REQ-062.md`
