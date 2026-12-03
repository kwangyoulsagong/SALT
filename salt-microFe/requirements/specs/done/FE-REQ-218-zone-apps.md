---
id: FE-REQ-218
split_from: FE-REQ-052
area: frontend
kind: ARCH
title: "공통 > zone 앱 구조 정의"
priority: high
labels: [구조 정의, 공통]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-005-domain-zones.md
---

## Summary

도메인 zone 앱의 골격과 쓰지 않는 앱의 삭제 기준을 정의한다.

zone 앱은 라우트, 레이아웃, `next.config.js`만 가진다. 세금 zone `apps/web-tax`는 없다.

---

## Requirements

### zone 앱

| 항목 | 값 |
|---|---|
| 내용 | `app/` 라우트와 레이아웃, `next.config.js`, `package.json` |
| 설정 | `zoneNextConfig("<id>")` 프리셋. basePath 없음 |
| 화면 코드 | `packages/domain-*` |

### 삭제

- `apps/web-tax`와 turbo 파이프라인, 포트 표, 문서의 항목을 지운다 (`ADR-002` §5).

### 확인 기준

- `apps/web-tax`가 없다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6, FR-7
