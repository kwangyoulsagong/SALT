---
id: FE-REQ-001
title: 공통 > 마이크로프론트엔드 SSR · 계약 구조 정의
priority: high
labels: [구조 정의, 공통, refactoring, microfrontend, module-federation, ssr, event-bus]
created: 2026-05-25
updated: 2026-05-25
revised: 2026-12-03
---

## Summary

shell 이 Module Federation remote(`goals/*`, `investments/*`)를 소비하는 방식 · 공유 런타임 의존성 · React Query cache 경계 · event bus 계약 · remote type declaration 의 구조 규칙을 정의한다.

마이크로프론트엔드 독립성을 유지하면서 SSR 가능한 shell composition 을 복구한다. 각 remote 는 독립 실행과 shell 내 실행을 모두 지원한다.

---

## Requirements

### Shell Remote Composition (FR-1)

- shell 은 remote 를 직접 `React.lazy(() => import("remote/Module"))`로 소비하지 않는다.
- shell 의 remote 소비는 `next/dynamic` top-level 선언으로 통일한다.
- SSR 가능한 remote 는 `ssr:false` 를 사용하지 않는다.
- browser-only 의존성이 확인된 경우에만 해당 하위 컴포넌트를 작은 client-only island 로 분리하고, page/remote 전체를 client-only 로 만들지 않는다.
- remote loading fallback 과 load failure fallback 을 분리한다. `Suspense` fallback 만으로 장애 처리를 끝내지 않는다.

### Remote Independence (FR-2)

- `apps/goals`, `apps/investments` 는 shell 없이 `pnpm --filter goals dev`, `pnpm --filter investments dev` 로 주요 화면을 확인할 수 있어야 한다.
- remote exposed module 은 shell 내부 파일, shell store, shell provider 를 직접 import 하지 않는다.
- shell 은 remote 내부 파일 경로를 직접 import 하지 않고 configured federation expose 만 소비한다.
- expose 이름은 기존 public contract 를 유지한다.
  - `goals/GoalsApp`
  - `goals/AddGoals`
  - `investments/InvestmentsApp`
  - `investments/Investment`

### React Query Ownership (FR-3)

- 기본 전략은 remote 별 cache 격리다. SALT MFE 는 독립 실행/독립 배포를 우선하므로 React Query cache 를 공유하지 않는다.
- 공유는 계약과 신호까지만 허용한다. 서버 상태 cache 와 mutable runtime state 는 앱별로 독립 소유한다.
- shell, goals, investments 는 각자 자기 `QueryClientProvider` 를 소유한다.
- `@tanstack/react-query` 는 federation shared singleton 으로 강제하지 않는다. shell/goals/investments 설정을 모두 `singleton:false` 로 맞춘다.
- MFE 간 데이터 동기화가 필요하면 shared QueryClient 가 아니라 API owner, URL state, props, typed event bus 로 처리한다.
- 중복 fetch 는 독립성 비용으로 허용한다. cache 공유가 필요한 기능은 별도 요구사항에서 query owner, SSR prefetch, dehydrate/hydrate 정책을 먼저 정의한다.
- `QueryClient` 는 서버에서 요청/렌더별로 새로 만들고, 브라우저에서는 앱 생명주기 동안 재사용한다.
- 서버 cache 가 module top-level singleton 으로 공유되어 user/request 간 데이터가 섞이면 안 된다.

### SSR Rules (FR-4)

- `_app.tsx` provider 는 SSR 가능한 static import 를 우선한다.
- `QueryClientProvider`, Redux `Provider` 자체를 `ssr:false` dynamic import 로 감싸지 않는다.
- NextFederationPlugin SSR runtime 을 위해 각 앱은 `_document.getInitialProps` 를 둔다.
- module top-level 과 render path 에서 `window`, `document`, `navigator`, storage, observer, chart/canvas instance 를 직접 읽지 않는다.
- browser API 가 필요한 코드는 `useEffect` 또는 explicit client-only component 안으로 이동한다.
- "SSR 복구"의 의미는 remote composition/provider 가 서버 렌더를 막지 않는 구조까지다.

### Module Federation Config (FR-5)

- server remote entry 는 `/_next/static/ssr/remoteEntry.js`, client remote entry 는 `/_next/static/chunks/remoteEntry.js` 를 사용한다.
- `react`, `react-dom` 은 `@module-federation/nextjs-mf` 기본 Next/React 공유에 맡기고 수동 shared 설정으로 중복 선언하지 않는다.
- `@repo/message-event-bus` 는 singleton 으로 유지한다.
- mutable application state library 인 `@tanstack/react-query`, `@reduxjs/toolkit`, `react-redux`, `zustand` 는 앱별 격리를 기본값으로 둔다.
- 존재하지 않는 workspace package 는 `transpilePackages` 에 넣지 않는다(`@repo/store` 제거).
- shell `src/types/*.d.ts` 는 실제 configured remote/expose 만 선언한다.

### Event Bus Contract (FR-6)

- MFE 간 이벤트는 `@repo/message-event-bus` 만 사용한다.
- event name 은 registry 파일에서만 정의한다. 컴포넌트에서 문자열 literal 을 직접 사용하지 않는다(`ACCOUNT_SELECTED` 사용처는 registry 기반 event name 으로 교체).
- payload 타입은 `EventPayloadMap` 으로 관리하고, `publish`, `subscribe`, hook API 는 registry 기반 generic 으로 추론되어야 한다.
- payload 는 JSON-serializable object 만 허용한다.
- auth token, 개인정보, React element, DOM node, function, class instance 는 event payload 로 보내지 않는다.
- event bus 는 browser communication channel 이다. server render 결과가 event bus state 에 의존하면 안 된다.
- `lastEvent` replay 는 편의 기능으로만 사용한다. 일회성 이벤트는 소비 후 clear 정책을 둔다.

### 하지 않는 것

- App Router 전환.
- React Query SSR prefetch/dehydrate/hydrate 구현.
- BFF 또는 backend API 계약 변경.
- remote expose 이름 변경.
- shared global mutable store 도입.
- runtime remote registration 또는 manifest 기반 remote discovery 도입.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경(작업 전 상태): `apps/shell/src/pages/home/index.tsx`, `goals/addgoals/index.tsx`, `investments/index.tsx` 가 remote 를 `React.lazy` 로 소비했고, shell/goals/investments 모두 `QueryClientProvider` 를 `next/dynamic(..., { ssr:false })` 로 감싸 SSR 렌더를 막았다. `@tanstack/react-query` shared 설정은 shell `singleton:false` · remotes `singleton:true` 로 불일치했다. `transpilePackages` 에 없는 `@repo/store` 가 있었고, shell type declaration 에 configured remote 가 아닌 `game`, `social`, `missions`, `ranking`, `notification` 선언이 남아 있었다. `@repo/message-event-bus` 는 `window` singleton guard 만 있고 event name registry 와 payload 타입 계약이 없었다.
  - 조사 근거: Module Federation `shared` 문서(`singleton: true` 는 단일 버전 강제) · Next.js `next/dynamic`(`import()` 경로는 `dynamic()` top-level 호출 안, `ssr:false` 는 browser API 의존 컴포넌트에만) · `@module-federation/nextjs-mf` SSR remote entry 경로 · TanStack Query SSR(요청 단위 cache 경계) · `@module-federation/nextjs-mf` Next 지원 maintenance/deprecation 단계 · MDN `CustomEvent.detail` payload · `dispatchEvent()` 동기 호출(payload 타입 · listener 해제 · replay 정책 명시 필요)
  - 확인 기준: shell route 에 `React.lazy` remote import 없음 · React Query shared singleton 설정 3앱 모두 `false` · event bus package 가 event registry 와 typed payload map export · `pnpm --filter @repo/message-event-bus check-types`, `pnpm --filter shell lint`, `pnpm --filter goals lint`, `pnpm --filter investments lint` 통과 · 가능하면 `goals`, `investments`, `shell` 순서 build 결과를 checklist 에 기록
  - 상태: done — 검증 완료(체크리스트 `reports/checklists/FE-REQ-001.md` 의 tsc/lint/build 산출 기준). `requirements/specs/done/` 에 위치
  - 2026-10-29 전수 조사: shell/goals/investments 앱 · Module Federation · `@repo/mocks` · `message-event-bus` 는 `FE-REQ-007` · `ADR-001` 로 대체되어 지금 없다(`apps/` 는 `web` · `web-tax`). 본문은 당시 기록으로 둔다
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-08**: 문서 형식을 FE-REQ-002~004와 맞추기 위해 `## Status` 섹션을 추가했다. 구현/검증 자체는 이전에 완료된 상태다(체크리스트 참조).
  - done (검증 완료: 체크리스트 `reports/checklists/FE-REQ-001.md`의 tsc/lint/build 산출 기준). 본 spec은 `requirements/specs/done/`에 위치한다.
- **2026-05-25**: 구현 결과에 맞춰 nextjs-mf 기본 React 공유, `_document` server lifecycle, 서버/브라우저 QueryClient 생성 정책을 반영했다.
- **2026-05-25**: 웹 리서치 기반으로 Module Federation shared 전략, Next dynamic SSR 원칙, React Query cache 경계, event bus typed registry 요구사항을 구체화했다.
