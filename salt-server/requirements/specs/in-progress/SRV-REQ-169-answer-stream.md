---
id: SRV-REQ-169
split_from: SRV-REQ-029
feature: F006
area: srv
kind: API
title: "코치 > 대화 > 답 스트림 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

질문의 답을 SSE 로 받는 API 를 정의한다.

문장 하나를 `message.delta` 하나로 보내고, 카드는 한 번에 보낸 뒤 `message.done` 으로 닫는다. 끊겼다 다시 붙으면 받은 문장 다음부터 보낸다.

---

## API Specs

### GET /api/coach/messages/:id/stream

- 답을 만들어 흘려보낸다. 이미 만든 답이면 저장된 답을 보낸다.

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | 예 | 답 자리 `messageId` |

#### Request Header

| 이름 | 필수 | 설명 |
|---|---|---|
| `Last-Event-ID` | 아니오 | 마지막으로 받은 이벤트 id |
| `X-Salt-Weekly-Plan` | 아니오 | BFF 가 싣는 이번 주 적립 계획 JSON. 2,000자까지 |

```json
{ "configured": true, "totalKrw": 100000, "items": [{ "asset": "btc", "amountKrw": 50000, "fixed": true }] }
```

- `asset` 은 `btc` 나 `kospi` 이고 항목은 2개까지다. 모양이 틀리면 없는 것으로 보고 오류를 내지 않는다.

#### Response — 200 (`text/event-stream`)

```
event: message.start
data: {"messageId":"…"}

id: 0
event: message.delta
data: {"text":"이번 주 적립 계획은 100,000원이에요 …"}

id: 2
event: message.card
data: {…카드}

event: message.done
data: {"messageId":"…","intent":"weekly_amount","explanationSource":"rule","links":[{"kind":"plan"}],"gaps":[],"replayed":false}
```

| 이벤트 | 데이터 | 설명 |
|---|---|---|
| `message.start` | `messageId` | |
| `message.delta` | `text` | 문장 하나. id 는 문장 번호 |
| `message.card` | 카드 객체 | 한 번. id 는 문장 수 |
| `message.done` | `messageId`, `intent`, `explanationSource`, `links`, `gaps`, `replayed` | |
| `message.error` | `code`, `fallbackText` | `code` 는 `LLM_TIMEOUT`, `LLM_ERROR` 등 |

- `fallbackText`: `지금은 답을 만들지 못했어요. 같은 질문을 다시 보내면 처음부터 계산해요.`

| 응답 헤더 | 값 |
|---|---|
| `Content-Type` | `text/event-stream` |
| `Cache-Control` | `no-cache` |
| `Connection` | `keep-alive` |
| `X-Accel-Buffering` | `no` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | id 가 uuid 가 아니다 |
| 404 `COACH_CONVERSATION_NOT_FOUND` | 없거나 남의 메시지. 스트림을 열기 전에 JSON 으로 |
| 429 | 한 사람이 동시에 연 스트림이 4개 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 재연결 | 같은 `messageId` 로 다시 연다. `Last-Event-ID` 다음 문장부터 온다 |
| 시간 제한 | 답 자리를 만든 지 60초가 넘으면 `LLM_TIMEOUT` |
| `ping` | 서버는 보내지 않고 BFF 가 15초마다 보낸다 (BFF-REQ-029) |

### 2. 조회 동작

| 상황 | 결과 |
|---|---|
| 이미 완료된 답 | 전문을 보내고 `done`, `replayed: true` |
| 마지막 문장까지 받고 끊긴 재연결 | 카드를 마저 받는다 |
| 연결 종료 | 동시 스트림 자리를 놓는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀. 응답 모양은 지금 코드 기준
  - FR: FR-3~11 (SRV-REQ-029 에서 나눔)
- **2026-11-26**: `X-Salt-Weekly-Plan` 헤더 추가
- **2026-11-18**: 구현. 카드 이벤트 추가
