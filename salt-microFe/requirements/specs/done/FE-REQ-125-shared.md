---
id: FE-REQ-125
split_from: FE-REQ-007
area: fe
kind: ARCH
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
title: "공통 > Multi-Zones > 코드 공유 구조 정의"
priority: critical
labels: [구조 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

zone 사이의 코드 공유 구조를 정의한다.

공유는 workspace 패키지로만 한다.

---

## Requirements

### 패키지

| 패키지 | 내용 |
|---|---|
| `packages/tokens` | 플랫폼 중립 토큰 객체. 순수 TS 이며 `@vanilla-extract/css` 를 import 하지 않는다 |
| `packages/ui` | 웹 전용 컴포넌트 |
| `packages/core` | 플랫폼 무관 모델, API, 유틸 |
| `packages/web-shared` | 웹 shared 레이어와 zone 공용 레이아웃 |
| `packages/domain-*` | 도메인 화면. 자기 zone 만 소비한다 |

### 금지

| 항목 | 기준 |
|---|---|
| 다른 앱의 `src/**` import | 금지 |
| `domain-*` 끼리 import | 금지 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30 ~ 33 (FE-REQ-007 에서 나눔)
