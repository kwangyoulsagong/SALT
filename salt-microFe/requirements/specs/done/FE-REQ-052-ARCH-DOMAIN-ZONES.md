---
id: FE-REQ-052
area: frontend
kind: ARCH
title: "공통 > zone = 도메인 구조 정의 — 규칙 개정 · 레지스트리 5 zone · lint 도메인 축 · web-tax 삭제"
priority: high
labels: [구조 정의, 공통]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-005-domain-zones.md
---

## Summary

`ADR-005`(zone = 도메인)를 실행되는 규칙으로 만드는 구조를 정의한다. 화면은 아직 옮기지 않는다(`FE-REQ-053`).

아키텍처 변경이라 단일 커밋으로 가둬 revert 지점을 하나로 한다(PR 규칙 §4). `.claude/rules/` 변경이 있어 PR 계약 변경 항목이다.

---

## Requirements

### 규칙 개정 (FR-1)

- `.claude/rules/microfrontend.md` — §1 zone = 도메인 · §2 셸 책임 · §3 도메인 격리 · §4 zone 앱은 얇다 · §5 `CrossZoneLink` · §6 `AppNavigation`(옛 이름 `AppChrome`) · 동시 배포 · §7 prefix · assetPrefix 유일(`ADR-005` §2).
- `세 조건` · `탭으로 자르지 않는다` 문장은 지우고 ADR-005 를 링크한다. 200줄 이하.

### 레지스트리 (FR-2)

- `packages/core/src/zones/registry.ts` — zone 5개(`web` · `web-investment` · `web-savings` · `web-household` · `web-tips`) · 포트 3000/3002~3005 · 경로 prefix · assetPrefix.
- 빠진 셸 경로를 바로잡는다 — `/search` → 투자, `/onboarding` · `/login` → 셸.

### 셸 rewrites (FR-3)

- 셸 `next.config.js` rewrites 는 레지스트리에서 생성한다(손으로 쓴 `TAX_ZONE_ORIGIN` 제거).
- 각 zone origin 은 env `ZONE_<NAME>_ORIGIN`.

### lint 도메인 축 (FR-4)

- `packages/eslint-plugin-fsd/layer-rules.cjs` — `domain-*` ↔ `domain-*` import 금지 · `apps/web` → `domain-*` 금지 · `apps/web-*/src/{entities,features,widgets}` 금지.
- 쓰기 훅(`layer-check.mjs`)도 같은 표를 읽는다.

### zone 링크 lint (FR-5)

- `packages/eslint-plugin-zone` — 대상 경로를 `/tax` 하드코딩에서 레지스트리 전체로 바꾼다.

### web-tax 삭제 (FR-6)

- `apps/web-tax/**` · turbo 파이프라인 · 포트 표 · 문서에서 제거한다. `ADR-002` §5 열린 항목을 닫는다.

### 빈 zone 골격 (FR-7)

- 빈 zone 앱 4개(`app/layout.tsx` · `next.config.js`(basePath 없음 · assetPrefix) · `package.json`) — 화면 없음, 셸 rewrites 가 가리킬 수 있게.

### 문서 동기화 (FR-8)

- `salt-microFe/CLAUDE.md` · 루트 `CLAUDE.md` 서피스 표 · `layered-architecture.md` §4 슬라이스 레지스트리에 도메인 패키지 열을 둔다.

### 확인 기준

- lint 변이 3종(도메인 간 import · 셸 → 도메인 · zone 앱 안 features)이 각각 실패한다.
- 다른 zone 경로에 `next/link` 를 쓰면 lint 가 실패한다.
- `apps/web-tax` 0 · `TAX_ZONE_ORIGIN` grep 0.
- 셸 기동 후 `/goals` 등 4 경로가 각 zone 으로 rewrites 된다.
- 규칙 문서는 200줄 이하다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Acceptance Criteria · 계약 영향을 `확인 기준` · Changelog 로 옮겼다
  - 확인(done 당시): lint 변이 — 셸 → 도메인 · 남의 도메인 · zone 앱 안 features 는 ESLint stdin 변이로, 도메인 간은 훅 실행 테스트로(`domain-*` 패키지가 아직 없어 그 안의 eslint 설정이 없다 — 판정 함수는 같은 `layer-rules.cjs`) · 셸에서 `/household` · `/tips/abc`, 저축 zone 에서 `/home` 은 실패, 셸에서 `/investments` 는 통과(옮기기 전 `hostedIn`) · `/goals` · `/household` · `/tips` · `/coach` 는 `data-zone` 표지를 단 각 zone 404, 셸 화면(`/investments` · `/investments/BTC` · `/goals/addgoals` · `/home`)은 셸 200 · `microfrontend.md` 105줄. 체크리스트 §2
  - 계약: `.claude/rules/` 변경(PR 규칙 §5), RN `RN-REQ-032` 번들 이름
- **2026-11-20**: `FE-REQ-072` 가 걸침(`feat/fe-req-072-mobile-screens`) — zone 레이아웃(가계부 · 저축 · 투자 · 팁)에서 앱 웹뷰 첫 스크립트를 뺐다 — zone 레지스트리 · 경계 무변경. 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`
- **2026-11-20**: `FE-REQ-071` 짝(휴대폰 PWA zone) — `registry.cjs` 에 `MOBILE_ZONE_APPS` · 도메인 zone 목록에서 표면 zone 을 뺌
- **2026-11-20**: 로컬 셸 포트 3000 → 3100(사용자 "3000번 회사거 해야해서", 주인 `OPS-002`) — 이 REQ 파일에 박힌 3000 만 3100 으로(레지스트리 셸 `devPort` · BFF `WEB_ORIGINS` 기본값 `localhost:3100,127.0.0.1:3100` · 측정 안내 주소 · zone 이름 표 주석). 동작 변경은 포트뿐
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — zone 루트 레이아웃 다섯에서 `next/font` 글꼴 변수를 뺐다(시스템 서체) — zone 구조 그대로
- **2026-11-19**: F003 v2 순서 3(`feat/f003-v2-s3-plan-screen`, 루트 `F003-v2-s3-plan-screen-slice.md`)이 이 REQ 의 파일을 걸침 — 레지스트리 invest `pathPrefixes` 에 `/plan`. 이 REQ 의 FR 은 그대로
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — 레지스트리 셸 `pathPrefixes` 에 `/alerts` · 시험 두 줄(도메인 zone 에서 cross-zone · 셸에선 아님). 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-10**: 커밋 대조 — 위 `FE-REQ-069` 줄의 커밋 `29b9a212` · `f193c6aa`
- **2026-11-10**: 투자 zone 레이아웃이 `pages/investments` `InvestHeaderNav` 를 `AppShell` `headerNav` 로 꽂는다 · 레지스트리 투자 경로 `/portfolio`(`FE-REQ-069`)
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `b37bf890`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — 투자 zone 레이아웃이 `@repo/domain-invest/pages/search` `SearchLauncher` 를 `AppShell` `headerSearch` 로 꽂는다 — 자기 zone 의 도메인만 import(규칙 그대로)
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: 빈 골격 `web-tips` 가 첫 화면을 서비스(`FE-REQ-058`) — 레이아웃 `PublicShell` · `app/tips/**` · `@repo/domain-tips` · tsconfig paths · vanilla-extract. 레지스트리 무변경(`hostedIn: web-tips` 그대로)
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — 가계부 zone 이 골격 → 화면 서비스(`web-household` 레이아웃 `AppShell` · vanilla-extract · `domain-household` 경로 · README 정정)(`df45ae7d`). 레지스트리 값은 그대로
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`c60f5bfb`): 레지스트리 `savings.hostedIn` `web` → `web-savings` · `hostedUntil` null · 레지스트리 테스트(`/goals/*` 셸 기준 cross-zone) · `microfrontend.md` §0 저축 행 닫힘
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 커밋 대조 — 투자 zone `app/layout.tsx` 전환 `<style>`(`e0bce695`) · 빈 zone `app/layout.tsx` 3 안내 주석(`d5000140`) · `registry.json` `$comment` 에 assetPrefix 뜻(`28d51ed3`). 값 · lint 무변경
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 레지스트리 `assetPrefix` 뜻이 "dev 정적 경로"로 좁아졌다(`5c7218e9` · 주석) — 이 REQ 가 만든 규칙 7 의 운영 몫을 `ADR-005` 개정으로 바꿨다. 레지스트리 값 · lint · rewrites 무변경(dev 그대로)
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 빈 zone 3(저축 · 가계부 · 팁) `next.config.js` 를 프리셋으로(`7b8b1110`) — assetPrefix 는 여전히 레지스트리 값, 이미지 허용 · `NEXT_PUBLIC_ZONE_APP` 이 더해졌다(빌드 86 kB 그대로). 레지스트리 · lint 무변경. 빈 zone 레이아웃의 내비 · 전환은 화면 REQ(056~058) 몫 — 빈 zone `app/layout.tsx` 3개는 그 안내 주석만 바꿨다(`AppChrome` → `AppShell` · 전환 `<style>`)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 웹 글꼴 404 → `next/font` 같은 origin · body 기본 글꼴(`9725dd20`). 파일 4개(경로 이동 내용 무변경 0 · 수정 4 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-11-02**: **done** — FR-2~8 구현(브랜치 `feat/fe-req-052-domain-zones`). 설계 판단 둘: ① 레지스트리 데이터를 `registry.json` 하나로 두고 TS(`registry.ts`) · CommonJS(`registry.cjs`)가 같이 읽는다 — FR-5 의 "JSON 생성본" 대신 생성 단계 없이 계산 대조 테스트로 갈라짐을 막는다 ② **`hostedIn`** 칸 — 화면은 아직 셸에 있으므로 cross-zone 판정은 "그 화면을 지금 서비스하는 앱" 기준, 셸 rewrites 경로는 `fallback`(셸 라우트가 이긴다 — `afterFiles` 면 동적 라우트 `/investments/[symbol]` 을 가로챈다). 옮기는 REQ(`FE-REQ-053` · `056`)가 `hostedIn` 을 자기 앱으로 바꾼다. zone id 는 `default`/`tax` → `shell` · `invest` · `savings` · `household` · `tips`. 셸 공용 청크 105 → 105 kB
- **2026-10-30**: **FR-1 먼저 완료** — 사용자 "새로 생긴 아키텍처 규칙 다 싱크": `microfrontend.md` 를 ADR-005 로 개정(세 조건 · 탭 문장 삭제). 코드가 아직 2 zone 이라 §0 "지금 코드 상태" 표를 두고 FR-2~7 이 닫힐 때 행을 지운다. FR-8 일부(`salt-microFe/CLAUDE.md` · 루트 서피스 표 · `layered-architecture.md` 세금 행 · `fsd-pages.md` · `rn-microfrontend.md` 경계 기준). 되돌리기 지점(코드 단일 커밋)은 그대로
- **2026-10-30**: 신규(to-do)
