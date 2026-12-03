---
id: SLICE-F000-DORMANT-410
title: "루트 > 서버 > 동면 경로 410 슬라이스"
priority: medium
labels: [슬라이스, 서버]
created: 2026-10-27
revised: 2026-12-03
---

## Summary

쓰지 않는 서버 경로를 410 으로 닫고 홈 조립에서 빼는 슬라이스를 정의한다.

동면 경로를 부르면 410 `ENDPOINT_DORMANT` 가 온다. 홈 응답은 일부 원천이 실패해도 나오고, 홈에 `/tax` 링크가 없다.

---

## 범위

### 서버

| 경로 | 응답 |
|---|---|
| `/api/missions`, `/api/feed`, `/api/dashboard` | 410 |
| `/api/users/points`, `/api/users/achievements`, `/api/users/dashboard` | 410 |
| `/api/investment-insight/top` | 410 |

| 항목 | 내용 |
|---|---|
| 본문 | `{ success: false, code: "ENDPOINT_DORMANT", revivable: true, message }` |
| 로그 | 경로마다 한 번 |
| 되살리기 | 코드와 모델은 남아 있고 목록에서 빼면 된다 |

### BFF 와 화면

| 항목 | 내용 |
|---|---|
| 홈 조립 | 동면 원천을 부르지 않고, 실패한 블록은 `degradedBlocks` 에 담는다 |
| `/tax` | 진입 링크와 `web-tax` zone 이 없다(ADR-002, ADR-005) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: `SRV-REQ-009` FR-7 · 8, `SRV-REQ-007` FR-10 · 12~14, `BFF-REQ-007` FR-10~15 · 20~24, `FE-REQ-030` FR-3, `FEATURE-000` FR-10~14, `FEATURE-006` FR-4, `BFF-REQ-027`, `FE-REQ-052` 범위는 이 파일
- **2026-11-02**: `web-tax` zone 삭제(ADR-005, `FE-REQ-052`)
- **2026-10-27**: 동면 경로 410. 알림은 `F000-notification-kind-gate-slice`
