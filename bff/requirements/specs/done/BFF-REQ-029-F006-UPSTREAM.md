---
id: BFF-REQ-029
feature: F006
area: bff
kind: UPSTREAM
title: "투자 > 코치 대화 > 서버 호출 API 연동"
priority: critical
labels: [API 정의, API 연동, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화를 위해 BFF가 서버를 부르는 방법을 정의한다.

답변은 서버가 만드는 규칙 문장이고 BFF는 이를 받는 대로 흘려보낸다. BFF는 AI를 부르지 않고 대화를 저장하지 않는다.

---

## API Specs

### POST /api/coach/messages 외 서버 대화 API

- BFF가 부르는 서버 경로다.

**Request Body**

| 서버 | 용도 |
|---|---|
| `POST /coach/messages` | 질문 보내기 |
| `GET /coach/messages/:id/stream` | 답변 받기 |
| `GET /coach/briefing` | 대화 첫 화면 |
| `GET /coach/conversations` | 대화 목록 |
| `GET /coach/conversations/:id/messages` | 지난 메시지 |
| `DELETE /coach/conversations/:id` | 대화 삭제 |
| `GET` · `PUT /coach/panel-layout` | 화면 배치 |

**Response — 200**

- 서버 이벤트는 `message.start` · `message.delta` · `message.card` · `message.done` · `message.error`다.

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하고 토큰을 서버에 그대로 전달한다.
- 답 스트림을 열기 전에 서버 `GET /plan/weekly`를 0.4초까지 읽어 `X-Salt-Weekly-Plan` 헤더로 함께 넘긴다. 못 읽으면 싣지 않는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 서버 이벤트 도착 | 아는 이벤트만 골라 바로 전달. 모양이 깨진 것은 버린다 |
| 카드 | 완성된 한 객체로 보낸다. 3종이 빈 카드는 버린다 |

### 3. 조회 동작

| 항목 | 동작 |
|---|---|
| 연결 끊김 | 서버 요청도 끊는다 |
| 다시 연결 | `Last-Event-ID`(숫자 4자리까지)를 서버에 전달. BFF가 스스로 다시 시도하지 않는다 |
| 서버가 30초 조용함 | 끊는다 |
| 동시 스트림 40개 초과 | 429 `COACH_STREAM_LIMIT` |
| ping | 15초마다 |
| 압축 | 하지 않는다 |

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 서버 `message.error` | 그대로 전달 |
| 스트림 중 실패 | `message.error` `{ code: "LLM_ERROR", fallbackText: "" }` |
| 열기 전 실패 | 서버 상태 코드 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 코치 대화 화면 | 답변 |

### 6. 검증

- 답변 본문은 로그에 남기지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~11 · FR-30 · FR-34 · FR-40~44 이 파일 · FR-52~54 · FR-57 BFF-REQ-029-02 · FR-50 · FR-51 · FR-55 BFF-REQ-029-03 · FR-20~25 · FR-31~33 · FR-56 은 만들지 않음(Changelog)
- **2026-11-19**: FR 대조 뒤 done. 파이프, 30초 무응답, 미리보기 재시도 0, 호출 경로 정정
- **2026-10-29**: 서버 홈 조립은 없음 확인
- **2026-09-21**: 포지션 · 알림 · 거래 호출 추가(FR-50~57, `ADR-002`)
- **2026-09-09**: 초판. 관련: `SRV-REQ-029` · `BFF-REQ-027` · `028` · `030`
