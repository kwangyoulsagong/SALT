---
id: FE-REQ-219
split_from: FE-REQ-052
area: frontend
kind: ARCH
title: "공통 > zone 규칙 문서 구조 정의"
priority: high
labels: [구조 정의, 공통]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-005-domain-zones.md
---

## Summary

zone = 도메인 결정을 규칙 문서에 반영하는 기준을 정의한다.

`microfrontend.md`가 zone 경계의 기준 문서이고, 다른 문서의 서피스 표와 슬라이스 레지스트리를 여기에 맞춘다.

---

## Requirements

### `.claude/rules/microfrontend.md`

| 절 | 내용 |
|---|---|
| §1 | zone = 도메인 |
| §2 | 셸의 책임, 도메인 격리, zone 앱은 얇게, `CrossZoneLink`, `AppNavigation`, 동시 배포, 경로 prefix와 assetPrefix 유일 (`ADR-005` §2) |

- `세 조건`, `탭으로 자르지 않는다` 문장은 두지 않고 `ADR-005`를 링크한다.
- 문서는 200줄 이하다.

### 함께 맞추는 문서

- `salt-microFe/CLAUDE.md`
- 루트 `CLAUDE.md` 서피스 표
- `layered-architecture.md` §4 슬라이스 레지스트리의 도메인 패키지 열

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-8
