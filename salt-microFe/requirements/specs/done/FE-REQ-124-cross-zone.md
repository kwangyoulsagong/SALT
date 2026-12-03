---
id: FE-REQ-124
split_from: FE-REQ-007
area: fe
kind: ARCH
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
title: "공통 > Multi-Zones > zone 간 이동 구조 정의"
priority: critical
labels: [구조 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

zone 을 넘는 이동과 배포의 구조를 정의한다.

자체 호스팅에서 zone 사이는 문서 이동이고, prerender 와 문서 간 전환으로 완화한다.

---

## Requirements

### 링크

| 대상 | 기준 |
|---|---|
| zone 을 넘음 | `CrossZoneLink` (`<a>`) |
| 같은 zone | `next/link` |
| 강제 | 레지스트리 기반 커스텀 ESLint 규칙 |

### 배포

| 항목 | 기준 |
|---|---|
| 방식 | 자체 호스팅. 한 origin 에서 경로로 라우팅 (ADR-008) |
| 로컬 | `pnpm dev` 가 zone 을 동시에 띄우고 셸 rewrites 가 `localhost:<port>` 로 보낸다 |
| Server Actions | `experimental.serverActions.allowedOrigins` 에 사용자 대면 도메인을 쓴다 |
| 릴리스가 어긋나는 기능 | 기능 플래그로 함께 켠다 |

### hard navigation 완화

| 장치 | 기준 |
|---|---|
| 대기 표시 | zone 진입 링크에 `이동 중…` |
| prerender · 문서 간 전환 | FE-REQ-054 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 · 20 ~ 24 (FE-REQ-007 에서 나눔)
