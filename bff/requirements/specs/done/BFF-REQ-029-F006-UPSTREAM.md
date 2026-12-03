---
id: BFF-REQ-029
feature: F006
area: bff
kind: UPSTREAM
title: "투자 > 코치 대화 > 서버 호출 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, bff, upstream, sse-proxy]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화 화면을 위해 BFF가 서버를 부르는 방법을 정의한다. 포지션, 거래, 알림 호출도 함께 적는다.

답변은 서버가 만드는 규칙 문장이고 BFF는 이를 스트림(SSE)으로 전달한다. BFF는 AI를 부르지 않고 대화를 저장하지 않는다.

## API Specs

### 대화

| 서버 | 용도 |
|---|---|
| `POST /api/coach/messages` | 질문 보내기 |
| `GET /api/coach/messages/:id/stream` | 답변 받기 |
| `GET /api/coach/briefing` | 대화 첫 화면 |
| `GET /api/coach/conversations` | 대화 목록 |
| `GET /api/coach/conversations/:id/messages` | 지난 메시지 |
| `DELETE /api/coach/conversations/:id` | 대화 삭제 |
| `GET` · `PUT /api/coach/panel-layout` | 화면 배치 |

### 포지션과 거래

| 서버 | 최대 대기 |
|---|---|
| `GET /api/portfolio/position` · `/position/flow?range=` | 기본 10초 |
| `GET /api/portfolio/transactions` | 기본 10초 |
| `POST /api/portfolio/transactions/preview` | 1.5초 |
| `POST` · `PATCH` · `DELETE /api/portfolio/transactions` | 5초 |

### 알림

| 서버 | 용도 |
|---|---|
| `GET /api/notifications` · `/unread-count` | 목록과 안 읽은 수 |
| `PATCH /api/notifications/:id/read` · `/read-all` | 읽음 처리 |
| `GET /api/notifications/prefs` · `PUT /prefs/:domain` | 알림 설정 |

- 저장, 삭제, 읽음 처리 요청은 다시 시도하지 않는다. 미리보기도 다시 시도하지 않는다. (FR-50 · FR-51 · FR-55)

## API Integration

### 1. 요청 조건

- 로그인이 필요하고 토큰을 서버에 그대로 전달한다. (FR-41)

### 2. 답변 스트림 (FR-1~11)

| 상황 | 동작 |
|---|---|
| 서버 이벤트 도착 | 아는 이벤트만 골라 바로 전달한다. 모양이 깨진 것은 버린다 |
| 사용자가 연결을 끊음 | 서버 요청도 끊는다 |
| 다시 연결 | `Last-Event-ID`를 서버에 전달한다. BFF가 스스로 다시 시도하지 않는다 |
| 서버가 30초 동안 조용함 | 끊는다 |
| 서버의 `message.error` | 그대로 전달한다 |
| 동시 스트림이 40개를 넘음 | 429 `COACH_STREAM_LIMIT` |

- 압축하지 않고, 15초마다 `ping`을 보낸다.
- 답변 본문은 로그에 남기지 않는다.
- 이번 주 적립 계획을 0.4초 안에 읽으면 서버에 함께 넘긴다.

### 3. 추천 카드와 계산 (FR-30 · FR-34 · FR-40~44)

- 추천 표시에 필요한 값이 없는 카드는 전달하지 않는다.
- 이벤트와 카드의 모양은 시험으로 고정한다.
- 금액 계산, AI 호출, 대화 저장, 주문 중계는 하지 않는다.

### 4. 포지션 (FR-52~54 · FR-57)

- 서버가 첫 화면 요약과 4축 레이더를 한 번에 준다. BFF는 영역별 상태를 옮긴다.
- 기간은 `1w` · `1m` · `3m` · `1y`만 받고 그 밖은 400 `INVALID_RANGE`다.

### 5. 지금은 해당 없는 것 (FR-20~25 · FR-31~33 · FR-56)

- 서버가 홈 화면을 조립하는 경로는 만들지 않았다. 홈은 요약 카드가 맡는다(`BFF-REQ-046`).
- 3단계 온보딩은 없어졌다.

## Changelog

- 관련 문서: `SRV-REQ-029` · `BFF-REQ-027` · `028` · `030` · `SRV-REQ-048` · `FE-REQ-055`
- 구현: `services/coach-conversation.service.ts`(`streamAnswer` · `ANSWER_STREAM_IDLE_MS` · `toCoachCard`) · `rest/controllers/coach-conversation.controller.ts` · `app-portfolio.service.ts` · `app-alerts.service.ts`
  - 이전: 서버 `GET /api/home` · `/api/home/blocks/:block` 조립, 알림 `/api/investment-notifications`, `/portfolio/overview` · `/risk` 병렬, 성과 `performance?range=7d|30d|90d|1y`, 스트림 60s, 온보딩 `first_holding`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-19**: 정리 · done — FR 대조(루트 `WEB-perf-req-close-slice.md`). 홈 FR 은 F015 대체, 파이프 · 유휴 30초 · 미리보기 재시도 0 정정, 호출 맵 경로 정정
- **2026-10-29**: 전수 조사 — 서버 홈 조립 부재 표시
- **2026-09-21**: ADR-002 머리 배너. 개정: FR-20(블록 수), FR-33(원화 전용이면 `fxBasisCode = null` 정상), 계약 의존 표. 추가: 호출 맵 11행(알림 읽음 · 안 읽은 수 · 설정, 포지션 · 성과 `1y`, 거래 쓰기 · 미리보기, 온보딩 건너뛰기)과 FR-50~57(B13 · B14 · D5 · B12). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
