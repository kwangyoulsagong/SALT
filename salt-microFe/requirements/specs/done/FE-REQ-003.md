---
id: FE-REQ-003
title: 공통 > @repo/ui lint 게이트 구조 정의 — --max-warnings 0 복구
priority: medium
labels: [구조 정의, 공통, chore, design-system, lint, tech-debt, type-safety]
created: 2026-09-08
updated: 2026-09-08
revised: 2026-12-03
---

## Summary

`pnpm --filter @repo/ui lint`(`eslint . --max-warnings 0`)가 통과하도록 `@repo/ui` 의 경고 원인 코드를 고치는 기준을 정의한다. 경고를 `eslint-disable` 이나 규칙 off 로 덮지 않고 원인 코드를 고치며, 규칙 옵션을 조정하는 경우는 ESLint 공식 옵션에 한정하고 근거를 남긴다.

`@repo/ui` lint 가 통과해야 루트 `pnpm lint`(turbo lint) 전체가 통과한다. 범위는 `salt-microFe/packages/ui/**`(+ 타입 변경 영향이 있는 `apps/**` 호출부 확인)이며 `bff/**`, `salt-server/**` 는 변경하지 않는다.

---

## Requirements

### 타입 안전성 — `no-explicit-any` 8건 (FR-1)

- `useDebounce`, `useThrottle` 의 제네릭 제약을 `(...args: never[]) => unknown` 으로 바꾼다.
- `InputField` 를 `TFieldValues extends FieldValues` 제네릭 컴포넌트로 바꾸고 `register: UseFormRegister<TFieldValues>`, `name: FieldPath<TFieldValues>` 를 받는다. 기존 호출부(`apps/shell`, `apps/goals`)는 코드 변경 없이 통과해야 한다.
- story 의 `Box` 헬퍼는 `ComponentPropsWithoutRef<"div">` 로 타입을 준다.
- `Margin.stories` 의 `bottom={size as any}` 캐스팅을 제거하고 배열 자체에 `NonNullable<MarginProps["bottom"]>[]` 타입을 준다.

### 미사용 심볼 — `no-unused-vars` 6건 (FR-2)

- story 의 미사용 import(`Card`, `GridItem`, `FlexBox`)를 제거한다.
- `packages/ui/eslint.config.js` 의 `storybook` import 는 지우지 않고 `storybook.configs["flat/recommended"]` 를 실제로 적용해 story 전용 규칙을 켠다. 새로 발생하는 storybook 규칙 위반은 함께 해결한다.
- `useDebounce` 는 `callback(...args)` 로 원래 의도대로 인자를 전달하도록 고친다(버그 수정 + 경고 해소).
- `Table.tsx` 의 `memoKey` 는 코드를 바꾸지 않고, `packages/ui/eslint.config.js` 에 패키지 로컬 override 로 `ignoreRestSiblings: true` 를 준다. 공유 설정(`packages/eslint-config/**`)은 건드리지 않는다.

### Hook 규칙 — `rules-of-hooks` 5건 (FR-3)

- `FilterTabs.stories` 의 상태 보유 `render` 3건을 대문자 컴포넌트로 추출한다.
- `Table.stories` 의 `Clickable`, `WithSorting` `render` 를 대문자 컴포넌트로 추출한다.
- story 의 시각적 결과(렌더 출력)는 바뀌지 않아야 한다.

### 문법 · 문구 — `no-case-declarations` 2건, `no-unescaped-entities` 2건 (FR-4)

- `Tabs.tsx` 의 `ArrowLeft`/`ArrowRight` case 본문을 블록(`{ ... }`)으로 감싼다. 키보드 탐색 동작은 그대로 유지한다.
- `Card.stories` 의 JSX 텍스트 안 따옴표를 `&quot;` 로 이스케이프한다.

### 게이트 복구 (FR-5)

- `pnpm --filter @repo/ui lint` 가 `--max-warnings 0` 으로 통과한다(옵션 완화나 `--max-warnings` 상향 금지).
- 세 앱의 lint/tsc/build 회귀가 없다.

### storybook 플러그인 활성화 후속 (FR-6)

- `storybook.configs["flat/recommended"]` 를 적용하면 `storybook/no-renderer-packages` 가 story 17개에서 새로 발생한다. 이 패키지의 Storybook framework 는 `@storybook/nextjs-vite`(v10)인데 story 는 renderer 패키지 `@storybook/react`(v8.5)에서 타입을 가져오고 있었다.
- 17개 story 의 `import type { Meta, StoryObj }` 를 framework 패키지 `@storybook/nextjs-vite` 로 옮긴다.
- 규칙 문서(`packages/ui/.claude/rules/storybook.md`, `.codex/rules/storybook.md`)의 "`@storybook/react` 에서 타입 import" 지침도 함께 갱신한다. 문서와 코드가 어긋나면 다음 작업에서 되돌아간다.
- `pnpm --filter @repo/ui build-storybook` 으로 Storybook 빌드 회귀가 없는지 확인한다.

### 하지 않는 것

- `packages/eslint-config/**` 공유 설정 변경, `only-warn` 플러그인 제거.
- `bff/**`, `salt-server/**` 변경.
- 컴포넌트 API/디자인 변경, 새 variant 추가.
- 테스트 코드 신규 작성(테스트 도입은 별도 REQ).
- 앱(`apps/**`) 내부 lint 경고 정리(현재 0건).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경(작업 전 상태): `pnpm --filter @repo/ui lint` → 23 warnings (0 errors), 게이트 실패. 세 앱(`shell`/`goals`/`investments`)의 lint 는 통과하지만 `@repo/ui` 만 빨간불이라 루트 `pnpm lint`(turbo lint)가 실패했다(`lint`). FE-REQ-001/FE-REQ-002 회고에서 "이번 작업 이전부터 있던 경고, 별도 정리 대상"으로 미뤄둔 항목이다.
  - 규칙별 건수: `@typescript-eslint/no-explicit-any` 8(`useDebounce.tsx` 2, `useThrottle.tsx` 2, `InputField.tsx` 1, `FlexBox.stories.tsx` 1, `Grid.stories.tsx` 1, `Margin.stories.tsx` 1) · `@typescript-eslint/no-unused-vars` 6(`eslint.config.js`(storybook), `FlexBox.stories.tsx`(Card), `Grid.stories.tsx`(GridItem), `Margin.stories.tsx`(FlexBox), `Table.tsx`(memoKey), `useDebounce.tsx`(args)) · `react-hooks/rules-of-hooks` 5(`FilterTabs.stories.tsx` 3, `Table.stories.tsx` 2) · `no-case-declarations` 2(`Tabs.tsx` 69, 83) · `react/no-unescaped-entities` 2(`Card.stories.tsx` 322)
  - 추가 확인: `useDebounce` 의 `args` 가 미사용인 이유는 실제 버그(`callback(timeoutRef.current)` 로 타이머 ID 를 넘겨 debounce 대상 인자 유실 — 유일한 호출부 `ScrollContainer` 가 인자 없는 콜백이라 증상이 안 드러남). `Table.tsx` 의 `memoKey` 는 memo 비교 함수 전용 prop 이라 `<tr>` 로 스프레드되지 않게 destructuring 으로 제외하는 것이 의도. `packages/ui/eslint.config.js` 는 `eslint-plugin-storybook` 을 import 만 하고 적용하지 않았다(스캐폴딩 잔재).
  - 조사 근거: ESLint `no-unused-vars` 의 `ignoreRestSiblings` · `no-case-declarations`(`case` 블록 안의 `let`/`const` 는 switch 전체 스코프로 호이스팅되므로 중괄호로 감싼다) · Rules of Hooks(Storybook CSF `render` 는 대문자 시작이 아니라 `render` 안에서 `useState` 직접 호출 불가) · typescript-eslint `no-explicit-any`(`(...args: any[]) => any` 대신 `never[]` 반공변) · `react-hook-form` 의 `UseFormRegister<TFieldValues>` + `FieldPath<TFieldValues>` · `eslint-plugin-storybook` flat config(`**/*.stories.*` 와 `.storybook/**` 에만 적용) · `packages/eslint-config/base.js` 가 `eslint-plugin-only-warn` 을 적용해 모든 error 가 warning 으로 표시되므로 23건은 `--max-warnings 0` 게이트를 막는 error 급
  - 구현 계획: 1 hooks(`useDebounce` 제네릭 + `callback(...args)` 버그 수정, `useThrottle` 제네릭 → `ScrollContainer` 호출부 타입 확인) → 2 컴포넌트(`InputField` 제네릭화 → `apps/shell`, `apps/goals` tsc 확인, `Tabs.tsx` case 블록화, `Table.tsx` 무변경) → 3 stories(미사용 import 제거, `Box` 타입, `Margin` 캐스팅 제거, `FilterTabs`/`Table` 상태 story 컴포넌트 추출, `Card` 따옴표 이스케이프) → 4 eslint config(storybook flat config + `ignoreRestSiblings: true` override) → 5 검증(`@repo/ui` lint/check-types → 3앱 tsc/lint/build(goals→investments→shell) → `build-storybook` → 체크리스트 기록)
  - 확인 기준: `pnpm --filter @repo/ui lint` exit 0(0 warnings, 0 errors) · `pnpm --filter @repo/ui check-types` 통과 · `packages/ui/src/**` 에 `any` 신규 추가 없음 · `eslint-disable` 주석으로 덮은 곳 없음 · `packages/eslint-config/**` 변경 없음 · `shell`, `goals`, `investments` 의 `tsc --noEmit`/lint/build 통과 · `pnpm --filter @repo/ui build-storybook` 성공 · `InputField` 호출부(`apps/shell/src/pages/index.tsx`, `apps/goals/.../AddGoalsContent.tsx`) 수정 없이 컴파일 · story 렌더 결과와 `Tabs` 키보드 탐색 동작 불변
  - 상태: done — `@repo/ui` lint 0 warnings, 3앱 tsc/lint/build, build-storybook 통과. `requirements/specs/done/` 에 위치
  - 2026-10-29 전수 조사: shell/goals/investments 앱 · Module Federation · `@repo/mocks` · `message-event-bus` 는 `FE-REQ-007` · `ADR-001` 로 대체되어 지금 없다(`apps/` 는 `web` · `web-tax`). 본문은 당시 기록으로 둔다
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-08**: `build-storybook` 검증 후 lint가 다시 실패했다. `storybook-static/` 빌드 산출물이 lint 대상에 들어가는 문제라 `packages/ui/eslint.config.js`에 `ignores: ["storybook-static/**"]`를 추가했다.
- **2026-09-08**: 검증 중 루트 `pnpm lint`(turbo lint)가 `@repo/ui` 외에 `@repo/message-event-bus`, `@repo/mocks`에서도 실패하는 것을 확인했다. 원인은 두 패키지가 자체 eslint devDependency 없이 루트 `eslint@^8`(8.57.1)을 쓰면서 공유 설정의 eslint 9용 규칙을 로드해 크래시하는 것이다. 의존성 변경이 필요해 본 요구사항 범위에서 제외하고 후속 과제로 남겼다(회고 참조).
- **2026-09-08**: `useDebounce`가 `callback(timeoutRef.current)`로 인자를 유실하던 버그를 `callback(...args)`로 고쳤다. 미사용 변수 경고가 실제 버그였다.
- **2026-09-08**: storybook flat config를 적용하니 `storybook/no-renderer-packages` 17건이 새로 나왔다. story 타입 import를 `@storybook/nextjs-vite`로 옮기고 Storybook 규칙 문서를 갱신하는 요구사항(#6)을 추가했다.
- **2026-09-08**: FE-REQ-002 검증 중 남아 있던 `@repo/ui` lint 경고 23건을 별도 요구사항으로 분리해 작성했다.
