---
id: SRV-REQ-132
split_from: SRV-REQ-009
feature: F000
area: srv
kind: API
title: "플랫폼 > 꺼 둔 경로 410 API 정의"
priority: high
labels: [API 정의, 플랫폼]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

꺼 둔 경로가 주는 410 응답과 옮겨 간 경로를 정의한다.

404 가 아니라 410 이라 의도한 제거임이 드러난다.

---

## API Specs

### 꺼 둔 경로

| 경로 |
|---|
| `/api/missions*` |
| `/api/users/points*` |
| `/api/users/achievements` |
| `/api/users/dashboard` |
| `/api/dashboard*` |
| `/api/feed*` |
| `/api/investment-insight/top` |

#### Response — 410

```json
{ "success": false, "code": "ENDPOINT_DORMANT", "revivable": true, "message": "This endpoint is dormant" }
```

---

## API Integration

### 1. 요청 조건

- 살아 있는 라우터보다 먼저 건다.
- 경고 로그는 경로마다 처음 한 번만 남긴다.
- `/api/investment-insight/insights` 는 살아 있다.

### 2. 옮겨 간 경로

| 옛 경로 | 지금 |
|---|---|
| `/api/investment-notifications` | `/api/notifications`(Kotlin). 알림은 `signal_update` 1종이고 금액이 없다 |
| `/api/goals` | 서버에서 404. BFF 는 410. 목표는 저축 서비스 몫 |
| `/api/onboarding/status` | 없음. 도메인 선택은 `SRV-REQ-048` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-7, 8, 12, 13, 16, 20~23, 36~38 이 파일
