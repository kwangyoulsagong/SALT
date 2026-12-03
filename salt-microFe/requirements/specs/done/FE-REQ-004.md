---
id: FE-REQ-004
title: 공통 > @repo/message-event-bus · @repo/mocks lint 구조 정의 — eslint 8 · 9 혼용 해소
priority: medium
labels: [구조 정의, 공통, chore, tooling, lint, tech-debt, type-safety]
created: 2026-09-08
updated: 2026-09-08
revised: 2026-12-03
---

## Summary

`@repo/message-event-bus` 와 `@repo/mocks` 가 올바른 eslint 버전으로 실행되고 `--max-warnings 0` 을 통과하도록 하는 기준을 정의한다. 두 패키지는 자체 eslint devDependency 가 없어 워크스페이스 루트의 `eslint@^8`(8.57.1)로 실행되는데, 공유 flat config 는 eslint 9 기준 `typescript-eslint` v8 규칙을 로드하므로 규칙 로딩 단계에서 `TypeError` 로 크래시한다.

(1) 실행 환경을 고정하고 (2) 그렇게 처음 드러난 실제 경고를 고친다. 범위는 `salt-microFe/packages/message-event-bus/**`, `packages/mocks/**`, `packages/ui/package.json`(같은 재발 위험 차단)이며 `bff/**`, `salt-server/**` 는 변경하지 않는다.

---

## Requirements

### eslint 실행 환경 고정 (FR-1)

- `packages/message-event-bus`, `packages/mocks` 에 `eslint: ^9.19.0` devDependency 를 선언한다.
- 재발 방지를 위해 `packages/ui` 도 암묵적 해석에 의존하지 않도록 같은 선언을 추가한다.
- 공유 설정(`packages/eslint-config/**`)과 루트 `eslint: ^8` 은 바꾸지 않는다. 앱 3개는 `next lint` + eslint 8 로 동작하므로 건드리지 않는다.

### `window` singleton 타입 정리 — `no-explicit-any` 3건 (FR-2)

- `(window as any)` 캐스팅(`as any`)을 제거하고 `Window & typeof globalThis & { __MESSAGE_EVENT_BUS_INSTANCE__?: MessageEventBus }` 지역 타입으로 대체한다.
- SSR 가드(`typeof window === "undefined"`) 동작은 그대로 유지한다.
- `declare global` 로 전역 `Window` 를 확장하지 않는다(소비 앱 타입 오염 방지).

### 미사용 파라미터 정리 — `no-unused-vars` 1건 (FR-3)

- `generateAccounts` 는 목 계좌를 무작위 생성하므로 사용하지 않는 `userSeqNo` 파라미터를 제거한다.
- 호출 체인(`generateAccountList`, `openBankHandlers` 의 account list handler)도 같이 정리한다. 목 응답 shape 은 바꾸지 않는다.

### `@repo/mocks` check-types 복구 (FR-4)

- `packages/mocks/tsconfig.json` 에 형제 패키지와 동일하게 `module: "ESNext"`, `moduleResolution: "Bundler"` 를 추가한다.
- 소스 import 경로는 바꾸지 않는다.

### 게이트 복구 (FR-5)

- `pnpm --filter @repo/message-event-bus lint`, `pnpm --filter @repo/mocks lint` 가 `--max-warnings 0` 으로 통과한다.
- 루트 `pnpm lint`(turbo lint)가 전체 통과한다.
- 세 앱과 `@repo/ui` 에 회귀가 없다(tsc/lint/build/build-storybook).

### 하지 않는 것

- 앱(`apps/**`) eslint 8 → 9 마이그레이션. `next lint`(Next 14)와 묶여 있어 별도 과제다.
- 공유 설정 `packages/eslint-config/**` 변경(예: ignore 목록에 `.next/**`, `storybook-static/**` 승격).
- `@repo/ui` 의 미사용 `@storybook/react`, `@storybook/blocks` v8 의존성 제거.
- 테스트 코드 신규 작성.
- `bff/**`, `salt-server/**` 변경.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경(작업 전 상태): FE-REQ-003 으로 `@repo/ui` lint 를 통과시킨 뒤에도 루트 `pnpm lint`(turbo lint)가 실패했다. 남은 실패는 경고가 아니라 eslint 실행 크래시(`@typescript-eslint/no-unused-expressions` 로딩 — `no-unused-expressions`).
    ```text
    pnpm --filter @repo/message-event-bus lint   # exit 2, ESLint: 8.57.1
      TypeError: Error while loading rule '@typescript-eslint/no-unused-expressions':
      Cannot read properties of undefined (reading 'allowShortCircuit')
      at .../eslint@9.19.0/node_modules/eslint/lib/rules/no-unused-expressions.js:75
      at .../eslint@8.57.1/node_modules/eslint/lib/linter/linter.js:895
    pnpm --filter @repo/mocks lint               # 같은 크래시
    pnpm --filter @repo/ui lint                  # OK (eslint 9.19.0로 실행됨)
    ```
  - 추가 확인: `packages/ui` 는 `eslint` 를 직접 선언하지 않았지만 storybook 계열 의존성 덕분에 로컬 `.bin/eslint` 가 9.19.0 으로 잡혀 우연히 통과했다. eslint 를 실제로 실행하자 드러난 경고는 `packages/message-event-bus/src/MessageEventBus.ts` 의 `(window as any).__MESSAGE_EVENT_BUS_INSTANCE__` 3건(`no-explicit-any`)과 `packages/mocks/src/openBank/responses/openBankingResponse.ts:104` 의 `generateAccounts(userSeqNo)` 미사용(`no-unused-vars`). `pnpm --filter @repo/mocks check-types` 도 `TS2835` 4건으로 실패했는데, `packages/mocks/tsconfig.json` 만 `module`/`moduleResolution` override 가 없어 `@repo/typescript-config/base.json` 의 `NodeNext` 를 그대로 상속하기 때문이다(형제 패키지 `ui`, `message-event-bus` 는 `Bundler` 로 override).
  - 조사 근거: pnpm 은 직접 선언한 dependency 의 실행 파일만 그 패키지의 `node_modules/.bin` 에 링크하고 없으면 루트 `.bin` 으로 폴백 · eslint 9 flat config/rule 은 eslint 8 런타임과 비호환(`@typescript-eslint/no-unused-expressions` 같은 `@typescript-eslint` 확장 규칙이 base rule 을 가져와 옵션 스키마 어긋남) · `Window & typeof globalThis & { __SLOT__?: T }` 교차 타입이 `declare global` 보다 좁은 선택 · `moduleResolution: "NodeNext"` 는 상대 import 확장자를 요구(`TS2835`)하므로 번들러 소비 source-only 패키지는 `"Bundler"` · 레포 event bus 규칙은 payload/콜백에 `any` 금지(`.claude/rules/event-bus.md`)
  - 확인 기준: 루트 `pnpm lint` exit 0 · `@repo/message-event-bus`, `@repo/mocks`, `@repo/ui` 각각 lint 0 warnings / check-types 통과 · `packages/message-event-bus/src/**` 에 `any` 없음 · `eslint-disable` 주석이나 `--max-warnings` 상향으로 해결한 항목 없음 · `packages/eslint-config/**` 와 루트 `package.json` 의 eslint 버전 불변 · `shell`, `goals`, `investments` 의 `tsc --noEmit`/`lint`/`build` 통과 · `pnpm --filter @repo/ui build-storybook` 성공 · event bus 의 SSR 가드와 MFE singleton 동작(`window` slot 재사용) 유지
  - 상태: done — 루트 `pnpm lint` 6/6 통과, 3패키지 check-types, 3앱 tsc/lint/build, build-storybook 통과. `requirements/specs/done/` 에 위치
  - 2026-10-29 전수 조사: shell/goals/investments 앱 · Module Federation · `@repo/mocks` · `message-event-bus` 는 `FE-REQ-007` · `ADR-001` 로 대체되어 지금 없다(`apps/` 는 `web` · `web-tax`). 본문은 당시 기록으로 둔다
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-08**: `pnpm install`로 `pnpm-lock.yaml`이 갱신됐다. 의도한 변경은 eslint 9.19.0 3건이고, 그 외에 floating specifier(`turbo: latest`)와 전이 의존성 재해석(`debug`, `@types/estree`, storybook webpack builder 엔트리 정리)이 함께 반영됐다. 설치된 turbo 바이너리는 2.3.4로 동일하고 모든 검증 명령이 통과한다.
- **2026-09-08**: `@repo/mocks`의 `check-types` 실패(`TS2835` 4건)가 tsconfig 상속 문제임을 확인하고 요구사항 #4로 포함했다.
- **2026-09-08**: eslint를 실행 가능하게 만든 뒤 드러난 실제 경고 4건(`any` 3, 미사용 파라미터 1)을 수정 요구사항에 포함했다.
- **2026-09-08**: FE-REQ-003 검증에서 확인된 `@repo/message-event-bus`, `@repo/mocks` lint 크래시를 별도 요구사항으로 분리해 작성했다.
