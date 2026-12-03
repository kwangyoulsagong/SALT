---
id: SRV-REQ-029
feature: F006
area: srv
kind: API
title: "코치 > 대화 > 질문 · 목록 · 브리핑 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화의 질문 보내기, 대화와 메시지 목록, 지우기, 오늘의 브리핑 API 를 정의한다.

질문을 보내면 바로 201 과 답 자리 id 를 돌려주고, 답은 스트림 API(SRV-REQ-029-02)로 받는다.

---

## API Specs

응답은 모두 `{ "success": true, "message": …, "data": … }` 모양이고 아래는 `data` 만 적는다. 로그인한 사용자만 부른다.

### POST /api/coach/messages

- 질문을 저장하고 답 자리를 만든다. 분당 20번까지.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `conversationId` | uuid | 아니오 | 없으면 새 대화 |
| `content` | string | 둘 중 하나 | 500자까지 |
| `chip` | `sell_check` \| `weekly_amount` \| `risk_check` \| `mistake_review` | 둘 중 하나 | 추천 질문 |

#### Response — 201

```json
{ "conversationId": "…", "questionId": "…", "messageId": "…" }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `content` 와 `chip` 이 모두 없다 |
| 404 `COACH_CONVERSATION_NOT_FOUND` | 없거나 남의 대화 |
| 429 | 분당 한도 초과 |

---

### GET /api/coach/conversations

- 대화 목록을 돌려준다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `limit` | 1 ~ 50 | 아니오 | 기본 20 |
| `cursor` | uuid | 아니오 | 앞 응답의 `nextCursor` |

#### Response — 200

```json
{ "items": [{ "id": "…", "title": "이번 주 얼마 넣을까?", "messageCount": 2,
  "lastMessageAt": "2026-11-19T01:00:00.000Z", "createdAt": "2026-11-19T01:00:00.000Z" }], "nextCursor": null }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `cursor` 가 uuid 가 아니다 |

---

### GET /api/coach/conversations/:id/messages

- 메시지를 최신부터 돌려준다.

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | 예 | 대화 id |

#### Query Parameter

대화 목록과 같다.

#### Response — 200

```json
{ "items": [{ "id": "…", "role": "assistant", "content": "…", "intent": "weekly_amount", "status": "complete",
  "explanationSource": "rule", "links": [{ "kind": "plan" }], "gaps": [], "errorCode": null, "card": null,
  "createdAt": "2026-11-19T01:00:00.000Z" }], "nextCursor": null, "keep": { "questions": 100, "days": 90 } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `role` | `user` \| `assistant` | |
| `status` | `streaming` \| `complete` \| `failed` | |
| `links[].kind` | `risk_budget` \| `profit_plan` \| `behavior_mirror` \| `size_check` \| `symbol` \| `plan` | 답 아래 이동. `symbol` 은 종목 코드가 붙는다 |
| `gaps` | `risk` \| `plans` \| `behavior` \| `recommendation` \| `weekly_plan` | 못 읽은 재료 |
| `card` | object \| null | 답 카드 (SRV-REQ-028-04) |
| `keep` | `{ questions, days }` | 보관 한도 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | id 나 `cursor` 가 uuid 가 아니다 |
| 404 `COACH_CONVERSATION_NOT_FOUND` | 없거나 남의 대화 |

---

### DELETE /api/coach/conversations/:id

- 대화를 지운다.

#### Response — 204

#### Error

| 코드 | 경우 |
|---|---|
| 404 `COACH_CONVERSATION_NOT_FOUND` | 없거나 남의 대화 |

---

### GET /api/coach/briefing

- 오늘의 브리핑을 돌려준다. 저장하지 않는다.

#### Response — 200

```json
{ "generatedAt": "2026-11-19T01:00:00.000Z", "sentences": ["…"], "links": [], "gaps": [], "card": null, "explanationSource": "rule" }
```

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 순서 | 질문을 보낸 뒤 `messageId` 로 스트림을 연다 |
| 중계 | BFF (BFF-REQ-029) |

### 2. 응답 → 화면 매핑

| 값 | 화면 |
|---|---|
| `links` | 답 아래 이동 버튼. 경로는 화면이 정한다 |
| `gaps` | 못 읽은 재료는 서버 문장이 `불러올 수 없어요` 로 말한다 |
| `keep` | 대화 위 보관 한도 안내 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀. 응답 모양은 지금 코드 기준
  - FR: FR-1, FR-2, FR-28, FR-29, FR-32, FR-49 이 파일 · FR-3~11 SRV-REQ-029-02 · FR-30 SRV-REQ-029-03 · FR-40, FR-41, FR-43, FR-44 SRV-REQ-029-04 · FR-42 SRV-REQ-029-05 · FR-20~27, FR-31, FR-47 은 홈과 온보딩 은퇴로 뺌 · FR-24, FR-45, FR-46 알림 계약은 Kotlin `notification`(SRV-REQ-048) · FR-48 Swagger
- **2026-11-19**: `keep` 과 커서 400 추가
- **2026-11-18**: 대화 경로 구현
- **2026-09-09**: 신규
