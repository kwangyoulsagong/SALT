---
id: FE-REQ-004
title: "공통 > 워크스페이스 패키지 lint · 타입 검사 구조 정의"
priority: medium
labels: [구조 정의, 공통]
created: 2026-09-08
updated: 2026-09-08
revised: 2026-12-03
---

## Summary

워크스페이스 패키지의 lint 와 타입 검사 구조를 정의한다.

패키지는 자기가 쓰는 eslint 9 를 직접 선언해 루트의 eslint 8 로 실행되지 않고, 번들러가 읽는 소스 패키지는 `Bundler` 방식으로 타입 검사를 한다.

---

## Requirements

### eslint 버전

| 항목 | 기준 |
|---|---|
| 공유 flat config 를 쓰는 패키지 | `eslint: ^9.19.0` 을 devDependency 에 직접 선언한다 |
| 선언이 없을 때 | 루트 `eslint@^8` 로 실행되어 규칙 로딩에서 `TypeError` 가 난다 |
| 루트 `eslint: ^8` · `packages/eslint-config/**` | 이 작업에서 바꾸지 않는다 |

---

### 통과 기준

| 항목 | 기준 |
|---|---|
| lint | `--max-warnings 0` 통과. `eslint-disable` 이나 경고 상한 올리기로 해결하지 않는다 |
| 루트 | `pnpm lint` exit 0 |
| 타입 | 패키지별 `check-types` 통과 |

---

### 타입 규칙

| 항목 | 기준 |
|---|---|
| 번들러가 읽는 소스 패키지의 tsconfig | `module: "ESNext"`, `moduleResolution: "Bundler"` |
| `window` 전역 저장 자리 | `Window & typeof globalThis & { … }` 지역 타입으로 좁힌다. `any` 와 `declare global` 을 쓰지 않는다 |
| 쓰지 않는 파라미터 | 호출하는 쪽까지 함께 지운다 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~5 이 파일(나누지 않음)
  - 지금 상태: 대상이던 `@repo/message-event-bus` · `@repo/mocks` 패키지와 shell · goals · investments 앱은 `FE-REQ-007` · `ADR-001` 로 대체되어 지금 없다. 위 기준은 남은 패키지에 해당한다
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정
- **2026-09-08**: 신규 · done — 두 패키지 lint 크래시 수정(`FE-REQ-003` 후속), 드러난 경고 4건(`any` 3, 미사용 파라미터 1)과 `@repo/mocks` check-types `TS2835` 4건 수정. `pnpm-lock.yaml` 갱신
