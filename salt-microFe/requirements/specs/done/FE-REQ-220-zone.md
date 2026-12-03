---
id: FE-REQ-220
split_from: FE-REQ-053
area: frontend
kind: ARCH
title: 투자 > web-investment zone 구조 정의
priority: high
labels: [구조 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-005-domain-zones.md
---

## Summary

투자 화면을 서비스하는 zone 앱의 구조를 정의한다.

`apps/web-investment` 가 패키지 pages 를 라우트로 조립하고, 셸이 그 경로를 넘겨 보낸다.

---

## Requirements

### 레지스트리

| 항목 | 값 |
|---|---|
| 앱 | `web-investment` (`hostedIn` 도 같다) |
| dev 포트 | 3002 |
| 정적 경로 | `/investment-static` |
| 경로 | `/investments` `/coach` `/search` `/portfolio` `/plan` |
| `basePath` | 없음 |

---

### 라우트

- `/investments`, `/investments/[symbol]`, `/investments/sitemap.xml`
- `/coach/report`, `/coach/signals/[signalType]`, `/coach/chat`, `/coach/settings`
- `/search`, `/portfolio`, `/portfolio/transactions`, `/plan`
- 앱은 라우트만 두고 화면은 패키지에서 가져온다.

---

### 이동과 연결

- zone 안 이동은 같은 앱 안 이동이다. 셸과 투자 사이는 문서 이동이고 셸 링크는 `ZoneLink` 를 쓴다.
- 실시간 시세 WebSocket 과 해설 SSE 는 투자 zone 이 연다.
- 셸 홈은 투자 값을 BFF 홈 카드로 받는다(`FE-REQ-055`, `BFF-REQ-046`).
- 셸 `/settings` 의 투자 설정은 `/coach/settings` 로 가는 링크 한 줄이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
