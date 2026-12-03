# FE-REQ-052 — zone = 도메인: 규칙 · 레지스트리 5 zone · lint 도메인 축 · web-tax 삭제 — 체크리스트

스펙: `salt-microFe/requirements/specs/done/FE-REQ-052-zone-registry-structure.md` · 2026-11-02
브랜치: `feat/fe-req-052-domain-zones` (base `main` `fba1f42a`) · 루트 슬라이스 `requirements/specs/done/MONEY-F0-domain-zones-slice.md`

## 1. FR ↔ 구현

| FR | 구현 | 상태 |
|---|---|---|
| FR-1 규칙 개정 | `.claude/rules/microfrontend.md`(2026-10-30) + §0 을 지금 상태로 다시 씀 · §3 설정 · §4 판정 문장 | ✅ 105줄 |
| FR-2 레지스트리 5 zone | `packages/core/src/zones/registry.json`(데이터) · `registry.ts`(TS) · `registry.cjs`(CommonJS). id `shell` · `invest` · `savings` · `household` · `tips`, 포트 3000 · 3002~3005, assetPrefix 4. 빠졌던 경로 `/search` → 투자, `/login` · `/onboarding` · `/settings` → 셸 | ✅ |
| FR-3 rewrites 생성 | 셸 `next.config.js` → `zoneRewrites(process.env)`. 경로 `fallback` · 자산 `afterFiles`. env `ZONE_<ID>_ORIGIN`. `TAX_ZONE_ORIGIN` 제거 | ✅ |
| FR-4 도메인 축 | `layer-rules.cjs` `checkDomainImport`(`cross-domain` · `shell-domain` · `foreign-domain`) · `checkLocation` `thin-zone`. 훅 `layer-check.mjs` 대상에 `packages/domain-*/src` 추가 | ✅ |
| FR-5 zone lint 레지스트리 전체 | `no-cross-zone-link` 가 파일의 앱(`apps/<app>`)으로 `registry.cjs` 에 묻는다. 앱 eslintrc 의 `zonePaths` 복사 삭제(옵션은 덮어쓰기용으로만 남김) | ✅ |
| FR-6 web-tax 삭제 | `apps/web-tax/**` 삭제 · `pages` 레지스트리 `tax` 삭제 · 문서(README 3 · CLAUDE.md · 규칙 4 · 스킬 2 · pm 지도) · `ADR-002` §3 행 · §5 닫음 | ✅ |
| FR-7 빈 zone 4 | `apps/web-{investment,savings,household,tips}` — `app/layout.tsx`(`data-zone` 표지) · `next.config.js`(assetPrefix = 레지스트리 값, basePath 없음) · `package.json` · `tsconfig.json` · `.eslintrc.json` · README | ✅ |
| FR-8 문서 | `salt-microFe/CLAUDE.md`(앱 · 명령 · 훅 케이스 수) · 루트 `CLAUDE.md` 서피스 행 · `layered-architecture.md` §1 서피스 · §3 금지 표 · §4 도메인 패키지 열 · §8 소비자 | ✅ |

## 2. 검증 (실행한 것만)

| 확인 | 결과 |
|---|---|
| `pnpm lint`(모노레포) | 8/8 성공 — 처음 `@repo/core` 가 `registry.cjs` 경고 3건으로 실패 → 파일 머리 주석으로 고침 |
| `pnpm check-types` | 8/8 |
| `pnpm test` | `@repo/core` 62(새 `registry.test.ts` 7) · `@repo/ui` 43 |
| `pnpm test:layer-check` | 차단 12(레이어 8 + 도메인 4) · 통과 7 |
| `pnpm build` | 5/5 — 도메인 zone 4 각 단독 빌드 · 공용 86 kB |
| 셸 번들(main 워크트리 빌드와 대조) | 공용 105 → **105 kB(0)** · `/search` 16.7 → 17 kB · `/onboarding` 첫 로드 152 → 153 kB · 나머지 0. 레지스트리 JSON 이 `shared/config` 로 들어온 몫 |
| ESLint 변이(stdin, 파일 쓰지 않음) | 셸 `<Link href="/household">` · `"/tips/abc"` 실패 · `"/investments"` 통과 · 셸 `@repo/domain-invest` → `shell-domain` · 저축 zone `<Link href="/home">` 실패 · 저축 zone `@repo/domain-invest` → `foreign-domain` · `apps/web-savings/src/features/**` → `thin-zone` |
| 도메인 간 import | 훅 실행 테스트 9번(`cross-domain`) + 상대 경로 우회(`../../../../../domain-savings/src`)도 `cross-domain` — `domain-*` 패키지가 없어 ESLint 경로는 패키지가 생길 때(같은 `layer-rules.cjs`) |
| 실기동 rewrites | zone 4 dev(3002~3005) + 셸 재기동: `/goals` · `/household` · `/tips` · `/coach` → 각 zone 404(`data-zone` 표지), `/investments` · `/investments/BTC` · `/goals/addgoals` · `/home` → 셸 200, `/tips-static/_next/...` 200. 확인 뒤 zone 4 dev 종료 · 셸 `ops/salt.sh restart web` |
| 훅 사후 실행 | Python 으로 쓴 `apps/web-*/app/layout.tsx` 4개 exit 0 |
| grep | `TAX_ZONE_ORIGIN` · `web-tax` — 코드 0, 활성 문서 0(지난 REQ · 체크리스트 · 회고 · `ADR-001`/`002` 본문 기록은 이력) |

## 3. 짝 영역 — 변경 없음

| 영역 | 왜 안 바뀌나 |
|---|---|
| BFF · 서버 | 요청 경로 · 응답 계약 무변경. 프록시는 프론트 셸 안 |
| `RN-REQ-032`(번들 이름) | 도메인 이름 = 레지스트리 `domain` 값(`invest` · `savings` · `household` · `tips`) — 문서와 같다, 코드 없음 |
| `ops/salt.sh` | 셸(3000)만 띄운다 — 빈 zone 은 서비스할 화면이 없다. 화면이 옮겨질 때 이름 표에 추가(`FE-REQ-053`) |
| `@repo/ui` | 무변경 — Storybook 빌드 대상 아님 |

## 4. 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| `domain-*` 패키지 안 FSD 레이어 축 · ESLint 설정 | 패키지가 아직 없다 — 도메인 축만 검사 | `FE-REQ-053` FR-1 |
| `ops/salt.sh` 에 zone 앱 기동 | 빈 골격이라 띄울 이유가 없다 | `FE-REQ-053`(투자 화면 이동) |
| prerender · 문서 간 전환 · ~~`AppChrome`~~ `AppNavigation` | 이 REQ 범위 밖 | `FE-REQ-054` · `FE-REQ-055` — **2026-11-03 구현(MONEY-F2)** |
| 운영 경로 라우팅(한 origin L7) | 배포 환경 미착수 | `OPS-001` |
| zone 앱 `next.config.js` 머리 주석의 경로 · assetPrefix 값 | 주석이라 레지스트리를 바꾸면 갈라질 수 있다(설정 값 자체는 레지스트리에서 읽는다) | 레지스트리를 바꾸는 REQ 가 같이 고친다 — 회고 Action |

## 후속 (2026-11-02, PR 본문 작성 중 발견)

- `.github/pull_request_template.md` 의 `web-tax` · `/tax` 확인 · "§2 세 조건" 줄을 도메인 zone 기준으로 고침. 세금 화면 면책 줄은 `ADR-002` 로 마스터 인덱스 §6 에서 이미 빠져 템플릿에서도 지움. 대조 검색 범위에 `.github/` 를 넣지 않아 놓쳤다

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 웹 글꼴 404 → `next/font` 같은 origin · body 기본 글꼴(`9725dd20`). 파일 4개(경로 이동 내용 무변경 0 · 수정 4 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 앱 내비게이션

- 빈 zone 3(저축 · 가계부 · 팁) `next.config.js` 를 프리셋으로(`7b8b1110`) — assetPrefix 는 여전히 레지스트리 값, 이미지 허용 · `NEXT_PUBLIC_ZONE_APP` 이 더해졌다(빌드 86 kB 그대로). 레지스트리 · lint 무변경. 빈 zone 레이아웃의 내비 · 전환은 화면 REQ(056~058) 몫 — 빈 zone `app/layout.tsx` 3개는 그 안내 주석만 바꿨다(`AppChrome` → `AppShell` · 전환 `<style>`)
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행 · Storybook · 실화면(5화면 × 5폭 · 앱 웹뷰 · WebKit) — `salt-microFe/requirements/reports/checklists/FE-REQ-054.md` §2

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 정적 경로

- 레지스트리 `assetPrefix` 뜻이 "dev 정적 경로"로 좁아졌다(`5c7218e9` · 주석) — 이 REQ 가 만든 규칙 7 의 운영 몫을 `ADR-005` 개정으로 바꿨다. 레지스트리 값 · lint · rewrites 무변경(dev 그대로)
- 확인: 운영 빌드 5 zone 합치기 충돌 0 · 오류 0 · 404 0(Chromium · WebKit) · dev 는 zone 별 prefix 그대로 — `FE-REQ-054` 체크리스트 §2

## 2026-11-03 — MONEY-F2(`FE-REQ-054`) 커밋 대조

- 커밋 대조 — 투자 zone `app/layout.tsx` 전환 `<style>`(`e0bce695`) · 빈 zone `app/layout.tsx` 3 안내 주석(`d5000140`) · `registry.json` `$comment` 에 assetPrefix 뜻(`28d51ed3`). 값 · lint 무변경

## 2026-11-03 — MONEY-S1a 저축 서비스 첫 판 · 저축 zone 첫 화면

- 이 REQ 에 걸린 몫(`c60f5bfb`): 레지스트리 `savings.hostedIn` `web` → `web-savings` · `hostedUntil` null · 레지스트리 테스트(`/goals/*` 셸 기준 cross-zone) · `microfrontend.md` §0 저축 행 닫힘
- 확인: Kotlin `./gradlew check` 56(저축 종단 10 · 경계 8 · 플랫폼 14 · 도메인 15 · 커널 9) · bootJar 로컬 운영 DB 기동 · 서버 build · lint · test 936 · test:layer-check · BFF build · test 351 · 모노레포 check-types · lint · test(core 83 · ui 43) · zone 5 운영 빌드 · 훅 사후 실행 · 실스택(BFF 4001 → Kotlin 4010 → 로컬 DB) · 실화면 3화면 × 4폭(1024 · 1280 · 1440 · 1600) 넘침 0 · 콘솔 오류 0 — 루트 `requirements/reports/checklists/MONEY-S1a-savings-calculator.md`

## 2026-11-04 — 가계부 S1a(`MONEY-S1-household-entry`)

- [x] 셸 3000 경유 `/household` → `data-zone=household` · 폭 1024/1280/1440/1600 + 웹뷰 390 넘침 0

## 2026-11-05 — 금융 팁 S2a(`MONEY-S2a-tips-content`)

- 몫: 빈 골격 `web-tips` 가 첫 화면을 서비스(`FE-REQ-058`) — 레이아웃 `PublicShell` · `app/tips/**` · `@repo/domain-tips` · tsconfig paths · vanilla-extract. 레지스트리 무변경(`hostedIn: web-tips` 그대로)
- 검증: 슬라이스 검증 그대로(`requirements/reports/checklists/MONEY-S2a-tips-content.md`) — 이 REQ 의 수용 기준은 바뀌지 않았다
- 미검증: 없음(이 몫 안)

## 2026-11-09 — 검색 모달 · 머리 내비(주인 `FE-REQ-066` · `067`)

- 투자 zone 레이아웃이 `@repo/domain-invest/pages/search` `SearchLauncher` 를 `AppShell` `headerSearch` 로 꽂는다 — 자기 zone 의 도메인만 import(규칙 그대로)
- 검증은 주인 체크리스트(실화면 네 zone × 네 폭 · 모달 흐름 · axe 0 · 모노레포 검증 · zone 빌드 다섯 · 훅 사후 실행)

## 2026-11-10 — 투자 머리 메뉴 · 레일 복원 · 포트폴리오(주인 `FE-REQ-069`)

- 확인은 `FE-REQ-069` 체크리스트(실화면 24칸 · 넘침 0 · axe 0 · 운영 빌드 · zone 전환 9/10)

## 2026-11-18 F006 알림 화면(`feat/f006-alerts-screen`)

- `registry.test.ts` 통과(core 305)
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 체크리스트 `requirements/reports/checklists/F006-alerts-screen.md`

## 2026-11-19 F003 v2 순서 3(파일 걸침)

- 레지스트리 invest `pathPrefixes` 에 `/plan` — 영역 검증 전체 pass(`pnpm check-types` · `lint` · `test` · BFF `npm test` · 투자 · 셸 zone 빌드)

## 2026-11-19 `FE-REQ-047` 데스크톱 틀이 걸침

- zone 루트 레이아웃 다섯에서 `next/font` 글꼴 변수를 뺐다(시스템 서체) — zone 구조 그대로
- 확인은 `FE-REQ-047` 체크리스트 2026-11-19 절(실화면 1440 · 900 · 390 앱 UA · 영역 검증 · zone 다섯 빌드)

## 2026-11-20 셸 포트 3100

- [x] 다섯 zone 다시 빌드 · BFF 재기동 뒤 `localhost:3100` 로그인 · 화면 · 웹소켓 `auth` 연결 확인 · BFF 612 · core 316 통과(상세 루트 `checklists/OPS-002.md`)

## 2026-11-20 `FE-REQ-071` 짝

- `registry.cjs` 에 `MOBILE_ZONE_APPS` · 도메인 zone 목록에서 표면 zone 을 뺌 — 검증은 `FE-REQ-071` 체크리스트(check-types · lint · test · zone 여섯 운영 빌드)

## 2026-11-20 `FE-REQ-072` 가 걸침

- zone 레이아웃(가계부 · 저축 · 투자 · 팁)에서 앱 웹뷰 첫 스크립트를 뺐다 — zone 레지스트리 · 경계 무변경
- 확인은 `FE-REQ-072` 체크리스트(390 · 360 휴대폰 UA 11화면 · main 과 나란히 데스크톱 11화면 · 영역 검증 · zone 여섯 운영 빌드)
- 미충족: 없음(이 REQ 몫 변경은 위 한 줄)
