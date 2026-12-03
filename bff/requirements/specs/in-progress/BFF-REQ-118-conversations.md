---
id: BFF-REQ-118
split_from: BFF-REQ-028
feature: F006
area: bff
kind: API
title: "AI 코치 > 대화 > 지난 대화 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, AI 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

지난 대화 목록, 메시지 목록, 삭제 API를 정의한다.

최신 것부터 커서로 나눠 읽는다.

---

## API Specs

### GET /api/app/coach/conversations

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `limit` | integer | 아니오 | 1~50. 밖이면 서버에 넘기지 않는다 |
| `cursor` | uuid | 아니오 | 앞 응답의 `nextCursor` |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `data.items[]` | `id`, `title`, `messageCount`, `lastMessageAt` |
| `data.nextCursor` | 더 없으면 `null` |

### GET /api/app/coach/conversations/:id/messages

- Query는 목록과 같다.

#### Response — 200

| 필드 | 설명 |
|---|---|
| `data.items[]` | `id`, `role`, `sentences`, `status`(`streaming` · `complete` · `failed`), `source`, `links`, `gaps`, `errorCode`, `card`, `createdAt` |
| `data.nextCursor` | 더 없으면 `null` |
| `data.keep` | 보관 한도 `{ "questions", "days" }` 또는 `null` |

### DELETE /api/app/coach/conversations/:id

- 응답 204.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_CURSOR` | 커서가 uuid가 아니다 |
| 400 `INVALID_CONVERSATION_ID` | 대화 번호가 uuid가 아니다 |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 모양이 틀린 행 | 그 행만 뺀다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 · 31 BFF-REQ-028 · FR-49 · 29 BFF-REQ-118 · FR-32 BFF-REQ-119 · FR-40~42 BFF-REQ-120 · 028-06 · FR-43 · 44 BFF-REQ-122 · FR-26 · 45 · 48 BFF-REQ-101 · FR-20~25 · 27 · 28 · 30 홈은 BFF-REQ-046으로 대체 · FR-46 · 47 설정 한 화면은 만들지 않음
- **2026-11-19**: 대화 보관 한도(`keep`), `INVALID_CURSOR`, 패널 배치 구현, 경로를 `/api/app/coach/panel-layout`으로 정정, 답 링크 `plan` 추가
- **2026-11-18**: 대화, 카드, 브리핑, 포지션, 거래 기록, 알림 구현. 포지션 경로를 `/api/app/portfolio/position`으로 정정
- **2026-11-06**: 옛 3단계 온보딩 계약 은퇴(`BFF-REQ-046`)
- **2026-09-21**: 홈 3블록, 포지션, 알림, 설정 계약 추가(`ADR-002`)
