---
id: FE-REQ-071
feature: F019
area: frontend
kind: ARCH
title: 휴대폰 > PWA zone 구조 정의
priority: high
labels: [구조 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

휴대폰 PWA zone 의 구조를 정의한다(`ADR-012`).

`apps/web-mobile` 이 `/m/*` 를 서비스하고 도메인 패키지의 휴대폰 진입점을 조립한다.

---

## Requirements

### 앱

- 라우트는 `app/m/**`, `basePath` 없음.
- 레지스트리(`@repo/core/zones` `registry.json`): `surface: "mobile"`, 경로 `/m`, 포트 3006, dev 정적 경로 `/mobile-static`.
- 셸 rewrites 는 레지스트리에서 만든다. 운영은 공용 `/_next`, `pnpm static:merge` 대상이다.

---

### 레이어 규칙

- 규칙 표는 `layer-rules.cjs` 한 곳이다.
- `@repo/domain-*/mobile/*`, `@repo/web-shared`, `@repo/ui`, `@repo/core` 만 import 한다.
- `domain-*/pages/*` import 는 금지다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1,2 이 파일 · FR-3 FE-REQ-071-02 · FR-4 -03 · FR-5 -04 · FR-6 -05 · FR-7,8 -06
- **2026-11-26**: 함께 수정: `FE-REQ-062`
- **2026-11-21**: 함께 수정: `FE-REQ-073`, `FE-REQ-078`
- **2026-11-20**: 신규, done(`ADR-012` 순서 1). 실기기 설치 확인은 `QA-001` Q-7. 함께 수정 `FE-REQ-072` · `074` · `076`
