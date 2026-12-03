---
id: FE-REQ-217
split_from: FE-REQ-052
area: frontend
kind: ARCH
title: "공통 > zone 경계 > lint 규칙 구조 정의"
priority: high
labels: [구조 정의, 공통]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-005-domain-zones.md
---

## Summary

도메인 경계와 zone 간 링크를 lint와 쓰기 훅으로 막는 구조를 정의한다.

규칙 표는 `packages/eslint-plugin-fsd/layer-rules.cjs` 한 파일이고 ESLint와 `layer-check.mjs` 훅이 같이 읽는다.

---

## Requirements

### 도메인 경계

| 위치 | 금지 |
|---|---|
| `packages/domain-A` | 다른 `domain-*` 가져오기 |
| 셸 `apps/web` | `domain-*` 가져오기 |
| 도메인 zone 앱 | 자기 것이 아닌 `domain-*` |
| zone 앱 `apps/web-*/src` | `entities`, `features`, `widgets` 두기 |
| 휴대폰 zone `apps/web-mobile` | `domain-*`의 `mobile` 진입점 밖 가져오기 |
| `@repo/web-shared` | `domain-*` 가져오기 |

### zone 간 링크

- `packages/eslint-plugin-zone`의 `no-cross-zone-link`가 다른 zone 경로에 `next/link`의 `<Link>`를 쓰면 실패시킨다.
- 대상 경로는 파일이 놓인 앱을 기준으로 레지스트리 전체에서 계산한다. `domain-*` 파일은 그 도메인 zone 앱으로 본다.
- 대신 `<a>`나 `CrossZoneLink`를 쓴다.

### 확인 기준

- 도메인 사이 가져오기, 셸에서 도메인 가져오기, zone 앱 안 `features`가 각각 실패한다.
- 다른 zone 경로에 `<Link>`를 쓰면 실패한다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4, FR-5
- **2026-11-20**: 휴대폰 zone 규칙 추가
- **2026-11-02**: 구현. 도메인 간 금지는 훅 실행 테스트로 확인
