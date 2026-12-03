---
id: BFF-REQ-028
feature: F006
area: bff
kind: API
title: "AI 코치 > 대화 > 묻기와 답 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, AI 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치에게 묻는 API와 답을 받는 스트림 API를 정의한다.

질문을 보내면 메시지 번호를 바로 돌려주고, 그 번호로 연 스트림에서 답이 나뉘어 온다.

---

## API Specs

### POST /api/app/coach/messages

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `conversationId` | uuid | 아니오 | 없으면 새 대화 |
| `content` | string | 조건 | `chip`이 없으면 필수 |
| `chip` | string | 조건 | `sell_check` · `weekly_amount` · `risk_check` · `mistake_review` |

#### Response — 201

```json
{ "success": true, "data": { "conversationId": "...", "messageId": "..." } }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 `COACH_QUESTION_EMPTY` | 질문과 `chip`이 모두 없다 |
| 400 `INVALID_CONVERSATION_ID` | uuid가 아니다 |
| 401 | 토큰이 없다 |

### GET /api/app/coach/messages/:id/stream

- SSE로 답을 보낸다.

| 이벤트 | 데이터 |
|---|---|
| `message.start` | `{ "messageId" }` |
| `message.delta` | `{ "text" }` |
| `message.card` | 추천 카드 전체를 한 번에 |
| `message.done` | `{ "messageId", "intent", "source", "links", "gaps", "replayed" }` |
| `message.error` | `{ "code", "fallbackText" }` |

| 필드 | 설명 |
|---|---|
| 카드 | 코치 리포트의 `recommendation`(BFF-REQ-023)에 `generatedAt`을 더한 모양 |
| `source` | `rule` · `llm` |
| `links[].kind` | `risk_budget` · `profit_plan` · `behavior_mirror` · `size_check` · `symbol` · `plan`. `symbol`만 종목 코드를 함께 보낸다 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_MESSAGE_ID` | uuid가 아니다 |
| 429 `COACH_STREAM_LIMIT` | 열린 답 스트림이 40개 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다.
- `Last-Event-ID`는 숫자 4자리까지만 서버에 넘긴다.
- 15초마다 `: ping`을 보낸다. 서버가 30초 동안 아무것도 보내지 않으면 끊는다.
- 이번 주 적립 계획이 있으면 400ms까지 읽어 서버 요청에 함께 보낸다.
- 화면을 떠나면 서버 연결도 끊는다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 모르는 링크 종류 | 뺀다 |
| 모양이 틀린 카드 | 카드 이벤트를 보내지 않는다 |
| 이미 끝난 답에 다시 연결 | 서버가 보내는 전문과 `message.done`(`replayed: true`)을 전달 |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 스트림이 열리기 전 실패 | 오류 응답 |
| 열린 뒤 끊김 | `message.error` `{ "code": "LLM_ERROR", "fallbackText": "" }` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 · 31 BFF-REQ-028 · FR-49 · 29 BFF-REQ-028-03 · FR-32 BFF-REQ-028-04 · FR-40~42 BFF-REQ-028-05 · 028-06 · FR-43 · 44 BFF-REQ-028-07 · FR-26 · 45 · 48 BFF-REQ-008-06 · FR-20~25 · 27 · 28 · 30 홈은 BFF-REQ-046으로 대체 · FR-46 · 47 설정 한 화면은 만들지 않음
- **2026-11-19**: 대화 보관 한도(`keep`), `INVALID_CURSOR`, 패널 배치 구현, 경로를 `/api/app/coach/panel-layout`으로 정정, 답 링크 `plan` 추가
- **2026-11-18**: 대화, 카드, 브리핑, 포지션, 거래 기록, 알림 구현. 포지션 경로를 `/api/app/portfolio/position`으로 정정
- **2026-11-06**: 옛 3단계 온보딩 계약 은퇴(`BFF-REQ-046`)
- **2026-09-21**: 홈 3블록, 포지션, 알림, 설정 계약 추가(`ADR-002`)
