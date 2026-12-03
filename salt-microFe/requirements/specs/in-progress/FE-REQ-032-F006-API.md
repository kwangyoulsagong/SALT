---
id: FE-REQ-032
feature: F006
area: fe
kind: API
title: "투자 > 코치 대화 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화 화면이 부르는 BFF API 와 연동 방식을 정의한다.

최근 대화와 메시지, 오늘의 브리핑을 브라우저에서 받고, 질문을 보낸 뒤 받은 id 로 답 스트림을 연다.

---

## API Specs

### 질문 보내기

- 질문과 답 자리를 저장하고 바로 돌아온다.

`POST /api/app/coach/messages`

| Request Body | 타입 | 필수 | 설명 |
|---|---|---|---|
| `conversationId` | string \| null | O | 새 대화면 null |
| `content` | string \| null | O | 직접 적은 질문 |
| `chip` | `sell_check` \| `weekly_amount` \| `risk_check` \| `mistake_review` \| null | O | 시작 질문 |

Response — 201

```json
{ "success": true, "data": { "conversationId": "…", "messageId": "…" } }
```

| 코드 | 경우 |
|---|---|
| 429 | 질문이 너무 잦음 |

---

### 답 스트림

- 답을 SSE 로 보낸다.

`GET /api/app/coach/messages/:id/stream`

| Path Parameter | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | string | O | 답 `messageId` |

| 이벤트 | data |
|---|---|
| `message.delta` | `{ text }` |
| `message.card` | 추천 카드(`CoachCard`) |
| `message.done` | `{ messageId, source: "rule" \| "llm", links, gaps }` |
| `message.error` | `{ code, fallbackText }` |

| 코드 | 경우 |
|---|---|
| 404 | 없는 답 |
| 429 `COACH_STREAM_LIMIT` | 동시 답 스트림 초과 |

---

### 대화 · 메시지 · 브리핑

- 최근 대화, 그 대화의 메시지, 오늘의 브리핑을 읽는다.

`GET /api/app/coach/conversations?limit=1`

`GET /api/app/coach/conversations/:id/messages?limit=30&cursor={cursor}`

`GET /api/app/coach/briefing`

| Query Parameter | 타입 | 필수 | 설명 |
|---|---|---|---|
| `limit` | number | O | 대화 1 · 메시지 30 |
| `cursor` | string | X | 앞 응답의 `nextCursor` |

Response — 200 (메시지)

```json
{ "success": true, "data": { "items": [ { "id": "…", "role": "assistant", "sentences": ["…"], "status": "complete", "source": "rule", "links": [], "gaps": [], "errorCode": null, "card": null, "createdAt": "…" } ], "nextCursor": null, "keep": { "questions": 100, "days": 90 } } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `items` | array | 최신이 앞 |
| `status` | `streaming` \| `complete` \| `failed` | 답 상태 |
| `nextCursor` | string \| null | 더 오래된 쪽 |
| `keep` | object \| null | 보관 한도 |

| 대상 | 응답 |
|---|---|
| 대화 | `{ items: [{ id, title, messageCount, lastMessageAt }], nextCursor }` |
| 브리핑 | `{ generatedAt, sentences, source, links, gaps, card }` |

| 코드 | 경우 |
|---|---|
| 404 | 남의 대화 · 없는 대화 |

---

## API Integration

### 1. 요청 조건

| 항목 | 규칙 |
|---|---|
| 호출 위치 | 모두 브라우저. 로그인했을 때만 |
| 인증 | 쿠키 |
| 질문 보내기 | 자동 재시도 없음 |
| 스트림 | `EventSource` 를 효과와 이벤트 처리 안에서만 만든다 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `items` | 쪽 안과 쪽 사이를 뒤집어 오래된 것이 위 |
| `card` | 코치 리포트와 같은 추천 카드 |
| `source` | `규칙 계산` · `AI 문장` |
| `keep` | 맨 위 보관 안내. 없으면 줄을 그리지 않는다 |

### 3. 조회 동작

| 항목 | 동작 |
|---|---|
| 메시지 | 커서 무한 조회. 이미 쓴 커서가 오면 멈춘다 |
| 실패 재시도 | 다시 시도해 볼 수 있는 오류만 1번 |
| 답 완료 뒤 | 대화 · 메시지 캐시를 낡음으로 표시만 하고 바로 다시 받지 않는다 |
| 재연결 | 3번까지. 넘으면 `다시 받기` |

### 4. Empty / Error

| 상태 | 처리 |
|---|---|
| 429 | `질문이 잠깐 많았어요. …` 문구 |
| 그 밖 전송 실패 | 전송 실패 문구. 서버 오류 원문은 보이지 않는다 |
| `message.error` | `fallbackText` 를 답 자리에 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| `/coach/chat` 가운데 | 지난 대화 · 브리핑 · 입력 |
| `/coach/chat` 옆 영역 | 브리핑과 같은 조회의 오늘의 추천, 포지션 요약 |

### 6. 검증

| 항목 | 기준 |
|---|---|
| 중복 전송 | 재연결 · 다시 받기에서 `POST` 가 다시 나가지 않는다 |
| 타입 | 뷰모델과 이벤트 타입은 `packages/core` 에서 가져오고 `any` 를 쓰지 않는다 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10~17 · 20~22 · 40 · 41 · 50~53 · 55 이 파일 · FR-60 · 69 FE-REQ-032-02 · FR-61~63 FE-REQ-032-03 · FR-64 · 65 FE-REQ-032-04 · 나머지는 아래
  - 화면에서 쓰지 않음: FR-30~34 패널 배치(`GET/PUT /api/app/coach/panel-layout`) 조회 · 저장은 격자를 쓰지 않아 호출되지 않는다 · 대화 삭제 `DELETE /api/app/coach/conversations/:id` 는 BFF 에만 있다
  - 지금과 다른 원안: FR-20 · 23 첫 쪽 서버 컴포넌트와 `HydrationBoundary` 는 브라우저 조회
  - 은퇴: FR-1~6 홈 블록(`FE-REQ-055` FR-2) · FR-4 · 67 온보딩(`SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6) · FR-66 설정 한 화면
  - 남은 것: LLM 경로. FR-42 401 갱신 · FR-43 블록 오류 경계 · FR-44 · 45 문구 매핑 · FR-54 금액 null 타입은 공통 규칙(`FE-REQ-012`)
- **2026-11-19**: 정리 — 남은 FR 대조(루트 `WEB-perf-req-close-slice.md`). 홈 · 3탭 · 알림 · 온보딩 · 설정 FR 에 대체 근거, 남은 것은 LLM 경로 · 앱. in-progress 유지
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — FR-64 첫 쪽 서버 컴포넌트(`pages/alerts/api/serverAlerts.ts`) · 다음 쪽 `useInfiniteQuery` · FR-65 안 읽은 수 쿼리 · FR-68 `AlertViewModel` 을 `@repo/core/alerts` 에서. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: **F006 대화 2단계**(`feat/f006-coach-conversation-s2`) — FR-21 `useInfiniteQuery`(쪽마다 역순 → 뒤집어 오래된 것이 위) · FR-51 `card` 이벤트 · FR-52 `CoachCard` = `ReportRecommendation` + `generatedAt`(`@repo/core/coach`). 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` 2단계
- **2026-11-18**: **대화 API 층** — 목록 읽기 `entities/coach` `useCoachConversationHistory` · 묻기 mutation `features/ask-coach` · 429 문구 · 완료 뒤 캐시 낡음 표시. FR-10 · 12~17 · 40 · 41 · 50. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: ADR-002 머리 배너. 개정: 호출 배치 표(세금 · 청구서 · 홈 알림 삭제), FR-1 · FR-6(3블록). 추가: §G FR-60~69(포지션 B13 · 거래 · 미리보기 B14 · 알림 D5 · 설정 D9 · B16 · 온보딩 B12, **BREAKING** `OnboardingStepKey`). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
