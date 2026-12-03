---
id: FE-REQ-131
split_from: FE-REQ-009
area: fe
kind: ARCH
title: "공통 > 프론트 구조 > 레이어 검사 구조 정의"
priority: critical
labels: [구조 정의, 공통, architecture, fsd, refactoring, layer-check, migration]
created: 2026-09-09
revised: 2026-12-03
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
reference: https://feature-sliced.design/kr/docs/guides/tech/with-nextjs
---

## Summary

레이어 규칙을 지키게 하는 검사 구조를 정의한다.

규칙을 어기는 파일은 쓰기 직전의 훅이 막고, 에디터에서는 lint 가 같은 내용을 알려 준다.

---

## Requirements

### 검사 수단

| 수단 | 시점 | 결과 |
|---|---|---|
| 쓰기 훅 (`layer-check`) | 파일 수정 직전 | exit 2 로 차단 |
| lint 규칙 `@repo/fsd/layers` | 에디터, `pnpm lint` | 오류 표시 |
| 훅 시험 `pnpm test:layer-check` | 규칙 변경 시 | 훅을 실제로 실행해 차단과 통과를 확인 |

- 훅과 lint 는 같은 규칙 표 하나를 읽는다.

---

### 차단하는 것

| 대상 | 예 |
|---|---|
| 상위 레이어 가져오기 | `entities` 에서 `@/features/...` |
| 같은 레이어의 다른 슬라이스 | `features` 에서 다른 feature |
| 슬라이스 내부 경로 | `@/entities/tax/model/types` |
| 슬라이스를 벗어나는 상대 경로 | `../../shared/api` |
| 다른 앱의 `src` | `apps/web-*` 에서 `apps/web/src/**` |
| 도메인 경계 | 도메인 패키지끼리, 셸에서 도메인 패키지, zone 앱에서 다른 도메인 |
| zone 앱의 화면 코드 | `apps/web-*/src/{entities, features, widgets}` |
| 휴대폰 경계 | 휴대폰 zone 에서 데스크톱 화면, `mobile` 에서 `pages` |
| 라우팅 파일의 import | `@/pages`, `@/app` 이 아닌 alias |
| 목록에 없는 슬라이스 | 새 폴더 |

- 예외는 `*.css` 토큰 파일과 `@repo/web-shared` 의 정해진 입구 5개(`ui/frame`, `layout/sign-in`, `layout/mobile`, `layout/mobile/home`, `api/server`)다.

---

### 경로 alias

| 항목 | 요구 |
|---|---|
| alias | `@/entities`, `@/features`, `@/widgets`, `@/pages`, `@/app` |
| `shared` | `@repo/web-shared/{세그먼트}` |
| 다른 레이어 | alias 로 가져온다 |
| 같은 슬라이스 안 | 상대 경로로 가져온다 |
| 설정 위치 | `tsconfig` 의 `paths` 에 레이어마다 두 줄 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FE-REQ-009-frontend-fsd-layer-structure 에서 나눔
