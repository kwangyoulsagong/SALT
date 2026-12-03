---
id: FE-REQ-002
title: 투자 > 시장 미리보기(MarketPreview) · 차트 디자인시스템 승격 기능 정의
priority: high
labels: [기능 정의, 투자, feature, investments, design-system, chart, realtime, domain-architecture]
created: 2026-05-31
updated: 2026-05-31
revised: 2026-12-03
---

## Summary

`investments` remote 의 `MarketPreview` 를 "실시간 캔들 차트 + 시장 인텔리전스(심리 온도계 / 스마트머니 / 뉴스)"로 확장하고, 차트 렌더링을 `@repo/ui` 의 재사용 차트 컴포넌트(`PreviewChart`)로 승격하는 동작을 정의한다.

앱 로컬 컴포넌트는 데이터 패칭과 실시간 구독만 담당하고 순수 차트 시각화는 디자인 시스템이 소유한다. `salt-microFe/**` 범위에만 적용하며 `bff/**`, `salt-server/**` 계약은 변경하지 않는다.

---

## Feature Description

### 차트 디자인시스템 승격 (FR-1)

| 항목 | 동작 |
|---|---|
| 위치 | 순수 차트 시각화 컴포넌트를 `packages/ui` 의 `PreviewChart` 로 승격한다 |
| 공개 경로 | `packages/ui/package.json` `exports` 에 `./previewChart` subpath 를 추가하고 앱은 그 subpath 로만 import 한다(`@repo/ui/src/**` · `packages/ui/src/**` 내부 파일 deep import 금지) |
| 의존 | 앱 route/store/API 를 import 하지 않는 순수 UI. 데이터는 props(`data`)로만 받는다 |
| 문서 | Storybook story 추가(CSF3, `tags: ["autodocs"]`, 결정적 mock data) |
| 접근성 | SVG 차트에 접근 가능한 label(`role="img"` + `aria-label` 또는 `<title>`)을 제공한다 |

### MarketPreview 데이터 와이어링 분리 (FR-2)

- 앱 로컬 차트 컴포넌트(`MarketPreviewChart`)는 데이터 패칭(`useInvestments`)과 실시간 구독만 담당하고, 시각화는 `PreviewChart` 에 위임한다.
- 로딩/에러/빈 데이터 상태에서는 차트 대신 렌더를 중단하거나 fallback 을 둔다.
- `MarketPreview` 는 헤더, 실시간 차트, 시장 인텔리전스를 조합하는 얇은 조합 컴포넌트로 유지한다.

### 시장 인텔리전스 미리보기 (FR-3)

- `MarketIntelligencePreview` 에 시장 심리 온도계, 스마트머니 추적, 뉴스 미리보기를 구성한다.
- 심리 온도계와 스마트머니 원형 progress 애니메이션은 layout 을 유발하지 않는 속성(`transform`, SVG `stroke-dashoffset`)과 `requestAnimationFrame` 으로 처리한다.
- 데이터가 없거나 에러일 때 안전하게 렌더를 중단한다(`data?.` optional 접근, 기본값 사용).
- 뉴스 항목은 `MarketIntelligenceNewsPreview` 와 `Badge` 로 분리한다.

### 실시간 캔들 hook (FR-4)

| 항목 | 동작 |
|---|---|
| 분리 | 실시간 캔들 갱신을 `useMarketPreviewChartRealtime` hook 으로 분리한다 |
| 구독 | `wsClient.subscribeCandle` 로 구독(`wsClient`)하고 unmount 시 반드시 `unsubscribeCandle` 로 해제한다 |
| 갱신 | React Query `setQueryData` 로 해당 query key 의 캔들 배열만 변경한다. 같은 timestamp 면 마지막 캔들 교체, 아니면 슬라이딩 윈도우로 append |
| 다른 이벤트 | 다른 symbol/timeframe 이벤트는 무시한다 |

### 구조 · 상수 정리 (FR-5)

- 라우트 폴더의 탭 상수를 앱 `constants` 폴더(`apps/investments/src/constants/investmentTabs.ts`)로 이동한다.
- 컴포넌트/파일/디렉터리/타입/`displayName` 네이밍은 PascalCase 와 의미 기반 규칙을 따른다(오타 금지).
- WebSocket 타입 파일명 오타(`webSokcetClient.type.ts` → `webSocketClient.type.ts`)를 바로잡는다.
- 무거운 browser-only 실시간 위젯은 `next/dynamic({ ssr:false })` client island 로 분리한다.

### 하지 않는 것

- `bff`/backend API 계약 변경.
- Canvas/OffscreenCanvas 차트 렌더링 전환(측정 전 도입 금지).
- React Query SSR prefetch/dehydrate/hydrate.
- `@repo/ui` 기존(이번 작업 이전부터 있던) Storybook/util lint 경고 일괄 정리.
- 뉴스/인텔리전스 실데이터 연동(현재 mock/preview 데이터 기준).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경(작업 전 상태): `apps/investments/.../MarketPreview/MarketChartPreview/MarketChartPreview.tsx` 가 데이터 패칭과 차트 렌더링을 한 컴포넌트에서 모두 담당했다. 심리/스마트머니/뉴스 인텔리전스 영역과 실시간 캔들 갱신 hook 이 없었고, 투자 탭 상수(`tabs`)가 라우트 폴더 `pages/investment/menu/investmentTabs.ts` 에 있어 "route 파일/폴더에 상수 금지" 도메인 규칙과 어긋났다.
  - 조사 근거: `React.memo` 는 `displayName` 명시 · 차트는 수십 개 캔들이면 SVG 로 충분하고 수천 개 이상/고빈도 갱신에서만 Canvas 검토(레포 규칙 `.claude/rules/canvas.md`) · SVG `role="img"` + `aria-label`/`<title>`(`.claude/rules/a11y-policy.md`) · 실시간 데이터는 React Query cache 가 owner(`setQueryData` · 보관 개수 상한, `.claude/rules/state-convention.md` · `.claude/rules/performance.md`) · `requestAnimationFrame` 애니메이션은 `transform`/`opacity`/SVG `stroke-dashoffset` 한정 · 재사용 순수 UI 는 `packages/ui` 승격 + 공개 `exports` subpath + story(`.claude/rules/design-system.md`, `packages/ui/CLAUDE.md`)
  - 구현 계획: 1 승격(`MarketChartPreview` 시각화 → `packages/ui/src/PreviewChart` · `exports` 에 `./previewChart` · story) → 2 와이어링(`MarketPreviewChart` 가 `useInvestments` + `useMarketPreviewChartRealtime` 로 데이터를 모아 `PreviewChart` 에 props 전달) → 3 실시간 hook → 4 인텔리전스(`MarketIntelligencePreview` + `MarketIntelligenceNewsPreview`/`Badge`, rAF 애니메이션) → 5 조합(`MarketPreview` 에서 헤더 + 차트 + 인텔리전스를 `Suspense` 로) → 6 정리(탭 상수 이동 · 오타 정리 · `RealtimeInvestment` client island 화) → 7 검증(`@repo/ui`/`@repo/message-event-bus` check-types → 3앱 tsc/lint → 3앱 build(goals→investments→shell) → 체크리스트 기록) → 8 회귀 수정(suspense 제거로 인한 cold-cache 구독 누락을 `useMarketOverviewRealtime` 이 `symbols`(파생 키)에 의존하도록 바꿔 해결, cleanup 에 `cancelAnimationFrame` 추가)
  - 확인 기준: `PreviewChart` 가 `@repo/ui` 에 있고 `./previewChart` subpath 로 export · 앱이 그 subpath 로 import · story 와 SVG label 존재 · 탭 상수가 `src/constants` 에 있음 · 오타 없음 · `pnpm --filter @repo/ui check-types`, `pnpm --filter @repo/message-event-bus check-types` 통과 · `shell`, `goals`, `investments` 의 `tsc --noEmit` 과 `lint` 통과 · 3앱 build 성공 · 신규 `PreviewChart` 가 `@repo/ui` lint 경고를 새로 만들지 않음
  - 상태: done — 3앱 tsc/lint/build 통과. `requirements/specs/done/` 에 위치
  - 2026-10-29 전수 조사: shell/goals/investments 앱 · Module Federation · `@repo/mocks` · `message-event-bus` 는 `FE-REQ-007` · `ADR-001` 로 대체되어 지금 없다(`apps/` 는 `web` · `web-tax`). 본문은 당시 기록으로 둔다
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-05-31**: 마이그레이션(useSuspenseQuery → useQuery)으로 발생한 마켓 오버뷰 테이블 실시간 회귀를 수정했다. `useMarketOverviewRealtime`을 `symbols` 의존으로 바꿔 cold-cache 첫 진입/새로고침에서도 구독되도록 했다. 연관 커밋은 `refactor/microfrontend-build` 브랜치의 본 작업 커밋에 포함된다.
- **2026-05-31**: 검증/리뷰 과정에서 발견한 네이밍 오타, 누락된 `key`, 미사용 props, displayName 누락, no-op 코드를 수정 항목으로 반영했다(상세는 회고 참조).
- **2026-05-31**: codex 자동화로 구현된 MarketPreview 확장 + PreviewChart 디자인시스템 승격 작업을 요구사항으로 문서화했다.
