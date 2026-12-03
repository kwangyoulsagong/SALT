---
id: FE-REQ-054
feature: F015
area: frontend
kind: UI
title: "공통 > 앱 내비게이션(하단 탭 · 머리 · 데스크톱 왼쪽 레일) + zone 이동 UI 정의"
priority: high
labels: [UI 정의, 공통]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-home-onboarding.md
---

## Summary

앱 내비게이션(`@repo/ui/app-navigation`)의 하단 탭 · 머리 · 데스크톱 왼쪽 레일의 배치와 크기, zone 사이 이동 표시를 정의한다. zone 이 5개라 하단 탭이 가장 잦은 zone 간 이동이다(`ADR-005` §3).

탭 · 머리를 한 컴포넌트 `AppNavigation` 으로 만들고, 이동은 미리 렌더 · 문서 간 전환으로 가린다. 공개 화면(로그인 · 온보딩) · 앱 웹뷰에는 내비게이션이 없다.

## Layout Explanation

### 탭 구성 (FR-1)

| 항목 | 표시 |
|---|---|
| 탭 | 4개 — 홈 · 저축 · 가계부 · 투자 |
| 금융 팁 | 탭이 아니다 |
| 탭 한 벌 | `@repo/core/navigation` `APP_TABS`(앱과 같은 순서 · 이름 · 아이콘 이름) |
| 저축 아이콘 | 동전(W) `coin` |
| 아이콘 | 면 채운 단색 글리프(`AppNavigationIcon`) |
| 없는 곳 | 공개 화면(로그인 · 온보딩) · 앱 웹뷰 |

### 데스크톱 왼쪽 레일 (1024+) (FR-1)

#### Layout

| Property | Value |
|---|---|
| Width | 72px |
| Position | 왼쪽 고정(fixed) — 스크롤해도 top 0 |
| 본문 칸 왼쪽 여백 | 72px |

#### 레일 칸

| Property | Value |
|---|---|
| 칸 | 58px |
| 판 | 32px |
| 모서리 | 8px |
| 아이콘 | 16px |
| 라벨 | 12 / 500, 3단 |
| 선택 | 옅은 판 + 진한 아이콘 |
| 미선택 라벨 | 회색 700(6.45:1) |

### 하단 탭 (768~1023) (FR-1)

| Property | Value |
|---|---|
| Height | 56px |
| 칸 | 레일 칸 값을 이어 쓴다 |

### 머리 (FR-1)

#### Layout

| Property | Value |
|---|---|
| Height | 60px |
| 좌우 여백 | 24px |
| 메뉴 사이 | 8px |
| 링크 좌우 | 14px |
| 오른쪽 | 계정 메뉴 · 검색 |
| 가운데 | zone 메뉴 자리(`FE-REQ-069`) |

#### 본문 패널 면

| Property | Value |
|---|---|
| Color | `#FBFCFD` |
| Radius | 12px |
| Border | 안쪽 선 |
| Padding | 12px |
| 머리와 사이 | 4px |

### zone 이동 표시 (FR-2 · FR-3 · FR-4)

| 항목 | 표시 |
|---|---|
| 탭 링크 — 다른 zone | 대기 문구 없는 링크 — 탭 안에 "이동 중" 글자가 끼면 칸이 흔들린다 |
| 탭 링크 — 같은 앱 | 일반 이동 |
| 미리 렌더(`speculationrules`) | `eagerness: moderate`, 대상은 탭 4개 첫 화면만, 로그아웃 상태에서는 끔 |
| 문서 간 전환 | 모든 zone CSS 에 `@view-transition { navigation: auto; }` · 탭 · 머리에 같은 `view-transition-name` |
| 줄인 모션 | `prefers-reduced-motion` 이면 전환 없음 |
| 같은 zone 안 이동 | 본문 투명도 전환 — zone 을 넘는 이동은 문서 간 전환 그대로(첫 마운트는 움직이지 않는다) |

### 공용 청크 · 계측 (FR-5 · FR-6)

| 항목 | 값 |
|---|---|
| 공용 청크 | 모든 zone 이 같은 해시(`packages/config-next` 공용 프리셋 `zoneNextConfig`) — 운영 빌드는 공용 `/_next` 로 브라우저 캐시를 공유한다 |
| 계측 | zone 간 전환 시간 · prerender 적중률(브라우저별) — `performance.mark("salt:zone-nav")` |

### 도메인 색 토큰 (FR-7)

| 항목 | 값 |
|---|---|
| `tokens.colors.domain` | home · savings · household · invest · tips |
| 기존 색 | 변경 0 |
| 탭 | 쓰지 않는다(기준 레일처럼 단색) — 홈 카드 등 도메인 표지 자리 몫 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: 데스크톱(1024+) 도메인 내비는 2026-11-09 머리 글자 링크(`FE-REQ-067` D1 안 B `334084aa`)로 정했다가 2026-11-10 왼쪽 레일로 복원했다(`FE-REQ-069` `f193c6aa`). 이름은 `AppChrome` → `AppNavigation`(사용자 결정 2026-11-03 — "chrome" 은 브라우저 이름과 겹친다), 파일 이름도 `-APP-NAVIGATION`. 증권 앱 웹 아이콘 레일 실측값을 따랐고 위치는 사용자 결정으로 왼쪽
  - 구현(2026-11-03 done, `feat/fe-req-054-app-navigation`, 루트 `requirements/specs/done/MONEY-F2-app-navigation-slice.md`):
    - FR-1: 하단 탭 56(768~1023) · 머리 52(오른쪽 계정 메뉴 · 검색칸, 이후 60). 사용자 "저축 아이콘 별로야" — 선 아이콘을 면 글리프로 교체. 첫 화면이 없는 저축 · 가계부는 `readyBy`(056 · 057)까지 비활성 "준비 중"이었다가 닫힘
    - FR-2: 판정은 레지스트리(`activeAppTab` · `isCrossZonePath(href, ZONE_APP)`). 다른 zone 이면 `<a>`(`CrossZoneLink` 꼴), 같은 앱이면 `next/link`
    - FR-3: 문서 규칙 `[data-prerender-tab]:not([aria-current])` — 다른 zone 탭만. 로그인 표지 쿠키가 있을 때 마운트 뒤 붙인다
    - FR-4: 화면이 있는 zone(셸 · 투자) `<head>` `<style>`(vanilla-extract 가 이 규칙을 못 만든다). 빈 zone 3 은 화면 REQ(056~058) 때 같은 레이아웃
    - FR-5: 프리셋 `@repo/config-next` `zoneNextConfig` — zone 5 전부. 운영 빌드 공용 `/_next` + 합치기(`pnpm static:merge` · `scripts/merge-zone-static.mjs`, 5 zone · 324 파일 · 같은 내용 159 · 충돌 0). 이전: 셸 · 투자가 같은 해시 청크 9개(gzip 196KB)였으나 URL 이 `/_next/…` · `/investment-static/_next/…` 로 달라 캐시를 공유하지 못했다(셸 → 투자에서 같은 이름 청크 5개 · 117 KB 재다운로드). `ADR-005` 규칙 7 개정(사용자 "그것도 ㄱㄱ") · `OPS-001` FR-12 · `microfrontend.md` §0 · §2-7 · §3 · §5. `5c7218e9`
    - FR-6: 계산 `@repo/core/navigation`(테스트) · 기록 `performance.mark("salt:zone-nav")`. 수집처는 없다(관측성 배포 시 — `OPS-001` FR-9 · FR-12 로 넘김, 이 REQ 의 수용 기준이 아니다). 결함 수정 `168b0c65` — prerender 로 도착하면 마운트가 누르기 전이라 계측이 비었다 → 활성화(`prerenderingchange`) 뒤 읽는다
    - FR-7: `tokens.colors.domain` — 추가 11줄 · 삭제 0
  - 확인(done 당시): Chromium prerender 적중 — DevTools 세션이 붙어 있는 동안 시작된 prerender 만 꺼진다, 세션을 끊고 재면 운영 빌드 적중 10/10(`activationStart` > 0 · 계측 `prerendered: true`), 누름 → 보임 중앙 0~1ms(미적중 101 · 145ms) · 공용 청크 같은 청크 5개 캐시 · 네트워크 0 · WebKit 800 · 1280 왕복 4회 페이지 오류 0 · 넘침 0 · 규칙 붙지 않음 · 녹화 3경로 354프레임 레일 · 머리 빈 프레임 0 · 흰 번쩍임 0 · reduced-motion 3/3 `viewTransition` 없음(`pagereveal.viewTransition` 있음 3/3) · 기존 토큰 값 diff 0(`tokens/src/index.ts` 추가 11 · 삭제 0). 수용 기준 5/5
  - 근거 매핑: FEATURE-015 FR-8(FR-1 ~ FR-4) · FR-7(FR-7) · NFR 관측성(FR-6) · FR-5 는 해당 없음. 미리 렌더는 `<script type="speculationrules">` prerender. 한 origin 라우팅이 공용 청크를 한 경로로 서비스해야 캐시가 공유된다(`OPS-001` · `ADR-008`). 검증 `checklists/FE-REQ-054.md`
  - 계측 실측: dev Chromium 185~945ms · WebKit 111~385ms
- **2026-11-26**: **알림 벨 결함** — 벨이 일반 `ZoneLink` 라 다른 zone 에서 누르면 벨 칸에 "이동 중…" 이 붙어 머리가 깨지고 미리 그리기 없이 새로 떴다(사용자 "투자에서 알림 누르면 이동 중이 깨져 보여 · 새로 보여"). 크롬 링크 한 벌 `ChromeLink`(경로만 — prerender 표지 · 대기 문구 끔 · 계측) · `AppTabLink` 도 그것으로 · 기계 검사 `chromeLink.test.ts`. 루트 `requirements/specs/in-progress/F000-desktop-dashboard-slice.md`
- **2026-11-26**: 머리 52 → 60 · 좌우 16 → 24 · 메뉴 사이 2 → 8 · 링크 좌우 12 → 14 · 본문 패널 위 4(사용자 "헤더 사이 간격 더 늘려야"). 레일 · 하단 탭 무변경. 루트 `requirements/specs/in-progress/F000-desktop-dashboard-slice.md`
- **2026-11-26**: 걸침 — `FE-REQ-062`(`feat/fe-req-062-interaction-motion`): 같은 zone 안 이동 본문 투명도(`RouteMain`)를 더함 — zone 을 넘는 이동은 문서 간 전환 그대로(첫 마운트는 움직이지 않는다)
- **2026-11-20**: `FE-REQ-071` 짝(휴대폰 PWA zone) — `zoneNextConfig` 대상에 `mobile` 을 적음(코드 변화 없음)
- **2026-11-20**: 파일만 걸침 — `ADR-012`(RN 폐기 → 휴대폰 PWA `/m`): 이 REQ 파일의 주석 · 문서에서 지운 RN REQ 참조를 `ADR-012` 로 바꿨다(`apps/mobile` 레이어 규칙 · 훅 시험 케이스는 뺐다). 동작 변경 0. 루트 `requirements/specs/done/F019-s0-decision-slice.md`
- **2026-11-20**: 데스크톱 레일 `position: sticky` → `fixed` + 본문 칸 `margin-left: 72`(`feat/fe-req-048-home-card-preview`) — 사용자 "좌측 사이드바 고정". 긴 화면에서 sticky 가 같이 밀려 올라갔다(`/household` 레일 top −253 실측). 고친 뒤 스크롤해도 top 0(1317 · 1833 위치). 루트 `requirements/specs/in-progress/F000-home-dashboard-slice.md`
- **2026-11-19**: F003 v2 순서 3(`feat/f003-v2-s3-plan-screen`, 루트 `F003-v2-s3-plan-screen-slice.md`)이 이 REQ 의 파일을 걸침 — 머리 메뉴 시험에 `/plan` · `/planner`(아님) · 순서. 이 REQ 의 FR 은 그대로
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — `AppNavigation` 본문 칸에 패널 면(`contentPanel` — `#FBFCFD` · 모서리 12 · 안쪽 선 · 여백 12) · `data-app-navigation-content`(앱 웹뷰에서 면을 걷는 표지) · 머리 미선택 색을 토큰으로
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — `AppNavigationIcon` 에 `bell` 글리프(같은 면 채움 한 벌) · 탭 아이콘 무변경. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: 이 REQ 머리의 파일에 F006 코치 대화 1단계가 더해졌다(대화 경로 · 메뉴 한 줄 · 엔드포인트 등) — 이 REQ 범위 · 계약 변경 0. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-11-12**: 서버 S3c 브랜치(짝 — 루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): 공용 머리 프로필 메뉴의 로그아웃에서 빨강(`tone: "danger"`)을 뺐다 — 로그아웃은 다시 로그인하면 되돌아온다(사용자 2026-11-12). 동작 무변경
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/web-shared/src/layout/ProfileMenu.css.ts` — 유리막(`SignInGlass` · `SignInRequired`) · 머리 프로필 자리 "로그인"
  - `salt-microFe/packages/web-shared/src/layout/ProfileMenu.tsx` — 유리막(`SignInGlass` · `SignInRequired`) · 머리 프로필 자리 "로그인"
- **2026-11-10**: FR-1 레일 복원 — 11-09 머리 글자 링크(`FE-REQ-067`)를 되돌렸다(`FE-REQ-069` `f193c6aa`). 레일 칸 값 그대로 · 머리는 zone 메뉴 자리 · 레일 링크 zone 전환 적중 9/10
- **2026-11-10**: FR-6 다시 잼 — 머리 내비(`FE-REQ-067`) 뒤 운영 빌드 A/B · Chrome 157: 적중 10/10 · 누름→보임 중앙 2 · 1ms · 미적중 80 · 73ms(전 119 · 73) — 퇴행 0. 재는 법: 올린 직후(200ms 전) 세션을 끊는다
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `334084aa`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — FR-1 정정 — 1024+ 왼쪽 레일 → 머리 글자 링크(`FE-REQ-067` D1 안 B) · 전환 이름 `rail` 삭제 · `appTabs.ts` 주석
- **2026-11-09**: FR-1 정정 — 1024+ 도메인 내비 왼쪽 레일 → 머리 글자 링크(`FE-REQ-067` D1 안 B · `334084aa`). 전환 이름 `app-navigation-rail` 삭제. 판단은 `FE-REQ-067`
- **2026-11-05**: 금융 팁 S2b 확인 2회차(루트 `requirements/specs/done/MONEY-S2b-tips-quiz-diff-slice.md`) — 이 REQ 에 걸린 몫: `ZoneNavigation` 의 공개 경로 판정을 `@repo/core/auth` `isPublicPath` 로(같은 규칙 — 동작 무변경, `/home` · `/goals` 탭 4 · `/login` 0 실화면) (`cf93acb1`)
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: 팁 zone `next.config.js` 를 가계부와 같은 프리셋 꼴로(vanilla-extract). 금융 팁은 탭이 아니라 `AppShell` 을 쓰지 않는다(이 REQ 의 2026-11-03 메모 — 공개 화면 내비 · prerender 판단: 둘 다 없음)
- **2026-11-05**: **기존 결함 수정** `99efcd15` — 앱 머리(`viewTransitionName` → 쌓임 맥락)에 z-index 가 없어 계정 메뉴가 홈 카드에 깔렸다(로그아웃 불가, `5a86dafa` 부터). 머리에 `zIndex: sticky`(레일 · 하단 탭과 같은 규칙) · `@repo/ui` `viewTransitionStacking.test.ts` 가 모든 `.css.ts` 를 센다. 같은 브랜치에 셸 rewrites `/api/*` → BFF(`config-next` `shellRewrites`) · 로그아웃이 쿠키 지움을 기다린다(`ProfileMenu`)(`721063fc`). 루트 `requirements/specs/done/F000-cookie-session-slice.md`
- **2026-11-04**: 로고(`FE-REQ-051`) — 파일만 걸침(`25f182f6`): `ZoneNavigation` 이 `AppNavigation` `brand` 칸에 `HeaderBrand`(로고 → `/home`)를 넣는다 · `NAVIGATION_FRAME_MESSAGES.brandHomeLabel` 추가. 내비 동작 diff 0
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — 가계부 탭 `readyBy: null`(눌린다) · 탭 테스트("첫 화면 없는 탭" 목록 빈 배열) · zone 레이아웃 `AppShell` + `VIEW_TRANSITION_CSS`(`df45ae7d`)
- **2026-11-03**: MONEY-S1a — `11224e9a` — `APP_TABS` 저축 줄 주석을 "화면이 아직 없다" → "저축 zone 첫 화면 `/goals`"로(동작 무변경)
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`c60f5bfb`): 넘겨받은 몫 셋 닫음 — `APP_TABS` 저축 `readyBy: null` · 저축 zone 레이아웃 `AppShell` + `VIEW_TRANSITION_CSS` · `next.config.js` vanilla-extract. 탭 테스트 갱신
- **2026-11-03**: 브라우저 · 접근성 마감 `d80a7ac8` — 운영 빌드 Chromium · WebKit · Firefox: 로그인 → 탭 왕복 · 지금 탭 · 넘침 0 · 오류 0. 키보드: 홈 → 투자 → 계정 메뉴 → 본문, 포커스 테두리 2px, '준비 중' 탭 포커스 안 됨. **axe**: 레일 미선택 라벨 2.92:1(실측값 그대로 옮긴 것 — AA 미달) → 회색 700 6.45:1 로 고침. 남은 1건은 기존 `ProfileSection` 이메일 글자 2.18:1(main 에서도 같은 색 — 기존 색 일괄 변경 금지 규칙으로 이번엔 두고 `FE-REQ-047` 머리 재설계 몫). Firefox 는 macOS 기본 설정에서 Tab 이 링크로 가지 않는다(`accessibility.tabfocus=7` 로 확인) · dev 에서는 Next 개발 도구가 포커스를 잡아 운영 빌드로 쟀다
- **2026-11-03**: 독립 코드 리뷰(high) 10건 — 9건 수정 `378d8a1c`: ① 로그인 직후(같은 탭 soft 이동) 규칙 미삽입 → 경로마다 다시 확인 ② 탭이 `CrossZoneLink` 를 다시 씀(대기 문구만 끔) ③ 수정키 · 가운데 클릭은 계측 안 함 ④ 계측 단위 = 서비스하는 앱(`fromApp` · `toApp`) ⑤ 공개 화면 `bare` — 틀 유지 · 본문 트리 다시 만들지 않음 ⑥ `@repo/ui` 한글 기본값 제거(`label` 필수) ⑦ 합치기 `--out` 상대 경로 · 빈 값 · dev 산출물 감지 ⑧ 토큰 주석 위치 ⑨ 운영 기동 순서(빌드 → 합치기 → 기동) · `ZONE_STATIC` 빌드 · 기동 같은 값 문서화. **해당 없음 1건**: 숨은 prerender 페이지의 토큰 갱신 경쟁 → 로그아웃 — 리프레시 토큰이 회전하지 않아(`refreshSession.ts`) 동시 갱신이 둘 다 성공한다. 숨은 페이지가 데이터 연결을 미리 여는 것은 prerender 의 목적. 확인: 배치 25 넘침 0 · 일반/웹뷰 390 · 820 · 로그인 직후 규칙 0 → 1 · Cmd 클릭 표지 0 · 탭 안 대기 문구 0 · 운영 빌드 오류 0 · 404 0 · 수화 · 같은 청크 5 캐시 · prerender 4/4(`fromApp` · `toApp`). 번들(HTML 이 싣는 JS gzip, 최종 HEAD `378d8a1c`) +2.7~+9.3 KB
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — **퇴행 수정** `6ddcb284` — 내비 틀이 768 미만에서도 화면 높이를 잡아 일반 브라우저 390 에서 좁은 화면 안내가 844px 아래(빈 한 화면 뒤)에서 시작했다 → 0. 앱 웹뷰 태블릿(820)의 숨은 하단 탭 여백 56px → 0(일반 820 은 56 유지)
- **2026-11-03**: **done** — FR-1~7 · 수용 기준 5/5. 남은 둘(계측 수집처 · 배포 정적 저장소)은 배포 환경 몫 — `OPS-001` FR-9 · FR-12 로 넘겼다(이 REQ 의 수용 기준이 아니다). 루트 `requirements/specs/done/MONEY-F2-app-navigation-slice.md`
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 커밋 대조 — 저축 아이콘 동전(W)은 `423e3e9e`
- **2026-11-03**: FR-5 닫음 — 운영 빌드는 모든 zone 공용 `/_next`(dev 는 zone 별), 합치기 `scripts/merge-zone-static.mjs`(5 zone · 324 파일 · 같은 내용 159 · 충돌 0). 실측: 같은 청크 5개 캐시 · 네트워크 0(전 117 KB) · Chromium · WebKit 오류 0 · 404 0 · 수화 정상 · prerender 6/6. `ADR-005` 규칙 7 · `OPS-001` FR-12 · `microfrontend.md` §0 · §2-7 · §3 · §5
- **2026-11-03**: 미검증 닫기 — prerender 적중 10/10 · 녹화 깜빡임 0 · 운영 빌드 이동 시간 · 공용 청크 재다운로드 실측(5개 · 117 KB). 결함 1(prerender 도착 계측 누락) 수정 `168b0c65`. 수용 기준 5/5
- **2026-11-03**: 저축 탭 아이콘 돼지 저금통 → **동전(W)**(`coin`, 사용자 "돈 아이콘으로 바꿔 돼지 에바야"). `@repo/core/navigation` 아이콘 이름 · 스토리 · 디자인 시스템 인덱스 같이
- **2026-11-03**: 커밋: `1c4c3ee9`(탭 한 벌 · 계측 계산 · 도메인 색) · `5a86dafa`(`AppNavigation`) · `e0bce695`(zone 레이아웃 연결) · `7b8b1110`(설정 프리셋) · `4c234835`(면 글리프 · 레일 실측값) · `f6587a53`(기존 결함: 로그인 화면 비침). 사용자 결정 둘 — 이름 `AppNavigation` · 탭은 왼쪽 레일 + 면 글리프
- **2026-11-03**: 구현 · in-progress — 이름 `AppNavigation`(사용자 결정). FR-1~4 · 6 · 7 ✅ · FR-5 🟡(해시 같음 · URL 달라 캐시 공유 없음). 공용 레이아웃이 머리 프로필을 놓고 화면별 `ProfileMenu`(홈 · 투자) 삭제. zone 설정 5개를 프리셋으로. 실화면 5화면 × 800 · 1024 · 1280 · 1440 · 1600 넘침 0 · 앱 웹뷰 390 내비 0. 번들 실측(HTML 이 싣는 JS gzip) +2.7~+9.3 KB(최종 HEAD)
- **2026-10-30**: 신규(to-do)
