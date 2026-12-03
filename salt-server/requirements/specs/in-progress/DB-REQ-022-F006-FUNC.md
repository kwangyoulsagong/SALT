---
id: DB-REQ-022
feature: F006
area: db
kind: FUNC
title: "투자 > 코치 대화 · 거래 기록 데이터 불변식 스키마 정의"
priority: critical
labels: [스키마 정의, db, invariant, sse, idempotency, render-gate]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화, 거래 기록, 알림에서 데이터가 항상 지켜야 하는 규칙을 정의한다.

가장 중요한 것은 연결이 끊겼다가 다시 붙어도 답변을 새로 만들지 않는 것이다. 다시 만들면 비용이 두 배가 되고 답도 달라진다. 아직 남은 일은 AI 답변 생성을 켠 뒤에 해야 하는 것과 앱에서 할 일이다.

## Data Definition

### 다시 연결 (FR-1~4 · FR-6 · FR-7)

| 상황 | 동작 |
|---|---|
| 질문을 보냄 | 답변 id(`messageId`)를 먼저 만들어 준다. 화면은 이 id로 답변을 받는다 |
| 다 만든 답변에 다시 연결 | 저장해 둔 전체 답변을 한 번에 보낸다 |
| 만드는 중인 답변에 다시 연결 | 저장해 둔 부분을 보내고 이어지는 내용을 보낸다 |

- 다시 연결해도 AI를 다시 부르지 않는다.
- 같은 답변을 두 번 동시에 만들지 않는다.
- 어디까지 받았는지는 `Last-Event-ID` 또는 `messageId`와 위치로 알린다.

### 만드는 중 저장 (FR-5 · FR-22)

- 만드는 중인 답변은 2초 또는 500자마다 저장한다.
- 화면이 연결을 끊으면 AI 호출을 취소하고, 답변을 실패 또는 완료로 마감한다.
- 두 가지 모두 AI 답변 생성을 켤 때 만든다. 지금은 계산이 끝난 뒤 한 번에 저장한다.

### 답변 상태 (FR-20 · FR-21 · FR-23 · FR-24)

- 60초가 넘도록 만드는 중(`streaming`)이면 실패(`failed`)로 바꾼다.
- 서버가 다시 켜질 때 만드는 중으로 남은 답변도 실패로 바꾼다.
- 실패한 답변도 대화에 남긴다. 사용자가 무엇을 물었는지 보여야 한다.
- 실패 이유는 `LLM_TIMEOUT`, `LLM_ERROR`, `CANCELLED` 중 하나로 남긴다.

### 대화 속 추천 카드 (FR-10~14)

- 카드는 다 만든 뒤 한 번에 저장하고 한 번에 보낸다(`message.card`). 일부만 저장하지 않는다.
- 카드에는 `renderable`, `blockedReason`, `signalTrackRecord`, `failureCases`가 들어간다.
- 근거가 부족해 추천을 보여줄 수 없으면 추천 내용 없이 이유만 담은 카드를 만든다. 이때 `renderable`은 `false`, `failureCases`는 비어 있고 판단 시각이 함께 들어간다.
- 카드 내용은 대화에 복사해 둔다. 원래 추천(`insightId`)이 바뀌어도 지난 대화의 카드는 바뀌지 않는다.

### 메시지 수 (FR-30~32)

- 대화의 메시지 수(`messageCount`)와 마지막 시각(`lastMessageAt`)은 질문을 저장할 때 함께 갱신한다.
- 대화를 지우면 메시지도 같이 지워지므로, 수가 맞는지 따로 검사하지 않는다.

### 저장하지 않는 것 (FR-40~43)

- AI에 보낸 지시문은 저장하지 않는다. 저장하는 것은 사용자가 쓴 말과 답변뿐이다.
- 지시문에 넣은 금액과 보유 정보도 저장하지 않는다.
- 비용을 보기 위해 토큰 수(`tokenCount`)만 남긴다.

### 오래된 대화 삭제 (FR-85)

- 사람마다 정한 보관 한도를 넘을 때만 자동으로 지운다.
- 만드는 중인 답변은 지우지 않는다.
- 비게 된 대화는 지우고 메시지 수를 다시 센다. 여러 번 실행해도 결과가 같다.

### 주문하지 않기 (FR-60~63)

- 대화에는 주문을 실행하는 기능이 없다.
- "매수해줘" 같은 요청에는 계산과 근거까지만 답한다.
- 답변에 "주문했습니다", "매수 완료", "체결"처럼 주문한 것처럼 읽히는 말이 있으면 정해진 문장으로 바꾼다. 이 검사는 AI 답변 생성을 켤 때 만든다.

### 거래 기록 (FR-70~74)

- 저장 전 미리보기의 평균 단가와 수량은 저장한 뒤의 값과 같아야 한다.
- 거래를 추가, 수정, 삭제한 결과 어느 날짜든 보유 수량이 음수가 되면 거절한다(`INSUFFICIENT_QUANTITY`).
- 거래 저장과 보유 수량 다시 계산은 함께 성공하거나 함께 실패한다.
- 지난 날짜의 거래를 넣거나 고치면 그 뒤를 전부 다시 계산한다. 평균 단가는 먼저 산 것부터 파는 방식(FIFO)이고, 시각이 같으면 매수를 먼저 계산한다.
- 다른 사람의 거래를 수정하거나 삭제하려 하면 없는 것처럼 404를 준다.
- 거래 내역은 최대 5000건까지 읽고, 넘으면 `timeline_truncated`로 알린다.

### 알림 (FR-81~83)

- 읽음 처리는 본인의 알림에만 적용한다.
- 모두 읽음은 목록에 보이는 종류(`signal_update`)만 바꾼다.
- 안 읽은 알림 수는 목록에 보이는 것과 같아야 한다.

### 다른 곳으로 옮긴 것 (FR-50~54 · FR-80 · FR-84)

| 원래 항목 | 지금 |
|---|---|
| 홈 화면의 부분 실패 처리 | 홈 요약 카드가 맡는다(`FE-REQ-055`) |
| 3탭 구조 | 만들지 않는다(`FE-REQ-069`, 앱 하단 탭은 `FE-REQ-054`) |
| 알림 켜고 끄기 | 알림 서비스와 설정 화면이 맡는다(`SRV-REQ-048`, `BFF-REQ-046`) |
| 온보딩 건너뛰기 | 온보딩 자체가 없어졌다 |
| 설정 한 화면 | `/plan`, `/coach/settings`, `/portfolio`로 나뉘었다(`FE-REQ-022`, `FE-REQ-023`, `FE-REQ-030` FR-109) |

### 관련 문서와 남은 질문

- 먼저 읽을 문서는 `DB-REQ-021`, `DB-REQ-018`이고, 구현은 `SRV-REQ-028`이 맡는다.
- 서버를 켤 때 정리할지 주기 작업으로 정리할지 정해야 한다.
- AI에게 지난 대화를 어디까지 넘길지 정해야 한다. 기본안은 최근 몇 번의 대화와 요약이다.
- "체결 내역"처럼 정상적인 말까지 걸러지지 않게 해야 한다.

## Changelog

- 구현: `LedgerChange.ts` · `recalculateHolding` · `findOwned` · `findTimeline` · `runInTransaction` + `pg_advisory_xact_lock` · `languageGuard`
  - 읽기 순서 `transaction_date, transaction_type, id`, 인덱스 `(user_id, transaction_date)`
  - `InvestmentNotification.messageCode` 추가, `title` · `message` nullable(`20261028100000`)
- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전: FR-12 는 게이트 미충족이면 `cardPayload` `null`, FR-73 은 이동평균 평단, INV-7 은 세금 환율 구분. `HoldingRecalculation`
- **2026-11-19**: FR-85 신설. EXPLAIN 사람당 약 200행, 순차 스캔 0.17ms. `feat/f006-coach-chat-history`
- **2026-11-19**: 남은 FR 대조(루트 `requirements/specs/done/WEB-perf-req-close-slice.md`) — 대체 근거 추가, in-progress 유지
- **2026-11-19**: 파일만 걸침(`feat/f006-pc-panel-grid`)
- **2026-11-18**: 대화 불변식 일부 구현(`F006-coach-conversation-slice.md`), 2단계(`feat/f006-coach-conversation-s2`) FR-10 · 11 · 13 · 14 완료 · FR-12 정정
- **2026-11-18**: 포지션 1 · 2단계(`feat/f006-position-overview` · `feat/f006-position-trades`, `F006-position-overview-slice.md`) — FR-70~74. FR-73 을 FIFO 로 정정(사용자 결정). 마이그레이션 0
- **2026-10-28**: FR-81~83 을 F000 에서 먼저 닫음(`3320883`)
- **2026-09-21**: `ADR-002` · 갭 감사(D5 · D6 · B12 · B13 · B14) 반영 — INV-10~15 · FR-70~74 · FR-80~84 추가. 근거 `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
