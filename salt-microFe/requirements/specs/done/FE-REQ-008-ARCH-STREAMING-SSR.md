---
id: FE-REQ-008
area: fe
kind: ARCH
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
title: "공통 > App Router > 라우팅 구조 정의"
priority: critical
labels: [구조 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

App Router 라우팅의 구조를 정의한다.

라우팅 디렉터리는 앱 루트에 두고, 라우트 파일은 화면 슬라이스를 다시 내보내기만 한다.

---

## Requirements

### 파일

| 대상 | 기준 |
|---|---|
| 라우팅 | `apps/*/app/**` |
| 라우트 파일 | `@/pages/*` 또는 `@repo/domain-*/pages/*` re-export |
| 루트 `pages/` | 빈 폴더 (README 만) |
| 루트 레이아웃 | `<html>` · `<body>` 껍데기. 프로바이더는 `"use client"` 로 따로 둔다 |

### 경로

| 경로 | zone |
|---|---|
| `/`, `/home` | 셸 |
| `/investments` | 투자 |
| `/goals`, `/goals/addgoals` | 저축 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 ~ 4 이 파일 / FR-10 ~ 15 FE-REQ-008-02 / FR-20 · 21 · 24 ~ 26 FE-REQ-008-03 / FR-30 ~ 32 FE-REQ-008-04 / FR-5 · 22 · 23 은 삭제(web-tax, ADR-002)
- **2026-11-02**: 화면을 도메인 zone 으로 이동(FE-REQ-052 · 053), `web-tax` 삭제
- **2026-09-09**: 초판. Pages Router 유지, 스트리밍 없는 App Router, CSR 대신 App Router + Suspense 선택(ADR-001)
