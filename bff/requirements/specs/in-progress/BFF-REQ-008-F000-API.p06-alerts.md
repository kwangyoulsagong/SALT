---
id: BFF-REQ-008-06
feature: F000
area: bff
kind: API
title: "공통 > 알림 > 목록 값 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

알림 목록에 담는 값을 정의한다.

알림은 문장 대신 문구 코드(`messageCode`)와 치환 값만 담고, 금액을 담지 않는다.

---

## API Specs

### GET /api/app/alerts

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `page` | integer | 아니오 | 1 이상. 틀리면 1 |

#### Response — 200

```json
{ "alerts": [{ "id": "...", "kind": "signal_update", "symbol": "BTC", "messageCode": "coach.decision_changed", "params": {}, "target": "invest.symbol", "isRead": false, "createdAt": "2026-12-03T01:00:00.000Z" }], "unreadCount": 1, "nextPage": null }
```

| 필드 | 설명 |
|---|---|
| `kind` | `signal_update` · `goal_reached` · `fixed_cost_increased` |
| `target` | `invest.symbol` · `invest.coach` · `savings.goals` · `household.board` |
| `params` | 문자열 값만 |

### GET /api/app/alerts/unread-count

```json
{ "unreadCount": 1 }
```

### PATCH /api/app/alerts/:id/read, PATCH /api/app/alerts/read-all

- 하나 또는 모두를 읽음으로 바꾼다. 응답 204.

---

## API Integration

### 1. 요청 조건

- 서버 `/notifications`와 `/notifications/unread-count`를 함께 부른다. `no-store`로 응답한다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 모르는 `kind`, `messageCode` 없음 | 뺀다 |
| 금액처럼 보이는 키나 숫자 값 | `params`에서 뺀다. `symbol`은 남긴다 |
| 순서 | 최신순, 20건 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9 · 10 BFF-REQ-008 · FR-4 · 5 · 15~17 BFF-REQ-008-02 · FR-6 · 19 · 20 BFF-REQ-008-03 · FR-7 · 8 BFF-REQ-008-04 · FR-18 BFF-REQ-008-05 · FR-1~3 BFF-REQ-008-06 · FR-12 BFF-REQ-008-07. FR-11은 BFF-REQ-036-02, FR-21(목표 진행률)은 저축 API로 바뀜
- **2026-11-12**: 종목 뉴스의 서버 경로를 측정 태그가 붙는 경로로 바꿈
- **2026-11-06**: `GET /api/app/onboarding/status` 은퇴 (`BFF-REQ-046` FR-6)
- **2026-10-30**: 검색, 409 `TRACKED_ASSET_LIMIT`, 차트 `week` 추가
- **2026-10-28**: 알림 계약 구현
- **2026-09-22**: 닫은 경로 410
- **2026-09-21**: 검색, 북마크, 추적 상한 추가. 알림 1종 (`ADR-002`)
- **2026-09-18**: 관심 종목, 뉴스, 보유 요약, 초대 구현
