---
id: FE-REQ-360
split_from: FE-REQ-032
feature: F006
area: fe
kind: API
title: "알림 > 목록 · 배지 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

알림 목록 · 읽음 · 안 읽은 수 API 와 연동 방식을 정의한다.

첫 페이지는 서버에서 받아 화면에 실어 보내고, 다음 페이지와 배지는 브라우저에서 받는다.

---

## API Specs

### 알림 목록

`GET /api/app/alerts?page={page}`

Response — 200

```json
{ "alerts": [ { "id": "…", "kind": "signal_update", "symbol": "BTC", "messageCode": "coach.decision_changed", "params": {}, "target": "invest.symbol", "isRead": false, "createdAt": "…" } ], "unreadCount": 1, "nextPage": null }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `kind` | `signal_update` \| `goal_reached` \| `fixed_cost_increased` | 종류 |
| `messageCode` · `params` | string · object | 문구는 화면이 만든다 |
| `target` | `invest.symbol` \| `invest.coach` \| `savings.goals` \| `household.board` | 갈 곳 코드 |
| `nextPage` | number \| null | 다음 쪽 |

---

### 안 읽은 수

`GET /api/app/alerts/unread-count` → `{ "unreadCount": 1 }`

---

### 읽음

`PATCH /api/app/alerts/:id/read` — 204

`PATCH /api/app/alerts/read-all` — 204

---

## API Integration

### 1. 요청 조건

| 항목 | 규칙 |
|---|---|
| 첫 페이지 | 서버에서 쿠키 토큰으로 호출. 1.5초 제한, 저장 안 함(`no-store`) |
| 읽음 | `keepalive`, 재시도 0 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `messageCode` | 제목과 안내 한 줄. 모르는 코드는 줄을 그리지 않는다 |
| `unreadCount` | 벨 배지 |

### 3. 조회 동작

| 항목 | 동작 |
|---|---|
| 다음 페이지 | `더 보기` 로 `nextPage` 를 부른다 |
| 목록 신선도 | 60초 |
| 안 읽은 수 | 신선도 0, 폴링 0, 재시도 0 |

### 4. Empty / Error

| 상태 | 처리 |
|---|---|
| 알림 없음 | `새 알림이 없어요` + `설정에서 켠 도메인의 알림만 와요` |
| 로그인 전 | `로그인하면 알림을 볼 수 있어요` |
| 목록 실패 | `알림을 불러올 수 없어요` |
| 다음 쪽 실패 | `다음 알림을 불러오지 못했어요. 다시 눌러 주세요` |
| 서버 첫 조회 실패 · 시간 초과 | 자리표시를 보이고 브라우저가 다시 부른다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| `/alerts` | 목록 · 모두 읽음 |
| 모든 화면 머리 | 벨 배지 |

### 6. 검증

| 항목 | 기준 |
|---|---|
| 타입 | `@repo/core/alerts` 와 BFF 정의를 시험이 글자로 대조한다 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-032 의 FR-64 · 65 가 이 파일
- **2026-11-18**: 알림 화면(`feat/f006-alerts-screen`)
