---
id: FE-REQ-132
split_from: FE-REQ-009
area: fe
kind: ARCH
title: "공통 > 프론트 구조 > 타입과 훅 구조 정의"
priority: critical
labels: [구조 정의, 공통, architecture, fsd, refactoring, layer-check, migration]
created: 2026-09-09
revised: 2026-12-03
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
reference: https://feature-sliced.design/kr/docs/guides/tech/with-nextjs
---

## Summary

슬라이스의 타입과 훅을 쓰는 규칙을 정의한다.

타입은 슬라이스의 `model` 에 모으고, 열거값은 enum 으로 쓴다.

---

## Requirements

### 타입

| 항목 | 요구 |
|---|---|
| 위치 | `{slice}/model/types.ts` |
| 데이터 구조, DTO | `interface` |
| 열거값 | `enum`. 문자열 리터럴 union 을 쓰지 않는다 |
| `type` | 두 개 이상을 조합할 때만 |
| `any` | 쓰지 않는다. 필요하면 `unknown` 과 타입 가드 |
| 요청, 응답 이름 | `{Action}{Entity}Request`, `{Action}{Entity}Response` |
| BFF 응답 타입 | BFF 의 계약이다. `packages/core` 에서 같이 쓰고 화면에서 다시 정의하지 않는다 |

---

### 훅

| 항목 | 요구 |
|---|---|
| 위치 | `lib` (store 접근 훅은 `model` 도 가능) |
| 파일 이름 | `use{동사}{명사}.ts` |
| 파일당 훅 | 1개 |
| 반환 타입 | 적는다 |

- store 셀렉터는 자기 가지만 타입으로 잡는다. 전체 상태 타입을 슬라이스에서 보지 않는다.
- `"use client"` 파일에는 enum 을 두지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FE-REQ-009-frontend-fsd-layer-structure 에서 나눔
