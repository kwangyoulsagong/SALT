---
id: FE-REQ-126
split_from: FE-REQ-008
area: fe
kind: ARCH
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
title: "공통 > App Router > 서버 · 클라이언트 경계 구조 정의"
priority: critical
labels: [구조 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

서버 컴포넌트와 클라이언트 컴포넌트의 경계를 정의한다.

기본은 서버 컴포넌트이고, 상호작용이 필요한 잎만 클라이언트로 둔다.

---

## Requirements

### 경계

| 항목 | 기준 |
|---|---|
| `"use client"` | 상호작용, 브라우저 API, `useState` 가 필요한 잎에만 |
| 데이터 조회 | 서버 컴포넌트에서 쿠키를 읽어 BFF 를 부른다 |
| 인증 토큰 | httpOnly 쿠키. 브라우저 JS 와 `localStorage` 에 없다 |
| `@repo/ui` | 상호작용 컴포넌트는 자기 파일에 `"use client"` |
| props | 직렬화 가능한 값만. 함수, 클래스 인스턴스, `Decimal` 금지 |
| 렌더 | 서버 컴포넌트에서 `Date.now()`, `Math.random()` 으로 결과를 만들지 않는다 |
| 브라우저 API | 서버 컴포넌트에서 `window`, `localStorage`, `navigator` 0건 |

### 클라이언트 전용

| 대상 | 방식 |
|---|---|
| `MovableGrid` | `next/dynamic` + `ssr: false` |
| 트레이딩 차트 | effect 안의 `import()` |

### 번들

| 항목 | 기준 |
|---|---|
| 클라이언트 JS gzip 증가 | 40KB 이하, 측정값 기록 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10 ~ 15 (FE-REQ-008 에서 나눔)
