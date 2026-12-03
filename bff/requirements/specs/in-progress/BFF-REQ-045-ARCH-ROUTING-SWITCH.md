---
id: BFF-REQ-045
area: bff
kind: ARCH
title: "공통 > 서버 이전 > 경로 전환 구조 정의"
priority: high
labels: [구조 정의, bff]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

서버를 새 구조로 옮기는 동안 서버 경로 앞부분마다 어느 서버로 보낼지 정하는 구조를 정의한다.

설정 파일 한 곳(`config/server-routes.json`)에서 `legacy` · `platform` · `shadow`를 고르고, 되돌릴 때는 값 하나만 바꾼다(`ADR-006`).

---

## Requirements

### 경로 정하기

| 값 | 동작 |
|---|---|
| `legacy` | 옛 서버. 기본값 |
| `platform` | 새 서버 |
| `shadow` | 옛 서버 응답을 돌려주고 새 서버에는 읽기만 따로 보낸다 |

- 가장 긴 앞부분이 이긴다.
- 파일을 저장하면 다시 켜지 않아도 1초 안에 반영한다. 파일이 깨지거나 잠깐 없으면 직전 값을 쓴다.
- 서버 주소는 서비스별로 설정한다(새 서버는 `PLATFORM_API_URL`).

### 지금 `platform` 경로

`/platform` · `/savings` · `/household` · `/content` · `/notifications` · `/identity` · `/auth` · `/users/profile` · `/coach/me/data` · `/ping/me/data` · `/notification/me/data` · `/notification/me/data-classification` · `/plan` · `/portfolio/me/data` · `/portfolio/me/data-classification`

- 나머지는 `legacy`다.

### 토큰과 추적

- 토큰 검증은 서버가 한다. BFF는 해석하지 않는다.
- BFF가 요청마다 추적 id(`traceparent`)를 만들어 서버에 넘긴다. 들어온 `traceparent`가 있으면 잇는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · FR-5~7 이 파일 · FR-2~4 BFF-REQ-045-02 · FR-8 은 마지막 단계(Changelog)
- **2026-11-26**: `/plan` · `/portfolio/me/data` 계열을 `platform`으로(S4a)
- **2026-11-13**: `/notification/me/data-classification`
- **2026-11-12**: `/auth` · `/users/profile` · 내 데이터 경로
- **2026-11-06**: `/notifications` · `/identity`
- **2026-11-05**: `/content`, 쿠키를 `Authorization`으로 바꾸는 단계 추가
- **2026-11-04**: `/household`, 추적 시험 정정
- **2026-11-03**: S0 구현(`4bc746f1` · `cc184c3a`), `/savings`
- **2026-10-30**: 신규. 관련: `SRV-REQ-043` · `049` · `OPS-001`
