---
id: SRV-REQ-212
split_from: SRV-REQ-048
feature: F015
area: server
kind: API
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
title: "알림 > 알림 목록 · 도메인별 설정 API 정의"
priority: high
labels: [API 정의, API 연동, 계정 · 알림]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

알림 목록, 안 읽은 수, 읽음 처리, 도메인별 알림 설정 API를 정의한다.

알림은 도메인마다 꺼진 상태로 시작하고, 켠 도메인의 알림만 온다.

---

## API Specs

### GET /api/notifications

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `page` | number | X | 1부터. 기본 1 |
| `size` | number | X | 기본 20, 최대 50 |

#### Response — 200

```json
{ "success": true, "message": "success",
  "data": { "page": 1, "size": 20, "total": 1,
    "items": [ { "id": "n1", "kind": "signal_update", "symbol": "BTC", "messageCode": "coach.decision_changed", "params": {}, "isRead": false, "createdAt": "2026-12-03T00:00:00.000Z" } ] } }
```

| 필드 | 설명 |
|---|---|
| `kind` | `signal_update`, `goal_reached`, `fixed_cost_increased` |
| `messageCode`, `params` | 문장은 프론트가 만든다. 금액은 담지 않는다 |

### GET /api/notifications/unread-count

#### Response — 200

| 필드 | 설명 |
|---|---|
| `unreadCount` | 목록에 보이는 범위의 안 읽은 수 |

### PATCH /api/notifications/{id}/read

- 본인의, 켠 도메인 알림만 읽음 처리한다. `data: true`.

### PATCH /api/notifications/read-all

- 켠 도메인의 알림을 모두 읽음. `data: true`.

### GET /api/notifications/prefs

#### Response — 200

| 필드 | 설명 |
|---|---|
| `domains[].domain` | `invest`, `savings`, `household` |
| `domains[].enabled` | 기본 `false` |

### PUT /api/notifications/prefs/{domain}

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `enabled` | boolean | O | 켬, 끔 |

#### Error

| 코드 | 경우 |
|---|---|
| `NOTIFICATION_DOMAIN_UNKNOWN` | 없는 도메인 |
| `NOTIFICATION_PREF_VALUE_INVALID` | JSON boolean 이 아님 |

---

## API Integration

### 1. 요청 조건

- 로그인한 사용자만. 알림은 다른 서비스의 이벤트를 받아 만든다.

### 2. 응답 → 화면 매핑

| 값 | 화면 |
|---|---|
| 목록과 안 읽은 수 | 알림 화면과 벨(BFF 가 부른다) |

### 3. 조회 동작

- 구독하는 이벤트: `savings.GoalReached`, `household.FixedCostIncreased`, `coach.DecisionChanged`
- 투자 알림은 24시간 뒤 만료되고 같은 알림은 2시간 억제한다. 저축, 가계부 알림은 30일.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 설정을 켠 적 없음 | 알림이 가지 않는다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 만료 정리 | notification 서비스 안에서 한다 |

### 6. 검증

- 꺼진 도메인의 알림은 0건.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-048 의 Changelog 에 대응표가 있다
