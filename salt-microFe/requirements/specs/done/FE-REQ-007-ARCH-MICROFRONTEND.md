---
id: FE-REQ-007
area: fe
kind: ARCH
title: "공통 > 마이크로프론트엔드 구조 정의 — Module Federation(nextjs-mf) → Next.js Multi-Zones"
priority: critical
labels: [구조 정의, 공통, architecture, microfrontend, multi-zones, app-router, migration]
created: 2026-09-09
revised: 2026-12-03
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
---

## Summary

`@module-federation/nextjs-mf` 를 제거하고 Next.js Multi-Zones 로 갈아타는 구조를 정의한다. 앱 3개(`shell` · `goals` · `investments`)를 `apps/web`(셸) + 도메인 zone 4(`web-investment` · `web-savings` · `web-household` · `web-tips`)로 재편한다 — zone = 도메인 5개(`ADR-005` · `FE-REQ-052`).

마이크로프론트엔드를 포기하는 것이 아니라 App Router 와 스트리밍 SSR 이 동작하는 방식으로 옮긴다. 조립 지점이 런타임 번들에서 요청 라우팅으로 옮겨가 zone 마다 자기 RSC · Suspense 스트리밍을 온전히 갖는다. 근거는 결정 문서 `ADR-001`.

## Requirements

### A. zone 구성

#### 셸 통합 (FR-1)

- `apps/shell` + `apps/investments` + `apps/goals` 를 `apps/web` 하나로 통합한다. default zone 이며 `assetPrefix` 를 갖지 않는다. (Must)

#### 셸 rewrites (FR-3)

- default zone `next.config.js` 의 `rewrites` 가 도메인 경로를 각 zone 도메인으로 보낸다. `destination` 은 scheme+도메인을 포함한 절대 URL이다.
- rewrites 는 레지스트리(`registry.json`)에서 생성하고 origin 은 env `ZONE_<ID>_ORIGIN` 으로 주입한다(`FE-REQ-052` FR-3). (Must)

#### 경로 유일 (FR-4)

- zone 간 경로는 유일하다. 두 zone 이 같은 경로를 서비스하지 않는다. (Must)

#### zone 간 링크 (FR-5)

- zone 간 링크는 `<a>` 를 쓴다. `<Link>` 를 쓰면 prefetch · soft navigation 이 동작하지 않는다.
- ESLint 규칙으로 강제한다 — `no-restricted-imports` 가 아니라 zone 경로 목록 기반 커스텀 규칙. (Must)

#### Federation 제거 (FR-6)

- `@module-federation/nextjs-mf` 의존성과 모든 `NextFederationPlugin` 설정을 제거한다. (Must)

#### zone 간 통신 (FR-7)

- `packages/message-event-bus` 를 제거한다. zone 간 통신은 URL 파라미터와 서버 상태로 한다. (Must)

#### Next 버전 (FR-8)

- Next.js 15+ 로 올린다. 15 미만에서는 정적 자산용 추가 rewrite 가 필요하다(공식 문서 명시) — 그 우회를 코드에 남기지 않는다. (Must)

### B. zone 추가 기준

#### 세 조건 (FR-10)

- 새 zone 은 세 조건을 모두 만족해야 한다 — ① 다른 zone 과 릴리스 주기가 다르다 ② 사용자가 다른 zone 과 자주 오가지 않는다 ③ 다른 zone 번들에 실려 갈 이유가 없는 무거운 코드를 갖는다. (Must)

#### 불확실하면 슬라이스 (FR-11)

- 세 조건 중 하나라도 불확실하면 같은 zone 의 FSD 슬라이스로 만든다. zone 은 되돌리기가 비싸다. (Must)

#### zone 목록 문서 (FR-12)

- zone 목록과 각 zone 의 근거를 `salt-microFe/.claude/rules/microfrontend.md` 에 표로 유지한다. (Must)

### C. 배포와 cross-zone 완화

#### Vercel 배포 (FR-20)

- 배포 대상을 확정한다. Vercel 이면 `@vercel/microfrontends` 를 도입해 루트 `layout.tsx` 에 `PrefetchCrossZoneLinksProvider` 를 넣고 확장 `Link` 로 cross-zone prefetch · prerender 를 켠다. (Must)

#### 자체 호스팅 (FR-21)

- 자체 호스팅이면 순수 Multi-Zones + 자체 프록시(default zone 의 `rewrites` 또는 nginx)로 하고, zone 간 hard navigation 을 그대로 안는다.
- 그 사실을 규칙에 적고 zone 진입 링크에 로딩 상태를 준다. (Must)

#### 로컬 개발 (FR-22)

- 로컬 개발에서 `rewrites` 의 `destination` 이 `localhost:<port>` 를 가리키게 한다. `pnpm dev` 가 zone 들을 동시에 띄운다. (Must)

#### Server Actions (FR-23)

- Server Actions 를 쓰면 `experimental.serverActions.allowedOrigins` 에 사용자 대면 도메인을 명시한다. 한 도메인이 여러 앱을 서비스하므로 필수다. (Must)

#### 기능 플래그 (FR-24)

- zone 별 릴리스가 어긋날 수 있으므로, zone 을 넘나드는 기능은 기능 플래그로 동시 활성화한다. (Should)

### D. 공유 코드

#### 토큰 패키지 (FR-30)

- `packages/tokens` — 플랫폼 중립 토큰 객체(순수 TS). 토큰 값을 객체로 빼고 웹은 그것으로 `createGlobalTheme` 을 만든다(`@vanilla-extract/css` 를 import 하지 않는다). (Must)

#### UI 패키지 (FR-31)

- `packages/ui` 는 웹 전용으로 유지한다. `feature/repo-ui-component` 브랜치의 44종(공개 subpath 83개)을 병합해 그대로 쓴다. 병합이 이 REQ 의 선행이다. (Must)

#### core 패키지 (FR-32)

- `packages/core` — FSD `entities` / `features` 의 `model` · `api` · `lib` 중 플랫폼 무관한 것. zone 들이 공유한다. (Should)

#### 공유 방식 (FR-33)

- zone 간 코드 공유는 workspace 패키지로만 한다. zone 앱이 다른 앱 `src/**` 를 직접 import 하지 않는다(도메인 축 추가 — `FE-REQ-052` FR-4). (Must)

### 비기능

| 구분 | 요구사항 |
|---|---|
| 성능 | zone 내부 이동은 soft navigation(리로드 없음). default zone 첫 페인트 예산은 `performance-frontend.md` 참조. 셸 ↔ 도메인 zone 전환은 `FE-REQ-054` FR-6 이 잰다 |
| 빌드 | `turbo build` 가 zone 5개를 빌드한다. turbo 캐시 outputs 를 `.next/**` 로 유지 |
| 되돌리기 | `nextjs-mf` 제거는 커밋 하나로 되돌릴 수 있게 단일 커밋으로 한다. 앱 통합은 별도 커밋 |
| 관측성 | zone 별 첫 페인트, cross-zone 이동 횟수, `rewrites` 프록시 지연을 측정한다 |

### 선행 · 후속 · 연동

| 구분 | 내용 |
|---|---|
| 선행 | `feature/repo-ui-component` 브랜치 병합(`@repo/ui` 44종) |
| 후속 | `FE-REQ-008`(App Router 스트리밍) → `FE-REQ-009`(FSD 전환). 순서를 바꾸면 라우트를 두 번 옮긴다 |
| 연동 | `RN-REQ-001` 이 `packages/tokens` 를 소비한다(FR-30 공동 선행) |
| 영향 없음 | `bff/**` · `salt-server/**` — 이 REQ 는 프론트 배포 구조만 바꾼다 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 아래 배경 · 결정 근거 · 확인 기준 · 정정 이력을 본문에서 Changelog 로 옮겼다
  - 정정 이력: 2026-10-29 전수 조사 — Open Q `apps/goals` 이관은 닫힘(`app/goals` 로 이관), 3탭 `/` · `/coach` · `/assets` 는 아직 없고 지금 라우트는 `/home` · `/investments` · `/coach/report` · `/goals` · `/onboarding`. 2026-11-02 `FE-REQ-052`(`ADR-005`) — zone 경계를 도메인으로 다시 그었다: `apps/web-tax` · `/tax` rewrites · `TAX_ZONE_ORIGIN` 삭제, 셸 `apps/web` + 도메인 zone 4, 레지스트리는 `registry.json` 하나, rewrites 는 생성(`ZONE_<ID>_ORIGIN`). Multi-Zones · `CrossZoneLink` · 공유 패키지 원칙은 그대로
  - 폐기: FR-2(`apps/web-tax` zone 신설 · `assetPrefix: '/tax-static'` · 담당 경로 `/tax/*`) — `apps/web-tax` 삭제로 도메인 zone 4 로 대체. FR-3 의 `/tax`, `/tax/:path+`, `/tax-static/:path+` rewrites · `TAX_ZONE_ORIGIN` 도 레지스트리 생성 · `ZONE_<ID>_ORIGIN` 으로 대체. 성능 행의 "세금 zone 진입 1회의 hard navigation 은 예산에서 제외"는 `FE-REQ-054` FR-6 으로 대체
  - 배경 — 버린 이유(확인된 사실 4): ① 공식 문서에 `App Router Not Supported`([Integration Overview](https://module-federation.io/integrations/framework/nextjs/), 공식 예제도 전부 Pages Router([Basic Example](https://module-federation.io/practice/frameworks/next/))) — 스트리밍 SSR(요구)과 MFE 유지(요구)를 지금 플러그인으로 동시에 만족시킬 방법이 없다 ② 같은 문서가 `Support for Next.js is ending`(근거 이슈 `module-federation/core#3153`) — 앞으로 올릴 REQ 100여 개와 모바일 앱이 유지보수가 끝난 빌드 플러그인에 묶인다 ③ App Router 와 붙이면 빌드가 깨진다 — `Compiling RuleSet failed: Expected condition but got falsy value`(Next 14.1 + App Router, [core#2122](https://github.com/module-federation/core/issues/2122)), 지원 요청 미해결([core#1183](https://github.com/module-federation/core/issues/1183)), 근본 원인은 Next 에 async boundary 가 없어 webpack 이 share scope 를 조율하는 동안 앱을 일시 정지시킬 수 없는 것([vercel/next.js#33327](https://github.com/vercel/next.js/discussions/33327)) ④ Pages Router 의 `getServerSideProps` 는 HTML 을 한 번에 내려 부분 스트리밍이 없다 — 홈 5블록 · 세금 콕핏 · 청구서처럼 소스가 여럿이고 지연이 제각각인 화면이 가장 느린 소스에 묶인다(상세 `FE-REQ-008`). 정정 기록: 처음에는 "FSD `pages` 레이어와 Next `src/pages` 가 충돌하므로 App Router 로 가야 한다"고 적었으나 틀렸다 — FSD 공식 Next.js 가이드는 라우팅 디렉터리를 루트에 두고 FSD 를 `src/` 에 두어 Pages · App Router 둘 다 해결하므로([FSD — Next.js와 함께 사용하기](https://feature-sliced.design/kr/docs/guides/tech/with-nextjs)) App Router 의 근거는 스트리밍 하나. 한 줄: `nextjs-mf` 를 유지하면 스트리밍 SSR 을 포기하고 지원이 끝난 플러그인에 남는다
  - 배경 — 후보 5개 비교(A. `nextjs-mf` 유지 · B. MF 2.0 + Rspack · C. Multi-Zones · D. Vite + MF · E. MFE 폐기): C 는 App Router 공식 · 스트리밍 SSR zone 별 온전 · 독립 배포 zone 단위 · 조립 지점 요청 라우팅 · 유지보수 공식 문서 + Vercel Public Beta · 지금 코드 보존은 라우트 이관만 · 학습 · 운영 비용은 `assetPrefix` + `rewrites` 뿐. A 는 사실 1~4 로 탈락. B 는 Rspack 2.0 이 가장 가까웠으나(RSC 지시어 `"use client"` · `"use server"` 처리, MF `shared` export 레벨 tree shaking(`lodash-es` 에서 `debounce` 만 남기는 수준), 10k 벤치 프로덕션 캐시 1.4초 · 메모리 20% 감소, [Announcing Rspack 2.0](https://www.rspack.dev/blog/announcing-2-0)) RSC 지원이 "실험적 저수준 빌드 지원" · `rsbuild-plugin-rsc` 또는 수동 설정 · `next-rspack` 상태 미명시 · stability 선언 없음이라 REQ 100여 개와 모바일 앱의 기반으로 못 깔고, 빌드 툴체인 전담이 없어 실험적 조합을 감당할 인력이 없다는 것이 결정적. 다시 볼 조건: `next-rspack` 안정 선언 + `@module-federation/enhanced` 의 App Router 공식 지원 — 그때 도메인 zone 하나를 실험 대상으로 zone 단위 격리. D 는 Vite + `@module-federation/vite` 가 안정적으로 동작하나 Next 를 떠나면 SSR · 이미지 최적화 · 라우팅을 직접 만들어야 하고 비공개 · 초대제라 SEO 요구가 없어 얻을 것이 없다. E 는 사용자가 "모듈 페더레이션 그럼 최신방식으로 대체"를 명시해 요구 위반
  - 배경 — C 가 맞은 이유 4: ① 조립이 빌드가 아니라 라우팅에서 일어난다 — MF 는 런타임에 번들을 합쳐 share scope · 버전 정렬 · async boundary 가 문제가 되나, Multi-Zones 는 HTTP 경로를 프록시로 나눠 zone 이 평범한 Next 앱이다 ② 쓰던 방식이 이미 Multi-Zones 와 같았다 — 셸이 remote 의 페이지를 통째로 마운트(`apps/shell/src/pages/investments` · `components/Remote`), 잃는 기능 없음 ③ zone 경계가 실제로 하나 있다: 세금 콕핏(F002) — 방문 빈도 연말 + 신고 기간(5월) · 릴리스 이유 법령 파라미터 변경(시행일 · 세율 · 공제 · 기준일 · 거래세율) · 코드 무게 취득가액 lot 엔진 · 손실수확 솔버 · 환율 함정 탐지 · 결제 캘린더(세금은 홈의 `세금 D-Day` 한 줄에서 진입하고 방문 빈도가 낮아 hard navigation 1회가 치를 만한 대가였다. 이후 세금 zone 은 삭제되고 도메인 zone 으로 재편) ④ 탭으로 zone 을 자르지 않으면 대가를 안 치른다 — zone 간 이동은 hard navigation 이고 공식 지침이 "자주 함께 방문되는 페이지는 같은 zone 에 둔다". 3탭 IA(`홈` / `코치` / `자산`)를 zone 3개로 자르면 탭 전환마다 full reload 라 탭 경계로 자르지 않는다(이후 `ADR-005` 가 이 문장을 대체 — `FE-REQ-054` 의 prerender · 문서 간 전환으로 완화)
  - 확인 기준(done 당시 체크리스트): `apps/` 아래 `web` · `web-tax` · `mobile` 셋만(`shell` · `goals` · `investments` 없음 — 세금 zone 삭제 후 같은 확인은 도메인 zone 으로, `checklists/FE-REQ-052.md` §2) · `grep -rn "nextjs-mf\|NextFederationPlugin" salt-microFe --include="*.ts" --include="*.js" --include="*.json"` = 0(node_modules 제외) · `grep -rn "message-event-bus" salt-microFe/apps` = 0 · `/tax` 접근 시 세금 zone 응답 · 정적 자산 `/tax-static/_next/...` · `/` 에서 `/coach` · `/assets` 이동 시 full reload 없음(Performance 패널) · `/` 에서 `/tax` 이동은 hard navigation 이고 링크가 `<a>` · zone 간 경로 중복 0 · `packages/tokens` 가 존재하고 `@vanilla-extract/css` 를 import 하지 않는다 · `apps/web-tax` 가 `apps/web/src/**` 를 import 하지 않는다 · `pnpm build` 가 zone 5개 + `packages/*` 통과 · `pnpm dev` 가 zone 을 동시에 띄우고 `/tax` 가 로컬에서 프록시 · zone 목록 · 근거 표가 `microfrontend.md` 에 있다(세금 zone 행은 정정 2026-11-02 — 도메인 zone 으로). 검증 Trace: FR-1~2 디렉터리 + 빌드 · FR-3~4 `apps/web/next.config.js` `rewrites` 로 각 zone 응답 · FR-5 zone 경로에 `<Link>` 사용 시 lint 실패 · FR-6~7 grep 0 · FR-8 `next@^15`(`next --version`) · FR-10~12 `microfrontend.md` 표 · FR-20~24 cross-zone 이동 측정 · FR-30~33 import 그래프
  - 구현 메모: FR-30 은 당시 토큰이 `createGlobalTheme` 호출이라 RN 에서 import 가 불가능해 값을 객체로 빼고 RN 은 `StyleSheet` 를 만드는 것이 전제였다(RN 은 `ADR-012` 로 폐기). FR-32 `core` 는 두 zone 과 RN 이 공유하는 패키지로 정의했다. 산출물 Trace 의 `package.json` · 설정 파일은 FR-6~7 grep 0 으로 확인
  - 열린 질문(당시): 배포 대상이 Vercel 인가(FR-20 / FR-21 이 갈린다 — `@vercel/microfrontends` 의 cross-zone prefetch · 라우팅은 Vercel 네트워크 기능이고 Public Beta, 착수 전 확정 필요) · Next 14 → 15 업그레이드에서 깨지는 것(`next-i18next` 같은 의존성이 없어 위험 낮음, 실측 필요) · `apps/goals` 를 FSD 슬라이스로 이관할지(FEATURE-000 이 목표 저축 UI 를 변경 금지 목록에 넣어 이관이 기본) · zone 이 인증을 공유하는 법(같은 도메인이라 쿠키 공유 가능하나 토큰이 `localStorage`(`ACCESS_TOKEN_KEY`)에 있어 zone 간 공유가 안 된다 → 쿠키 기반 이전이 선행일 수 있다, `FE-REQ-013`(F000 API)에서 함께 다룸)
  - 출처: [Guides: Multi-zones — Next.js](https://nextjs.org/docs/app/guides/multi-zones) · [vercel-labs/microfrontends-nextjs-app-multi-zone](https://github.com/vercel-labs/microfrontends-nextjs-app-multi-zone) · [Vercel Microfrontends](https://vercel.com/docs/microfrontends)
- **2026-11-26**: 걸침 — `FE-REQ-062`(`feat/fe-req-062-interaction-motion`): 토큰 — 옛 `transitions`(속성 없이 쓰여 `transition: all`) 지움 · `motion.duration.hover` 0.2 · `loop` 1.5 · `easing.standard` · `staggerRow` 0.02 더함. zone 설정 · 레지스트리 변화 0
- **2026-11-20**: `FE-REQ-072` 가 걸침(`feat/fe-req-072-mobile-screens`) — `@repo/core/mobile` 에 휴대폰 표면 표지(`SURFACE_*` · `ON_MOBILE` · `MOBILE_ROOT`) · 휴대폰 주소 `MOBILE_ROUTES` · `toMobileHref`, 레지스트리 `mobileRedirects` 행 다섯 + `except` · `@repo/core/embed` 삭제(앱 웹뷰 UA 계약). zone 구조 · rewrites 무변경. 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`
- **2026-11-20**: `FE-REQ-071` 짝(휴대폰 PWA zone) — 레지스트리에 휴대폰 표면 zone `mobile`(`surface` · `/m` · 3006) · 대응표 `mobileRedirects` 를 더했다
- **2026-11-20**: 파일만 걸침 — `ADR-012`(RN 폐기 → 휴대폰 PWA `/m`): 이 REQ 파일의 주석 · 문서에서 지운 RN REQ 참조를 `ADR-012` 로 바꿨다(`apps/mobile` 레이어 규칙 · 훅 시험 케이스는 뺐다). 동작 변경 0. 루트 `requirements/specs/done/F019-s0-decision-slice.md`
- **2026-11-20**: `FE-REQ-060` 4단계 앱 웹뷰(`feat/fe-req-060-s4-webview-mobile`, 루트 `requirements/specs/done/MONEY-webview-mobile-slice.md`) — `@repo/tokens` 에 모바일 글자 토큰 `appType`(값은 `typography` 단 그대로) — 웹 어댑터 `vars` 로 그대로 올라간다. RN 이 같은 값을 본다
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — `@repo/tokens` 에 데스크톱 틀 토큰(`colors.desk` · `deskType`) · 바탕 `#F4F5F8` · 글꼴 네 키를 시스템 서체로 — 어댑터 구조(토큰 한 곳 → 웹 변수)는 그대로
- **2026-11-18**: 파일만 걸침(`feat/f006-alerts-screen`) — `@repo/tokens` `text.tertiary` 값만 `#656D76` 으로(대비, `FE-REQ-047` FR-13). zone 구조 무변경. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/core/src/auth/keys.ts` — 게스트 토큰 발급 · 읽는 사람 판정(사람 또는 게스트 — 게스트 토큰은 서명 비밀이 달라 사람 경로 401)
- **2026-11-05**: 금융 팁 S2b 확인 2회차(루트 `requirements/specs/done/MONEY-S2b-tips-quiz-diff-slice.md`) — 이 REQ 에 걸린 몫: `@repo/core/auth` 에 `isPublicPath` · `PUBLIC_PATHS` 에 `/tips`(공개 zone) (`cf93acb1`)
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 인증 키(FR-32) — 토큰 키를 `LEGACY_*`(이관용)로 · `REFRESH_COOKIE` · `SESSION_REFRESH_ROUTE` 추가(`721063fc`)
- **2026-11-04**: 로고(`FE-REQ-051`) — 파일만 걸침(`25f182f6`): `@repo/tokens` 에 `colors.brand.mark`(로고 은회색) · `BRAND_MARK`(로고 경로 — 토큰 객체 밖 export, 웹 테마 변수 대상 아님) 추가. 기존 토큰 값 diff 0
- **2026-11-03**: `@repo/core/auth` 에 `ACCESS_COOKIE` · `SESSION_ROUTE` — zone 은 셸과 같은 origin 이라 쿠키를 같이 받는다(이 REQ 의 "localStorage 라 zone 간 공유 안 됨" 주의의 첫 해소)(`0ef25f6b`)
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`c60f5bfb`): 저축 zone 이 실제 화면을 서비스 — zone 앱은 얇다(`app/` re-export · 레이아웃 · `next.config.js` 만). `/goals/addgoals` 는 저축 zone 의 리다이렉트
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — `CrossZoneLink` 에 `showPending`(대기 문구만 끄기) · `opensElsewhere`(새 탭 · 수정키 · 가운데 클릭 판정, 대기 상태와 계측이 같이 쓴다)를 더했다 — 앱 탭이 이 컴포넌트를 다시 쓴다(`378d8a1c`). 기존 호출부 동작 무변경(기본 `showPending: true`). 토큰 파일 주석 위치(`378d8a1c`)
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 커밋 대조 — 이 REQ 가 주인인 파일 둘이 더 걸렸다: `packages/tokens/src/index.ts` 도메인 색 추가(`1c4c3ee9`, 추가만) · `packages/core/src/zones/registry.ts` `assetPrefix` 설명(`28d51ed3`, 주석 — dev 만 쓴다)
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — FR-3 의 zone 별 assetPrefix 가 운영 빌드에서는 공용 `/_next` 로(`5c7218e9`, `ADR-005` 규칙 7 개정). dev · 셸 rewrites 무변경
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 셸 `next.config.js` 를 zone 공용 프리셋 `@repo/config-next` 로(`7b8b1110`). assetPrefix 없음 · rewrites 레지스트리 생성 · Server Actions origin · 이미지 허용 값 무변경(프리셋이 같은 값을 낸다 — 앱 디렉터리에서 설정을 불러 대조)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 코치 설정 `/settings` → `/coach/settings`(셸 `/settings` 는 링크 목록)(`08a3aabf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 웹 글꼴 404 → `next/font` 같은 origin · body 기본 글꼴(`9725dd20`) · 로그인 표지 쿠키 + 셸 미들웨어(로그인 상태 `/` → 서버에서 `/home`)(`562adfad`). 파일 6개(경로 이동 내용 무변경 1 · 수정 5 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-11-02**: `FE-REQ-052`(F0 zone = 도메인) — `apps/web-tax` 삭제 · 레지스트리 `registry.json`(TS · CommonJS) · 셸 rewrites 생성 · zone lint 가 레지스트리 전체를 본다. 머리 정정 블록 + FR-2 · 3 · 33 · 수용 기준 그 자리 정정
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-28**: `@repo/core/http` 진입점 `constants.ts` → `index.ts`(상수 + `apiError`, `2ff2ae6`). 두 zone · RN 이 같은 판정을 본다(FR-32 범위 확장)
