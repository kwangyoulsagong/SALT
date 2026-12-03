---
id: FE-REQ-003
title: "공통 > UI 패키지 > lint 검사 구조 정의"
priority: medium
labels: [구조 정의, 공통, chore, design-system, lint, tech-debt, type-safety]
created: 2026-09-08
updated: 2026-09-08
revised: 2026-12-03
---

## Summary

공용 UI 패키지 lint 검사의 구조를 정의한다.

경고 0개로 통과해야 하며, 규칙 설정과 코드 작성 기준을 다룬다. 이 검사가 통과해야 저장소 전체 lint가 통과한다.

---

## Requirements

### 검사 기준

- `pnpm --filter @repo/ui lint`는 `--max-warnings 0`으로 통과한다.
- 경고를 `eslint-disable`, 규칙 끄기, 경고 허용 수 늘리기로 덮지 않고 원인 코드를 고친다.
- 규칙 옵션 조정은 ESLint 공식 옵션에 한하고 근거를 남긴다.

### 규칙 설정

- 공용 React 설정에 Storybook 권장 규칙을 더해 적용한다.
- 빌드 산출물 `storybook-static`은 검사에서 뺀다.
- 쓰지 않는 변수 규칙은 `ignoreRestSiblings: true`를 쓴다.
- `motion/react`와 `framer-motion`의 `motion` 가져오기를 금지한다(`FE-REQ-044`).

### 타입

- `any`를 쓰지 않는다.
- 디바운스와 스로틀 훅의 함수 타입 제약은 `(...args: never[]) => unknown`이고, 받은 인자를 그대로 넘긴다.
- 폼 입력 컴포넌트는 폼 값 타입을 제네릭으로 받는다.
- 스토리의 타입은 `@storybook/nextjs-vite`에서 가져온다.

### 코드 작성

- 상태를 가진 스토리 렌더는 대문자로 시작하는 컴포넌트로 뽑는다.
- `switch`의 `case` 안에서 변수를 선언하면 중괄호로 감싼다.
- JSX 글자 안의 따옴표는 이스케이프한다.

### 범위

- 공유 lint 설정, 서버와 BFF, 컴포넌트 API와 디자인, 앱 lint 경고는 바꾸지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~6 이 파일
- **2026-10-29**: 당시 앱 셋과 Module Federation, mocks 패키지는 없어짐(`FE-REQ-007`, `ADR-001`)
- **2026-09-08**: 작성과 완료. 경고 23건 해소, 디바운스 인자 유실 결함 수정, storybook 규칙 적용(`FE-REQ-001`, `FE-REQ-002` 후속)
