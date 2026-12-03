---
id: FE-REQ-009
area: fe
kind: ARCH
title: "공통 > FSD 6레이어 · 슬라이스 레지스트리 구조 정의 (공식 Next.js 가이드 방식)"
priority: critical
labels: [구조 정의, 공통, architecture, fsd, refactoring, layer-check, migration]
created: 2026-09-09
revised: 2026-12-03
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
reference: https://feature-sliced.design/kr/docs/guides/tech/with-nextjs
---

## Summary

`apps/web` · `apps/web-tax` · `apps/mobile` 의 내부 구조를 Feature-Sliced Design 으로 바꾸는 구조를 정의한다. 레이어 6개(`shared` → `entities` → `features` → `widgets` → `pages` → `app`)와 슬라이스 레지스트리를 두고, 레이어 위반을 쓰기 시점에 차단하는 훅을 붙인다.

Next.js 라우팅은 공식 가이드대로 프로젝트 루트에 두고 `src/` 의 FSD 를 re-export 한다. 슬라이스 이름은 서버 DDD 컨텍스트 이름과 동일하게 맞춘다.

---

## Requirements

### Next.js 통합

```
apps/web/
├── app/                          # Next.js 라우팅 (프로젝트 루트)
│   ├── layout.tsx                #   <html><body> 껍데기 + src/app 프로바이더
│   ├── page.tsx                  #   export { HomePage as default } from '@/pages/home'
│   ├── coach/page.tsx
│   ├── assets/page.tsx
│   └── api/<name>/route.ts       #   export { handler as GET } from '@/app/api-routes'
├── pages/                        # 빈 폴더 — App Router에서도 필수 (공식 가이드)
│   └── README.md
├── middleware.ts                 # 루트
├── instrumentation.ts            # 루트
└── src/
    ├── app/                      # FSD app 레이어 — 앱 초기화
    │   ├── providers/            #   React Query · Toast · Dialog · Theme
    │   ├── styles/               #   전역 스타일 · reset
    │   ├── api-routes/           #   Route Handler 로직 (루트 app/api 가 import)
    │   └── index.ts
    ├── pages/                    # FSD pages 레이어 — 라우트 셸
    │   └── home/{ui,model,lib,index.ts}
    ├── widgets/
    ├── features/
    ├── entities/
    └── shared/
```

```tsx
// app/page.tsx  (Next 라우팅)
export { HomePage as default, metadata } from '@/pages/home';

// app/api/ledger-import/route.ts
export { importLedger as POST } from '@/app/api-routes';
```

| 항목 | 내용 |
|---|---|
| 라우팅 위치 (FR-11) | Next 라우팅 파일은 프로젝트 루트(`apps/web/app/**`)에 둔다. `src/` 안에 라우팅을 두지 않는다 |
| re-export (FR-12) | 루트 라우팅 파일은 `@/pages/*` re-export 만 한다. 로직 · 데이터 접근 · 컴포넌트 정의를 두지 않는다 |
| 빈 `pages/` (FR-13) | App Router 를 쓰면 빈 루트 `pages/` 폴더를 둔다(공식 가이드 요구). `README.md` 로 이유를 남긴다 |
| Route Handler (FR-14) | Route Handler 로직은 `src/app/api-routes/` 에 정의하고 루트 `app/api/**/route.ts` 가 re-export 한다 |
| 루트 파일 (FR-15) | `middleware.ts` · `instrumentation.ts` 는 프로젝트 루트에 둔다 |
| 서버 조회 위치 (FR-16) | 서버 데이터 조회 · 캐싱/재검증 로직은 쿼리 정의와 같은 위치에 둔다. BFF 호출 래퍼는 `shared/api`, 슬라이스별 조회는 `entities/*/api` |

- 루트 `app/` 은 라우팅이고 `src/app/` 은 FSD 초기화다 — 이름이 같으므로 규칙 문서에 "루트 `app/` = 라우팅, `src/app/` = FSD 초기화"를 반복 명시한다.
- FSD 전환은 App Router 전환(`FE-REQ-008`)의 근거가 아니고 반대도 아니다 — 둘은 독립 결정이다.

### 슬라이스 레지스트리 — 세 서피스에서 같은 이름

새 슬라이스는 이 표에 먼저 추가한다. 웹 · 모바일은 하이픈 허용, 서버 컨텍스트는 하이픈 없이.

| 슬라이스 | 책임 | 웹/모바일 | 서버 컨텍스트 | 근거 기능 |
|---|---|---|---|---|
| `auth` | 초대 코드 검증 · 세션 · 토큰 갱신 | ✓ | `auth` | F000 |
| `ledger` | 거래 원장 · CSV import · 거래소 조회 키 · 원장 건강도 | ✓ | `ledger` | F001 |
| `portfolio` | 보유 · 포지션 · 평가금액 · 3자산군 합산 | ✓ | `portfolio` | F001 F006 |
| `market` | 시세 · 실시간 구독 · 차트 · 관심 종목 | ✓ | `market` | F000 |
| `coach` | 추천 · 점수 · 근거 3종 · 대화 · 성적표 · 피드백 | ✓ | `coach` | F004 F006 |
| `invoice` | 반사실 3트랙 · 거래별 귀속 · 편향 집계 | ✓ | `invoice` | F001 |
| `tax` | 취득가액 lot · 손실수확 솔버 · 환율 함정 · 스텝업 · 증빙 | ✓ | `tax` | F002 |
| `plan` | 밸류에이션 밴드 · 주간 적립 · 김프 · 실행 기록 | ✓ | `plan` | F003 |
| `indicator` | 지표 스냅샷 · 실패 이력(추천 렌더 게이트의 근거) | ✓ | `indicator` | F003 F004 |
| `fx` | 환율 원장 · 결제일 기준환율 | 표시만 | `fx` | F001 F002 |
| `goal` | 목표 저축 (변경 금지 목록) | ✓ | `goal` | F000 |
| `news` | 뉴스 목록 · 프리뷰 | ✓ | `news` | F000 |
| `notification` | 알림 2종 (세금 D-Day · 지표/추천 갱신) | ✓ | `notification` | F000 F002 |
| `device` | 디바이스 등록 · 푸시 토큰 · 앱 버전 게이트 | 모바일만 | `device` | F007 |

조합 슬라이스(`widgets`):

| widget | 엮는 것 | 근거 |
|---|---|---|
| `home-briefing` | portfolio + plan + coach + tax + invoice | F006 홈 5블록 |
| `coach-console` | coach + indicator + portfolio | F006 대화 + 추천 카드 |
| `asset-workspace` | portfolio + invoice + tax | F006 자산 탭 세그먼트 3 |
| `market-board` | market + news + indicator | F000 실시간 + 프리뷰 |
| `onboarding-flow` | auth + 도메인 선택(`SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4) | 온보딩 — 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝 |
| `pc-panel-grid` | `MovableGrid` + 위 widget들 | F006 PC 이진분할 배치 |

### 레이어 구조

| 항목 | 내용 |
|---|---|
| 6레이어 (FR-1) | `src/` 를 6레이어로 만든다: `shared`(0) · `entities`(1) · `features`(2) · `widgets`(3) · `pages`(4) · `app`(5) |
| 의존 방향 (FR-2) | 의존은 아래로만 흐른다. 상위 레이어 import 금지 |
| 같은 레이어 (FR-3) | **같은 레이어의 다른 슬라이스를 직접 import 하지 않는다.** 공통이 필요하면 아래 레이어로 내린다 |
| barrel (FR-4) | 모든 슬라이스에 `index.ts` barrel. 외부에서는 barrel 로만 접근한다 — `@/entities/tax/model/types` 같은 내부 경로 직접 참조 금지 |
| 세그먼트 (FR-5) | `model`(타입 · enum · 상수 · store) · `api`(조회/mutation) · `ui` · `lib`(헬퍼 · 훅) |
| `shared` (FR-6) | 슬라이스가 아니라 flat 세그먼트: `api` · `config` · `lib` · `model` · `ui` · `i18n`. 도메인 무관한 코드만 — `shared/lib/formatTaxDeadline.ts` 가 생기면 그건 `entities/tax/lib/` 의 것이다 |
| `shared/ui` (FR-7) | 최후의 수단이다. 컴포넌트가 필요하면 먼저 `@repo/ui`(83 subpath)를 확인하고, 없으면 디자인 시스템에 추가하는 것을 우선 검토한다 |
| `entities/*/ui` (FR-8) | 표시 전용이다. 이벤트 핸들러를 prop 으로 받되 그 안에서 mutation 을 부르지 않는다 |
| `entities/*/api` (FR-9) | 조회만. mutation 은 `features/*/api` 로 올린다 |
| `features` 이름 (FR-10) | 슬라이스 이름은 동사를 포함한다: `import-ledger` · `solve-harvest` · `ask-coach` · `complete-weekly-plan` · `add-goal` · `toggle-watchlist` |
| `widgets` (FR-17) | 조합만 한다. 비즈니스 로직이 생기면 `features` 로 내린다 |
| `pages` (FR-18) | 위젯 배치 + 라우트 파라미터 해석까지만 한다 |
| `app` (FR-19) | 앱 초기화만 한다: 프로바이더 · 전역 스타일 · Route Handler 로직. 화면을 두지 않는다 |

### 강제 수단

| 항목 | 내용 |
|---|---|
| 훅 (FR-20) | `.claude/hooks/layer-check.mjs` 를 이식한다. Edit/Write 직전에 레이어 · 슬라이스 위반을 검사하고 **exit 2 로 차단**한다. 규칙 표는 `layer-rules.mjs` 로 분리 |
| ESLint (FR-21) | 같은 검사를 ESLint(`packages/eslint-config`)에도 넣는다. 겹치는 것은 의도적이다 — 피드백 시점이 다르다(쓰기 시점 vs 에디터) |
| alias (FR-22) | `tsconfig` 에 `@/shared` `@/entities` `@/features` `@/widgets` `@/pages` `@/app` alias 를 정의한다. 다른 레이어 참조는 반드시 alias, 같은 슬라이스 내부는 상대 경로 |
| zone 간 import (FR-23) | 훅 규칙에 zone 간 import 금지: `apps/web-tax` 가 `apps/web/src/**` 를 import 하면 차단(`FE-REQ-007` FR-33) |
| RN ↔ 웹 (FR-24) | 훅 규칙에 RN↔웹 교차 import 금지: `apps/mobile` 이 `packages/ui`(vanilla-extract)를 import 하면 차단 |
| 루트 라우팅 파일 (FR-25) | 훅 규칙에 루트 라우팅 파일 제약: `apps/*/app/**` 과 `apps/*/pages/**` 에는 re-export 외의 코드가 올 수 없다 |
| 레지스트리 검사 (FR-26, Should) | 레지스트리 표에 없는 슬라이스 디렉터리 생성을 차단한다 |

### 이관 (점진적, 기능 정지 없이)

| 항목 | 내용 |
|---|---|
| 순서 (FR-30) | `shared` → `entities` → `features` → `widgets` → `pages` → `app`. 아래 레이어가 먼저 서야 위 레이어가 import 할 곳이 생긴다 |
| 1단계 `shared` (FR-31) | `constants/api.ts`(BASE_URL · END_POINTS · HTTP 상수) → `shared/config` + `shared/api`. 사용자 노출 문구를 `shared/i18n` 으로 모은다(`HTTP_ERROR_MESSAGE` · `TOAST_MESSAGES` 가 상수 파일에 섞여 있다) |
| 2단계 `entities` (FR-32) | 화면이 있는 것부터 — `market`(시세 셀 · 테이블 행), `portfolio`(보유 행), `goal`(목표 카드), `news`(기사 카드) |
| 3단계 `features` (FR-33) | FR-10 의 동사형 슬라이스 |
| 4단계 `widgets` (FR-34) | 조합 슬라이스 6개 |
| 5단계 `pages` (FR-35) | `home` · `coach` · `assets` · `tax` · `goals` · `onboarding` · `login` |
| 변경 금지 목록 (FR-36) | 홈 4블록 · 실시간 테이블 5컬럼 · 필터 3그룹 · 2컬럼 레이아웃 · **변동률 blink 2초** · 색 토큰(`#FF2E55` / `#1677EE` / `#007AFF` / `#F2F4F6`)은 파일이 옮겨질 뿐 렌더 결과가 같아야 한다. 이관 전/후 스크린샷 비교가 수용 기준 |
| 커밋 단위 (FR-37) | 슬라이스 단위 커밋으로 한다. 한 커밋이 여러 슬라이스를 건드리면 되돌릴 수 없다 |
| 껍데기 (FR-38, Should) | 이관 중 옛 경로에 re-export 껍데기를 두어 빌드를 유지하고, 슬라이스가 완성되면 껍데기를 지운다. 껍데기가 남아 있으면 done 이 아니다 |

### 인터페이스 정의

| 항목 | 내용 |
|---|---|
| 타입 위치 (FR-40) | 타입은 `{slice}/model/types.ts` 에 둔다. 데이터 구조 · DTO 는 `interface`, 열거값은 **`enum`**(문자열 리터럴 union 금지), `type` alias 는 두 개 이상 조합할 때만 |
| `any` (FR-41) | `any` 금지. 불가피하면 `unknown` + 타입 가드 |
| 요청/응답 이름 (FR-42) | `{Action}{Entity}Request` / `{Action}{Entity}Response` |
| BFF 뷰모델 (FR-43, Should) | BFF 뷰모델 타입은 BFF 가 소유한 계약이다. 프론트가 자기 이름으로 다시 정의하지 않고 `packages/core` 에서 공유한다 |
| 훅 (FR-44) | 커스텀 훅은 `lib/`(store 접근 훅은 `model/` 허용). 파일명 `use{동사}{명사}.ts`, 한 파일에 훅 하나, 반환 타입 명시 |

### 비기능

| 구분 | 요구사항 |
|---|---|
| 시각 동일성 | FR-36. 375px · 390px · 1440px 3뷰포트 스크린샷 비교 통과 |
| 번들 | barrel `export *` 체인이 tree-shaking 을 막지 않는지 확인. 이관 전/후 클라이언트 JS gzip 기록, 증가분 0 목표 |
| 빌드 | 각 슬라이스 커밋마다 `pnpm build` · `lint` · `check-types` 통과 |
| 문서 | 레지스트리 · 레이어 규칙을 `.claude/rules/layered-architecture.md` + `fsd-*.md` 6종에 둔다 |

### 의존 · 참조

- 독립 결정: App Router 전환(`FE-REQ-008`)과 순서 의존이 없다. 다만 라우트 파일을 두 번 만들지 않으려면 `FE-REQ-007` → `008` → `009` 순서가 싸다.
- 동시 진행: `SRV-REQ-006`(DDD 전환) — 슬라이스 · 컨텍스트 이름 축을 함께 확정한다.
- 후속: F001~F007 의 모든 FE · RN REQ 가 이 구조를 전제한다.
- 참조: [FSD — Next.js와 함께 사용하기](https://feature-sliced.design/kr/docs/guides/tech/with-nextjs) · `/Users/sagong-gwang-yeol/Desktop/DevAtlas/.claude/rules/fsd-*.md` · `.claude/hooks/layer-check.mjs`.

### 열린 문제

- `packages/core`(플랫폼 무관 `model` · `api` · `lib` 공유) 범위 — 웹과 RN 이 `entities` 전부를 공유할지 `model` 만 공유할지(`RN-REQ-001` 에서 확정).
- `store/redux`(auth · goals)와 `store/zustand`(ui)의 이관 위치 — FSD 에서 전역 상태는 슬라이스 `model` 에 둔다. auth 를 쿠키 기반으로 옮기면(`FE-REQ-008` Open Question) redux auth store 자체가 사라질 수 있다.
- `MovableGrid` 가 `packages/ui` 에 있는데 사용처가 PC 한 화면뿐이다 — `widgets/pc-panel-grid` 로 내릴지 관찰 대상.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 은퇴: 옛 3스텝 온보딩(초대 → 첫 보유 기록/계좌 → 적립·목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 2026-11-06 서버 S3a(루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`)로 은퇴 — 도메인 선택 → 첫 기록 → 끝(`FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4). `onboarding-flow` 위젯의 옛 설명 "F000 초대→계좌→적립 3스텝"은 은퇴. 열린 문제 `packages/mocks`(MSW) 위치는 MSW 2026-09-23 삭제로 닫힘(`packages/mocks` 없음)
  - 배경(관찰된 문제 4개): ① 폴더가 "무엇인지"로 갈려 있어 "무엇에 대한 것인지"를 못 찾는다 — 당시 `apps/investments/src` 는 `component/Investment/{ChangeRateCell,InvestmentFilterTabs,MarketPreview,PriceCell,RealtimeInvestment}` · `InvestmentsApp/{AnalysisGraph,MyInvestments}` · `TradingViewChart/` · `api/investments/` · `mock/investments/` · `hooks/api/` · `constants/{api.ts,investmentTabs.ts,queryKeys.ts,slice/}` · `store/{redux,zustand}` · `types/store/` 로, "실시간 시세"를 고치려면 다섯 군데(`component/Investment/RealtimeInvestment` · `api/investments` · `hooks/api` · `constants/api.ts` · `store/redux`)를 연다. 기능 7개(F000~F007)가 들어오면 `component/` 하나에 폴더 100개가 쌓인다 ② 의존 방향을 강제하는 것이 없다(`salt-microFe/CLAUDE.md` 규칙은 문서뿐) ③ 표시 컴포넌트와 상호작용이 섞여 있다(`MyInvestments.tsx` 가 데이터 표시 · 문구 · 레이아웃을 다 가짐) ④ 같은 도메인을 웹과 모바일이 각자 이름 붙일 위험(`component/Invoice` vs `screens/Bill`) — 슬라이스 이름을 세 서피스에서 같게 못 박는 것이 이 REQ 의 절반
  - 배경(후보 4개): A. 현재 유지 · B. 도메인 폴더 · **C. FSD** · D. Atomic Design. 기능 추가 시 열 폴더 5 / 1 / 1 / 컴포넌트 계층 전체, 이관 비용 0 / 중 / 높음 / 높음. A 는 문제 1~4 를 그대로 안아 기능 7개 시점에 버티지 못한다. B 는 `salt-microFe/CLAUDE.md` 가 제안하던 `src/domains/{portfolio,market,goal}` 로 방향이 맞고 싸지만 레이어가 없어 `domains/portfolio` 안 표시 컴포넌트의 mutation 호출과 도메인 간 import(`domains/invoice` → `domains/tax`)를 막을 수단이 없고, 우리 기능들은 서로 데이터를 공유(청구서 ← 원장 · 가격이력 · 편향 라벨 / 세금 ← 원장 · 환율 · 취득가액 lot / 적립 ← 지표 스냅샷 · 실패이력 · 김프 / 코치 ← 지표 · 성적표 · 실패이력 · 보유 · 편향)해 몇 달 뒤 전부 서로를 부르게 된다 — FSD 의 "같은 레이어의 다른 슬라이스를 import 하지 않는다. 공통이 필요하면 아래 레이어로" 가 막는 장치다. D 는 컴포넌트 크기로 나누는데 문제는 도메인과 의존 방향이고 `packages/ui`(83 subpath)가 이미 원자 컴포넌트를 담당한다
  - 배경(C 선택 이유 3개): ① 슬라이스 이름이 서버 DDD 컨텍스트와 1:1(`SRV-REQ-006` 이 같은 시점 — 웹 `features/invoice` · 모바일 `features/invoice` · 서버 `invoice/{domain,application,…}`) ② DevAtlas 에 FSD 규칙 5종 + `layer-check.mjs` 훅 + eslint 설정이 이미 돌고 있다 ③ Next.js 공식 통합 가이드가 있다
  - 배경(문제 보충): 문제 2 의 기존 규칙은 `CLAUDE.md` 의 "앱끼리 `apps/other/src/...` 를 직접 import 하지 않는다" · 문제 3 의 `MyInvestments.tsx` 문구에 `덜 썻어요` 오타 포함 · B 안의 기존 제안은 `CLAUDE.md` 의 `src/domains/portfolio` · `src/domains/market` · `src/domains/goal`. 위 디렉터리 도식의 `src` 는 FSD 코드 루트
  - 정정(초안): 초안은 "Next `src/pages` 가 FSD `pages` 레이어와 충돌하므로 App Router 로 옮겨야 해결된다"고 적었으나 틀렸다 — 공식 가이드는 라우팅 디렉터리를 프로젝트 루트에 두고 FSD 를 `src/` 에 두는 방식으로 해결하며 Pages Router · App Router 둘 다에 적용된다. App Router 의 근거는 스트리밍 하나이며 `FE-REQ-008` 이 측정으로 판정
  - 확인(done 당시) 수용 기준: `src/` 에 6레이어만 · 루트 `app/` 이 `@/pages/*` re-export 만 · 빈 루트 `pages/`(`README.md`) · Route Handler 로직이 `src/app/api-routes/` · `layer-check` 훅이 상위 레이어 import · cross-slice import · zone 교차 · RN↔웹 교차 · 루트 라우팅 파일 로직을 exit 2 로 차단(위반 케이스 8개 시험) · 슬라이스 내부 경로 직접 import 0건 · `entities/*/api` mutation 0건 · `entities/*/ui` mutation 호출 0건 · `features` 이름 전부 동사 포함 · 문자열 리터럴 union 열거값 0건 · `any` 0건 · 레지스트리 표에 없는 슬라이스 0건 · 사용자 노출 문구가 `shared/i18n` · 이관 전/후 스크린샷 3뷰포트 동일 · re-export 껍데기 0건 · `pnpm build` · `lint` · `check-types` 통과
  - 추적: FR-1~10 · 17~19 6레이어 디렉터리(구조 검사 스크립트) · FR-11~16 루트 `app/` · `pages/` · `src/app/api-routes`(라우트 순회 200 + re-export 만 확인) · FR-20~26 `layer-check.mjs` · `layer-rules.mjs` · eslint(위반 케이스 8개) · FR-30~38 슬라이스별 커밋(커밋 로그 + 스크린샷) · FR-40~44 `model/types.ts`(grep `any` · 리터럴 union)
  - 열린 문제(당시): 소스 `packages/mocks`(MSW) 위치 — 슬라이스별 `api/mock` 으로 내릴지 `shared` 에 둘지. FSD `app` 레이어와 Next 루트 `app/` 디렉터리 이름이 같다는 혼동(공식 가이드가 그렇게 하라고 함)
  - 전수 조사(2026-10-29): 현재와 다른 서술 정정(머리 블록)
- **2026-11-26**: 레이어 규칙 표에 feature 슬라이스 `browse-explanation-days` 등록(`FE-REQ-079`)
- **2026-11-20**: `FE-REQ-072` 가 걸침(`feat/fe-req-072-mobile-screens`) — 레이어 규칙에 도메인 패키지 `mobile` 레이어(pages 의 형제 · `mobile-pages` 차단 · 레지스트리 여섯) · 위젯 `goal-tools` · 배럴 밖 입구 다섯 — 훅 시험 차단 22 · 통과 15. 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`
- **2026-11-20**: `FE-REQ-071` 짝(휴대폰 PWA zone) — layer-check 시험 케이스 +5(휴대폰 zone 3 · 배럴 밖 입구 2)
- **2026-11-20**: 파일만 걸침 — `ADR-012`(RN 폐기 → 휴대폰 PWA `/m`): 이 REQ 파일의 주석 · 문서에서 지운 RN REQ 참조를 `ADR-012` 로 바꿨다(`apps/mobile` 레이어 규칙 · 훅 시험 케이스는 뺐다). 동작 변경 0. 루트 `requirements/specs/done/F019-s0-decision-slice.md`
- **2026-11-20**: `FE-REQ-060` 3단계 금융 팁(`feat/fe-req-060-s3-tips`, 루트 `requirements/specs/in-progress/MONEY-desktop-tips-slice.md`) — 레이어 표에 features `tips-for-me` · `@repo/web-shared/ui/frame` 입구 예외(서버 페이지 틀 — 배럴의 클라이언트 모듈을 끌지 않는다, `fsd-shared.md` · `layer-rules.cjs`) · 훅 시험 통과 케이스 11
- **2026-11-19**: F003 v2 순서 3(`feat/f003-v2-s3-plan-screen`, 루트 `F003-v2-s3-plan-screen-slice.md`)이 이 REQ 의 파일을 걸침 — 레지스트리에 페이지 `plan` · 위젯 `weekly-plan`(엔티티 `plan` · 기능 둘은 이미 있었다). 이 REQ 의 FR 은 그대로
- **2026-11-18**: F006 포지션 2단계 짝(`feat/f006-position-trades`, 파일만 걸침) — 페이지 레지스트리(`layer-rules.cjs` `pages`)에 `portfolio-transactions` 한 줄 — `/portfolio/transactions`. 레이어 검사 시험(차단 16 · 통과 10) 통과
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — 페이지 레지스트리(`layer-rules.cjs` `pages`)에 `alerts` 한 줄. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: 페이지 레지스트리(`layer-rules.cjs` `pages`)에 `coach-chat` 한 줄 — `/coach/chat`(F006 대화). `coach` 배럴과 나눠 리포트 · 설정 첫 로드 156 → 149 kB. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-11-13**: 서버 S3d 짝(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`) — `layer-rules.cjs` features 레지스트리에 `read-privacy`(저장하는 것 · AI 로 가는 것 읽기)
- **2026-11-13**: F017 v4 1e 짝(`FE-REQ-064` · `BFF-REQ-052`) — `layer-rules.cjs`(머리 주인) 위젯 `scenario-panel` 더함 · 기능 `explain-symbol` 뺌(슬라이스 삭제). 동작 변경은 그 자리뿐
- **2026-11-12**: 서버 S3c 내 데이터(짝 — 루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): FSD 레지스트리(`layer-rules.cjs`)에 기능 슬라이스 둘(`export-my-data` · `delete-account`). 이 REQ 몫 기능 변경 0
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: `layer-rules.cjs` 에 feature 슬라이스 `check-trade-odds` 등록. 레이어 규칙 무변경. 주인 REQ 는 `FE-REQ-064` · BFF `BFF-REQ-052` · 서버 `SRV-REQ-053`
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/domain-invest/src/widgets/market-board/model/tabs.ts` — "국내 소유자 전용" 주석 정정(`ADR-011`)
- **2026-11-10**: 커밋 대조 — 위 `FE-REQ-069` 줄의 커밋 `f193c6aa`
- **2026-11-10**: 페이지 슬라이스 레지스트리에 `portfolio`(`FE-REQ-069`)
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): 레지스트리(`layer-rules.cjs`) features 에 `choose-domains` · `arrange-home`, `skip-onboarding-step` 은 만들지 않음 `c1baa77a`
- **2026-11-05**: 금융 팁 S2d(`MONEY-S2d-tips-my-numbers`, 루트 `requirements/specs/done/MONEY-S2d-tips-my-numbers-slice.md`) — 이 REQ 에 걸린 몫: 레이어 표에 features `read-my-numbers` + `fsd-features.md` 표 · 지연 로딩 잎은 배럴에 올리지 않음(자리 컴포넌트만, `c7508e54`)
- **2026-11-05**: 금융 팁 S2b(`MONEY-S2b-tips-quiz-diff`, 루트 `requirements/specs/done/MONEY-S2b-tips-quiz-diff-slice.md`) — 이 REQ 에 걸린 몫: 레이어 표에 features `answer-quiz` · pages `quiz-cards` + `fsd-features.md` · `fsd-pages.md` 표(`d59efa9c`)
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: FSD lint 플러그인에 규칙 하나 `@repo/fsd/no-client-enum-export`("use client" 파일의 enum 금지 — 서버에서 undefined) · 레이어 표에 엔티티 `tip` · 페이지 `tips` · `tip-detail`
- **2026-11-05**: 가계부 S1h — 레지스트리 코드(`layer-rules.cjs`)에 features `manage-revolving` · `record-gift` · `set-occasion-envelope` · pages `revolving` · `people` + `fsd-features.md` · `fsd-pages.md` 표(`38ed6518`)
- **2026-11-05**: 가계부 S1g — 레지스트리 코드(`layer-rules.cjs`)에 pages `story` · features `share-story` + `fsd-features.md` · `fsd-pages.md` 표 · `canvas.md` 화면 밖 내보내기 한 줄(`1c46db88`)
- **2026-11-05**: 가계부 S1f — 레지스트리 코드(`layer-rules.cjs`)에 features `manage-categories` + `fsd-features.md` 표(`3269eef3`) — 훅이 등록 전 쓰기를 막아 표부터 고쳤다
- **2026-11-04**: 가계부 S1e — 레지스트리 코드(`layer-rules.cjs`)에 features `find-fixed-cost` + `fsd-features.md` 표(`b1d14ed6`)
- **2026-11-04**: 가계부 S1d — 레지스트리 코드(`layer-rules.cjs`)에 features `start-challenge` · `track-challenge` · pages `challenges` + `fsd-features.md` · `fsd-pages.md` 표(`23d44bb6`)
- **2026-11-04**: 가계부 S1c — 레지스트리 코드(`layer-rules.cjs`)에 features `answer-feeling` · `mark-no-spend` · `set-work-hours` + `fsd-features.md` 표(`f0c8793d`)
- **2026-11-04**: 가계부 S1b — 레지스트리 코드(`layer-rules.cjs`)에 features `manage-recurring` · `close-month` · pages `recurring` + `fsd-features.md` · `fsd-pages.md` 표(`d31bff89`)
- **2026-11-04**: lint 플러그인 `@repo/fsd` 에 `no-render-read`(렌더 중 토큰 · 지금 시각 · 난수 · 브라우저 저장소 읽기 금지)를 더했다 — 레이어 규칙은 아니지만 zone 앱 · 도메인 패키지 9곳 lint 가 모두 이 플러그인을 싣는다(`DEV-001`). 레이어 규칙 표는 그대로
- **2026-11-04**: 가계부 S1a 리뷰 반영 `b147221e` — 레지스트리 엔티티 `expense` → `household`(슬라이스 = 서버 컨텍스트 이름)
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — 레지스트리 코드(`layer-rules.cjs`)에 `household`(엔티티 — 서버 컨텍스트와 같은 이름) · `record-expense` · `edit-budget` · `household` · `new-expense` · `budget` + 규칙 문서 §4 행(`df45ae7d`)
- **2026-11-03**: MONEY-S1b — 이 REQ 에 걸린 몫(`6ad345fc`): 레지스트리 코드(`layer-rules.cjs`) features 에 `rebalance-goals` · `add-item-unit` · `compare-emergency` 추가 · `fsd-features.md` 표 3행. test:layer-check 26 · 훅 사후 실행(바뀐 TS 전부) 통과
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`c60f5bfb`): 레지스트리 코드(`layer-rules.cjs`)에 `record-deposit`(features) · `goal-detail`(pages) 추가 · `fsd-features.md` 표. 새 이름(`savings-goal` · `create-goal`)은 훅이 막아 레지스트리 이름(`goal` · `add-goal`)으로
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 커밋 대조 — `layer-rules.cjs` 주석 한 줄은 `d5000140`
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 파일만 걸침 — `packages/eslint-plugin-fsd/layer-rules.cjs` 주석 한 줄(`layout` 은 zone 루트 레이아웃 자리로 남는다 — 탭 · 머리 표시는 `@repo/ui` `AppNavigation`). 규칙 · 판정 무변경(`pnpm test:layer-check` 차단 16 · 통과 10)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 셸 홈 → 도메인 요약 카드(투자 블록 · 매입가 숨김 잎 삭제)(`417076d8`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 7개(경로 이동 내용 무변경 2 · 수정 5 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-11-02**: **도메인 축** 추가(`FE-REQ-052` FR-4) — `layer-rules.cjs` `checkDomainImport`(`cross-domain` · `shell-domain` · `foreign-domain`) · `thin-zone`, 훅 대상에 `packages/domain-*/src`, 훅 테스트 차단 8 → 12 · 통과 5 → 7. 페이지 레지스트리 `tax` 삭제. 레이어 축 무변경. 루트 `requirements/specs/done/MONEY-F0-domain-zones-slice.md`
- **2026-10-30**: 파일만 걸침 — 웹 `entities/market/model/messages.ts` 에 차트 기간 이름 `1w`. 레이어 · 슬라이스 무변경. 이 REQ 내용 무변경 — F004 슬라이스 19 차트 1주 탭. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: 레지스트리 — 위젯 `asset-search` 추가(`layer-rules.cjs` · `layered-architecture.md` §4 · `fsd-widgets.md`). 페이지 `search` · 기능 `search-asset` 은 이미 있었다 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-28**: `F000-api-error-normalize`(파일만 걸침) — `GoalApiError` → `readApiError(response, "goal")`. 동작 무변경(4xx 재시도 0 유지)
