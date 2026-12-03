---
id: FE-REQ-052
area: frontend
kind: ARCH
title: "공통 > zone 레지스트리 구조 정의"
priority: high
labels: [구조 정의, 공통]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-005-domain-zones.md
---

## Summary

어떤 경로를 어느 zone 앱이 맡는지 한 곳에 두는 레지스트리 구조를 정의한다(`ADR-005`, zone = 도메인).

레지스트리는 `packages/core/src/zones/registry.json` 하나이고, TypeScript(`registry.ts`)와 CommonJS(`registry.cjs`)가 같은 파일을 읽는다. 셸의 rewrites는 여기서 만든다.

---

## Requirements

### zone 목록

| id | 앱 | 경로 | 개발 포트 | assetPrefix |
|---|---|---|---|---|
| `shell` | `web` | `/`, `/home`, `/login`, `/onboarding`, `/settings`, `/alerts`, `/streaming-probe` | 3100 | 없음 |
| `invest` | `web-investment` | `/investments`, `/coach`, `/search`, `/portfolio`, `/plan` | 3002 | `/investment-static` |
| `savings` | `web-savings` | `/goals` | 3003 | `/savings-static` |
| `household` | `web-household` | `/household` | 3004 | `/household-static` |
| `tips` | `web-tips` | `/tips` | 3005 | `/tips-static` |
| `mobile` | `web-mobile` | `/m` | 3006 | `/mobile-static` |

- `mobile`은 도메인이 아니라 휴대폰 화면 전용 zone이다 (`ADR-012`).

### 항목 값

| 값 | 뜻 |
|---|---|
| `pathPrefixes` | zone 사이에 겹치지 않는다. 정확히 같거나 `prefix/`로 시작할 때 맞는다 |
| `hostedIn` | 그 화면을 지금 서비스하는 앱. zone 간 이동 판정의 기준이다 |
| `domainPackage` | 화면 코드 패키지(`packages/domain-*`). 셸과 휴대폰 zone은 없음 |
| `assetPrefix` | 개발 서버의 정적 경로. 운영 빌드는 모든 zone이 `/_next`를 같이 쓴다 |

- 앱에 경로 상수를 복사하지 않는다.
- TypeScript와 CommonJS의 계산이 같은지는 테스트가 대조한다.

### 셸 rewrites

| 항목 | 값 |
|---|---|
| 생성 | 레지스트리에서 만든다. 손으로 쓰지 않는다 |
| zone 주소 | 환경 변수 `ZONE_<ID>_ORIGIN` |
| 우선순위 | `fallback`. 셸에 같은 화면이 있으면 셸이 받는다 |

### 확인 기준

- 셸을 켜면 `/goals`, `/household`, `/tips`, `/coach`가 각 zone으로 간다.
- `TAX_ZONE_ORIGIN`은 코드에 없다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2, FR-3 이 파일 · FR-4, FR-5 FE-REQ-052-02 · FR-6, FR-7 FE-REQ-052-03 · FR-1, FR-8 FE-REQ-052-04
- **2026-11-20**: 휴대폰 zone 추가 (`FE-REQ-071`). 셸 개발 포트 3000에서 3100으로 (`OPS-002`)
- **2026-11-19**: 투자 경로에 `/plan` 추가
- **2026-11-18**: 셸 경로에 `/alerts` 추가
- **2026-11-10**: 투자 경로에 `/portfolio` 추가 (`FE-REQ-069`)
- **2026-11-05**: 금융 팁 화면이 `web-tips`에서 서비스 시작 (`FE-REQ-058`)
- **2026-11-04**: 가계부 화면이 `web-household`에서 서비스 시작 (`FE-REQ-057`)
- **2026-11-03**: 저축 화면 이전(`FE-REQ-056`). 운영 빌드 정적 파일을 `/_next`로 합침, 공용 설정 프리셋 (`FE-REQ-054`, `ADR-005` 개정)
- **2026-11-02**: 구현 완료. 투자 화면 이전 (`FE-REQ-053`)
- **2026-10-30**: 신규
