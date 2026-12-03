---
id: FE-REQ-007
area: fe
kind: ARCH
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
title: "공통 > Multi-Zones > zone 구성 구조 정의"
priority: critical
labels: [구조 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

웹 앱을 Next.js Multi-Zones 로 나누는 zone 구성의 구조를 정의한다.

셸 `apps/web` 하나와 도메인 zone 이 한 origin 에서 경로로 나뉘고, 표면 zone `apps/web-mobile` 이 `/m` 을 맡는다.

---

## Requirements

### zone

| zone 앱 | 경로 | dev 포트 | dev assetPrefix |
|---|---|---|---|
| `apps/web` (셸) | `/` `/home` `/login` `/onboarding` `/settings` `/alerts` | 3100 | 없음 |
| `apps/web-investment` | `/investments` `/coach` `/search` `/portfolio` `/plan` | 3002 | `/investment-static` |
| `apps/web-savings` | `/goals` | 3003 | `/savings-static` |
| `apps/web-household` | `/household` | 3004 | `/household-static` |
| `apps/web-tips` | `/tips` | 3005 | `/tips-static` |
| `apps/web-mobile` | `/m` | 3006 | `/mobile-static` |

### 규칙

| 항목 | 기준 |
|---|---|
| zone 목록 | `@repo/core/zones` 레지스트리 한 곳 |
| 경로 | zone 간에 겹치지 않는다 |
| 셸 rewrites | 레지스트리에서 생성한다. origin 은 `ZONE_<ID>_ORIGIN` |
| 운영 정적 파일 | 공용 `/_next`. zone 별 assetPrefix 는 dev 만 |
| Next.js | 15 이상 |
| Module Federation | `nextjs-mf`, `NextFederationPlugin`, `message-event-bus` 를 쓰지 않는다 |
| zone 간 통신 | URL 파라미터와 서버 상태 |
| 빌드 | `turbo build` 가 모든 zone 을 빌드한다 |

### 새 zone

| 항목 | 기준 |
|---|---|
| 만드는 때 | 새 도메인일 때만 (ADR-005) |
| 선행 | ADR-005 표 개정 |
| 그 밖 | 같은 zone 의 FSD 슬라이스로 만든다 |
| 근거 기록 | `.claude/rules/microfrontend.md` 의 표 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 3 · 4 · 6 ~ 8 · 10 ~ 12 이 파일 / FR-5 · 20 ~ 24 FE-REQ-007-02 / FR-30 ~ 33 FE-REQ-007-03 / FR-2 는 삭제(web-tax, FE-REQ-052)
- **2026-11-20**: 휴대폰 표면 zone `/m` 추가(ADR-012 · FE-REQ-071)
- **2026-11-03**: 운영 빌드 정적 파일을 공용 `/_next` 로(FE-REQ-054)
- **2026-11-02**: zone = 도메인으로 재편, `web-tax` 삭제(ADR-005 · FE-REQ-052). 새 zone 의 세 조건 기준을 대체
- **2026-09-09**: 초판. Multi-Zones 선택(ADR-001). Module Federation 은 App Router 미지원과 Next.js 지원 종료로 버림
