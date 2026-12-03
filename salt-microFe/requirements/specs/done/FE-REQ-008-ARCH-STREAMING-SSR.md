---
id: FE-REQ-008
area: fe
kind: ARCH
title: "공통 > App Router 이관 + 스트리밍 SSR 구조 정의 — 블록 단위로 흘려보낸다"
priority: critical
labels: [구조 정의, 공통, architecture, app-router, rsc, streaming, ssr, migration]
created: 2026-09-09
revised: 2026-12-03
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
---

## Summary

라우팅을 Pages Router(`src/pages/**`)에서 **App Router(`src/app/**`)** 로 옮기고, 화면을 Suspense 경계로 쪼개 스트리밍하는 구조를 정의한다.

소스가 여러 개이고 그중 하나가 느린 화면에서 먼저 온 블록을 먼저 보여준다. 스트리밍 SSR 의 값은 "LLM 응답을 흘리는 것"이 아니라 "지연이 제각각인 블록을 각자 속도로 보여주는 것"이다. 코치 대화의 토큰 스트리밍은 첫 페인트 이후 계속 흐르므로 SSE(`BFF-REQ-006`)가 맡고, 스트리밍 SSR 은 대화 화면의 첫 페인트(과거 대화 + 추천 카드)만 맡는다.

---

## Requirements

### 라우팅 이관

| 항목 | 내용 |
|---|---|
| 라우팅 위치 (FR-1) | `apps/web` 의 라우팅을 루트 `app/**`(= `apps/web/app/`)로 옮기고 기존 `src/pages/**`(Next 라우팅)를 제거한다. App Router 를 쓰면 **빈 루트 `pages/` 폴더가 필요**하다(공식 가이드) |
| 루트 레이아웃 (FR-2) | 루트 `app/layout.tsx` 는 `<html>` · `<body>` 껍데기만 두고 전역 프로바이더(React Query · Toast · Dialog)는 FSD `src/app` 레이어에서 가져온다. 프로바이더는 `"use client"` |
| 라우팅 파일 (FR-3) | 라우팅 디렉터리는 프로젝트 루트(`apps/web/app/**`)에 두고 그 파일은 `src/pages` 슬라이스를 **re-export 만** 한다 — FSD 공식 Next.js 가이드 방식(`FE-REQ-009` FR-11~15) |
| 경로 보존 (FR-4) | 기존 경로 `/`(홈) · `/investments` · `/goals` · `/goals/addgoals` 를 보존한다 |

### 서버 · 클라이언트 경계

| 항목 | 내용 |
|---|---|
| 기본은 서버 (FR-10) | 기본은 서버 컴포넌트다. `"use client"` 는 상호작용 · 브라우저 API · `useState` 가 필요한 잎에만 붙인다 |
| 조회 · 토큰 (FR-11) | 데이터 조회는 서버 컴포넌트에서 한다. **인증 토큰을 클라이언트로 내리지 않는다** — 쿠키에서 읽어 서버에서 BFF 를 부른다 |
| `@repo/ui` (FR-12) | 상호작용이 있는 컴포넌트는 파일 상단에 `"use client"` 를 갖는다. vanilla-extract 는 빌드 타임 CSS 이므로 서버 컴포넌트에서도 안전하다 |
| 클라이언트 전용 (FR-13) | `lightweight-charts` · `TradingViewChart` · `MovableGrid` 는 클라이언트 전용이다 — `next/dynamic` + `ssr: false` 또는 `"use client"` + 동적 import |
| 렌더 결과 (FR-14) | 서버 컴포넌트에서 `Date.now()` · `Math.random()` 으로 렌더 결과를 만들지 않는다(하이드레이션 불일치). 시각 표시는 서버가 준 ISO 문자열을 클라이언트가 포맷한다 |
| props (FR-15) | `"use client"` 경계를 넘는 props 는 직렬화 가능해야 한다 — 함수 · 클래스 인스턴스 · `Decimal` 객체를 넘기지 않는다 |

### Suspense 스트리밍 경계

| 항목 | 내용 |
|---|---|
| 홈 경계 (FR-20) | 홈의 블록을 각각 `<Suspense fallback={<Skeleton/>}>` 로 감싼다. 블록 하나가 느려도 나머지가 먼저 페인트된다 |
| 부분 실패 (FR-21) | 홈은 블록별 `error.tsx` 또는 error boundary 로 부분 실패를 격리한다. 한 블록 실패가 화면 전체를 죽이지 않는다(F006 FR-5) |
| 코치 대화 (FR-24) | 과거 대화 + 최신 추천 카드는 서버에서 스트리밍하고, 진행 중 응답은 SSE 클라이언트 구독(`FE-REQ-032`)으로 받는다 |
| `loading.tsx` (FR-25) | `loading.tsx` 는 라우트 전체 스켈레톤용이다. **블록 단위 지연에 `loading.tsx` 를 쓰지 않는다**(전체가 스켈레톤이 된다) |
| 경계 수 (FR-26, Should) | Suspense 경계는 화면당 5개 이하로 제한한다. 경계가 많으면 레이아웃 시프트가 늘고 TTFB 이득이 사라진다 |

홈 5블록의 소스와 예산(결정의 근거):

| 블록 | 소스 | 예산 | 성질 |
|---|---|---|---|
| 총자산 | 포트폴리오 + 환율 | ~100ms | 캐시 히트 |
| 이번 주 적립 | `plan/weekly` | ~250ms | 지표는 일 1회 갱신 → 캐시 |
| AI 추천 | `ai-coach/preview` + 성적표 + 실패이력 | ~400ms | 3종 조립 |
| 세금 D-Day | `tax/cockpit` deadlines | ~100ms | 클라이언트 계산 가능 |
| 청구서 한 줄 | 반사실 스냅샷 | ~1.5s (스냅샷 미스 시) | 가장 느리다 |

### BFF 계약

| 소비자 | 방식 |
|---|---|
| `apps/web` 홈 | 서버 컴포넌트가 **블록별 BFF 엔드포인트**를 각각 호출하고 각각 `<Suspense>` 로 감싼다 |
| `apps/mobile` 홈 | `GET /api/app/home` 집계 1콜(기존 계약 유지) — RN 에는 RSC 가 없다 |
| BFF | 두 형태를 **같은 서비스 함수**에서 만든다. 집계 엔드포인트는 블록 함수들을 `allSettled` 로 묶은 얇은 껍데기다 |

- `FEATURE-005 FR-4`("홈은 `GET /api/app/home` 1콜")의 근거는 클라이언트 워터폴 방지였고, RSC 에서는 서버가 병렬로 부르므로 그 근거가 달라진다. 뷰모델 정의는 BFF 한 곳에 남는다.
- 상세는 `BFF-REQ-027`(F006 FUNC) · `BFF-REQ-028`(F006 API).

### 측정과 판정

| 항목 | 내용 |
|---|---|
| 측정 (FR-30) | 이관 전/후 홈의 **첫 블록 페인트 시각**과 **마지막 블록 완료 시각**을 측정해 기록한다. 이관 전은 `GET /api/app/home` 1콜 기준 |
| 판정 (FR-31) | 스트리밍 이득이 **첫 블록 300ms 이내 + 총 완료 시간 악화 없음**을 만족하지 못하면 그 화면은 스트리밍을 쓰지 않고 1콜 집계로 되돌린다. 화면 단위 판정 |
| 기록 (FR-32) | 측정값을 `requirements/reports/checklists/FE-REQ-008.md` 에 남긴다 |

### 비기능

| 구분 | 요구사항 |
|---|---|
| 성능 | 홈 첫 블록 페인트 p95 < 300ms, 전체 완료 p95 < 1.5s. 상세 예산은 `performance-frontend.md` |
| 번들 | `"use client"` 경계 오설정으로 인한 클라이언트 번들 증가를 막는다. 이관 전/후 클라이언트 JS gzip 크기를 기록하고 증가분 40KB 이하 |
| 접근성 | 늦게 도착하는 블록에 `aria-busy` 를 주고 도착 시 해제한다. 레이아웃 시프트를 막기 위해 스켈레톤이 실제 블록과 같은 높이를 갖는다 |
| SSR 안전성 | 서버 컴포넌트에서 `window` · `localStorage` · `navigator` 접근 0건. 기존 규칙 `.claude/rules/ssr.md` 준수 |
| 되돌리기 | 화면 단위로 스트리밍을 끌 수 있어야 한다(FR-31). Suspense 경계 제거가 커밋 하나 |

### 의존 · 연동

- 선행: `FE-REQ-007`(MFE 교체 — zone 구성이 먼저여야 라우트를 한 번만 옮긴다).
- 후속: `FE-REQ-009`(FSD 전환). 순서 의존은 아니다.
- 연동: `BFF-REQ-006`(SSE 기반) — FR-24 가 소비한다. `BFF-REQ-028`(F006 API) — 블록별 엔드포인트와 집계 엔드포인트 공존.
- 영향: `salt-server/**` 없음.

### 열린 문제

- 인증 쿠키 범위 — httpOnly 쿠키 + BFF 에서 갱신이 기본안(`FE-REQ-013` 에서 확정). Next 15 `cookies()` 가 dynamic rendering 을 강제해 정적 최적화가 사라지므로 로그인 화면만 정적으로 남길지 결정이 필요하다.
- `@repo/ui` 44종 중 `"use client"` 가 필요한 수 실측(`feature/repo-ui-component` 병합 후).
- 스트리밍과 React Query 의 역할 분담 — 서버 컴포넌트로 조회하고 React Query 는 mutation · 실시간 갱신에만 쓰는 것이 기본안(`HydrationBoundary` 필요 시).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 은퇴: FR-5(`apps/web-tax` App Router, `/tax/**`)는 web-tax 삭제(`FE-REQ-052`)로 은퇴. FR-22(세금 콕핏 경계) · FR-23(청구서 경계)은 ADR-002 로 폐기. FR-4 의 `/investments` → `/assets` 리다이렉트 · 3탭 `/coach` · `/assets` 는 구현되지 않았다(ADR-002 뒤 IA 미착수, `FE-REQ-030`)
  - 배경: 후보 4개(A. Pages Router 유지 · B. App Router 스트리밍 없음 · C. App Router + Suspense 스트리밍 · D. CSR(SPA) + SSE) 중 C 선택. A 는 `FE-REQ-007` 사실 1~3(MFE 교체가 막힘)과 블록별 지연 문제를 안고, B 는 이관 비용만 치르고 가장 큰 값을 안 가져가며, D 는 비공개 · 초대제 · 사용자 ≤10명이라 SPA 가 더 단순해 보이나 블록별 지연 · 에러 · 재시도 · prefetch 를 손으로 만들어야 하고 Multi-Zones 가 Next 를 전제(`FE-REQ-007`)해 MFE 방식을 다시 골라야 한다. C 선택 이유: ① MFE 교체와 같은 작업 안(라우트를 한 번만 옮김) ② PM 기획서 F001 · F002 · F006 UX 상태 절이 이미 "먼저 이것, 나중에 저것"으로 Suspense 경계를 말로 적음 ③ RSC 가 토큰과 계산을 서버에 남겨 "금액 계산은 서버, 프론트는 표시만"을 구조로 만듦
  - 정정(초안): 초안은 "FSD `pages` 레이어 충돌"을 App Router 근거로 넣었으나 틀렸다 — FSD 공식 가이드는 라우팅 디렉터리를 프로젝트 루트에 두고 FSD 를 `src/` 에 두는 방식으로 충돌을 해결하며 Pages Router 에도 적용된다. 근거는 블록별 지연 하나뿐이고 충분한지는 FR-30~32 가 측정으로 판정한다
  - 배경(스트리밍이 값을 내는 자리): 자리 1 홈(F006) — 기존 `GET /api/app/home` 1콜은 `Promise.allSettled` 로 묶여 청구서 스냅샷 미스 시 총자산 숫자를 1.5초 늦게 본다. 자리 2 세금 콕핏(F002) — D-Day 칩 즉시 · 자산군 카드 3개 · 손실수확 솔버(~500ms) · 증빙 아카이브. 자리 3 청구서(F001) — 스냅샷 먼저 렌더 + 현재가 반영 중 인라인 스피너
  - 확인(done 당시): 체크리스트 `requirements/reports/checklists/FE-REQ-008.md`. 수용 기준: 루트 `app/` 이 `@/pages/*` re-export 만 · 빈 `pages/` · 총자산 블록이 청구서 블록보다 먼저 페인트 · 청구서 강제 실패 시 그 블록만 에러 · 토큰이 번들 · `localStorage` 에 없음 · 서버 컴포넌트 `window|localStorage|navigator` 0건 · 클라이언트 JS gzip 증가분 40KB 이하 · 홈 첫 블록 p95 < 300ms · `pnpm build` · `pnpm lint` 통과 · 하이드레이션 경고 0건
  - 확인(추적): 산출물 `apps/web/src/app/**`(FR-1~5) 검증은 라우트 순회 200 · `apps/web/pages/` 빈 폴더(README 만) · `apps/web/src/pages/` 는 FSD pages 레이어(`FE-REQ-009` 이후) · `grep -rn "use client" apps/web/src` 결과가 `src/app` 프로바이더와 잎 컴포넌트로 한정 · `packages/ui` 의 `"use client"` 필요 수 실측
  - 열린 문제: 현재 `ACCESS_TOKEN_KEY` · `REFRESH_TOKEN_KEY` 가 `localStorage` 에 있어 서버 컴포넌트가 읽으려면 쿠키여야 하고 zone 간 공유에도 쿠키가 필요(`FE-REQ-007` Open Question). 라우팅 파일은 `src` 슬라이스를 re-export
  - 전수 조사(2026-10-29): 현재와 다른 서술 정정(머리 블록)
- **2026-11-20**: `FE-REQ-072` 가 걸침(`feat/fe-req-072-mobile-screens`) — 데스크톱 zone 다섯 루트 레이아웃에서 앱 웹뷰 첫 스크립트 · `suppressHydrationWarning` 을 뺐다(`<html>` 속성이 서버 HTML 과 같아졌다). 스트리밍 경계 무변경. 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`
- **2026-11-20**: 로컬 셸 포트 3000 → 3100(사용자 "3000번 회사거 해야해서", 주인 `OPS-002`) — 이 REQ 파일에 박힌 3000 만 3100 으로(레지스트리 셸 `devPort` · BFF `WEB_ORIGINS` 기본값 `localhost:3100,127.0.0.1:3100` · 측정 안내 주소 · zone 이름 표 주석). 동작 변경은 포트뿐
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — zone 루트 레이아웃에서 `next/font` 글꼴 변수(`FONT_VARIABLES`)를 뺐다 — 스트리밍 경계 · 레이아웃 구조는 그대로
- **2026-11-19**: 파일만 걸침 — 뉴스 창 · 거래 시트를 나중에 받는 공용 훅 `useLazyComponent`(청크 실패면 화면 그대로 · 한 줄 `BOUNDARY_MESSAGES.lazyFailed`). 루트 `WEB-perf-req-close-slice.md` 판단 12
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/domain-invest/src/widgets/market-board/ui/MarketBoard.tsx` — "국내 소유자 전용" 주석 정정(`ADR-011`)
- **2026-11-10**: 커밋 대조 — 위 `FE-REQ-069` 줄의 커밋 `29b9a212`
- **2026-11-10**: `MarketBoard` 주소 잎이 자산군 · 뉴스 모달을 함께 — 모달은 `?news=` 있을 때만 dynamic(`c914fe2e`) · 투자 zone 레이아웃 머리 메뉴는 Suspense 잎(`FE-REQ-069`)
- **2026-11-10**: `MarketBoard` — 주소를 읽는 Suspense 잎에 `NewsModalHost` 를 같이(보드 전체가 클라이언트로 미뤄지지 않게, `FE-REQ-065` `87eb8083`)
- **2026-11-10**: `MarketBoard` — `?asset=kr_stock` 을 읽는 잎(`AssetParamSync`)을 Suspense 로 감쌌다 — 보드 전체가 `useSearchParams` 로 클라이언트에 미뤄지지 않게(검색 모달 업종 · 지수 줄, `FE-REQ-066` `19539c95`)
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `b37bf890`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — `AppShell` 주석 · 머리 검색칸 자리(`headerSearch`) — 스트리밍 경계 변화 없음(검색 모달은 클라이언트 잎 · `Suspense` 안). 투자 화면 머리 "종목 검색 ›" 링크 삭제(`MarketBoard`)
- **2026-11-05**: FE-REQ-013 FR-80 2단계 확인 단계: 이 REQ 가 주인인 화면 파일의 낡은 이유 주석("토큰이 `localStorage` 라 클라이언트")에 정정 문장(`95829941`, 주석만 · 동작 0). 서버 조회 이관은 `FE-REQ-013` FR-81(국내 주식은 약관상 대상 아님). 루트 `requirements/specs/done/F000-cookie-session-slice.md`
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): §6-4 미달(인증 토큰이 `localStorage`) **닫힘** — httpOnly 쿠키. `ZoneProviders` 가 옛 저장소 세션을 쿠키로 옮긴다(`721063fc`)
- **2026-11-03**: 서버 컴포넌트가 처음으로 사용자 데이터를 서버에서 조회한다(쿠키 → BFF) — 저축 두 화면. 스트리밍 경계 · 블록 수 무변경(`0ef25f6b`)
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 셸 루트 `app/layout.tsx` `<head>` 에 문서 간 전환 `<style>` 한 줄(`e0bce695`). 서버 컴포넌트 · 껍데기만 그대로
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 후속 — `562adfad` — 세션 저장 · 비우기(`@repo/web-shared/api` `authToken`)에 로그인 표지 쿠키 · 프로바이더(`ZoneProviders`) 마운트 때 표지를 토큰에 맞춤. 셸 미들웨어가 로그인 상태 `/` 를 서버에서 `/home` 으로(로그인 화면 깜빡임 수정). 실화면: 로그인 307 → `/home` · 로그아웃 · 만료 토큰은 로그인 그대로
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 웹 글꼴 404 → `next/font` 같은 origin · body 기본 글꼴(`9725dd20`) · 로그인 표지 쿠키 + 셸 미들웨어(로그인 상태 `/` → 서버에서 `/home`)(`562adfad`). 파일 8개(경로 이동 내용 무변경 1 · 수정 6 · 추가 1 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-11-02**: zone = 도메인 F0(`FE-REQ-052`, 루트 `requirements/specs/done/MONEY-F0-domain-zones-slice.md`): `apps/web-tax/app/layout.tsx`(이 REQ FR-5 가 머리 주석 주인) 를 zone 과 함께 삭제. 도메인 zone 4 의 루트 레이아웃은 빈 골격(서버 컴포넌트 · 프로바이더 없음). 셸 스트리밍 경계 무변경
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): 파일만 걸침 — `widgets/market-board/ui/MarketBoard.tsx` — 지연 잎 `KrIndexStrip` · `KrScheduleStrip` 삭제, `MarketSummaryStrip`(`ssr: false` · 자리 고정) 두 탭 공용. 스트리밍 경계 무변경
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): `MarketBoard.tsx` 에 지연 로드 잎 하나(`KrScheduleStrip`, `ssr: false` · 높이 고정 자리) — 스트리밍 경계 무변경
- **2026-10-30**: 파일만 걸침 — `MarketBoard.tsx` 머리에 "종목 검색 ›" 링크(코치 리포트 링크 옆). 스트리밍 경계 무변경 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
