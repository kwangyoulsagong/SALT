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

F006의 데이터 불변식(대화 재연결 · 카드 완성성 · 거래 기록 · 알림)을 정의한다.

핵심은 **스트리밍의 멱등성**이다. SSE 재연결 때 같은 답변을 두 번 생성하면 비용이 두 배가 되고 답이 달라진다. 남은 것은 LLM 경로(A/B를 먼저 거쳐야 켠다)와 앱 몫이다.

## Data Definition

### 불변식

| ID | 불변식 | 지키는 장치 |
|---|---|---|
| INV-1 | 재연결 때 두 번 생성하지 않는다 | `messageId` 선발급 + `status` |
| INV-2 | `cardPayload`는 완성 객체 | 부분 저장 금지 |
| INV-3 | `status: streaming`은 일시 상태 | 타임아웃 후 `failed` |
| INV-4 | `messageCount` = 실제 수 | 같은 쓰기에서 증가 |
| INV-5 | 프롬프트 미저장 | 컬럼 없음 |
| INV-8 | 대화 카드도 3종 게이트 | `renderable` |
| INV-9 | 대화가 주문을 실행하지 않는다 | 주문 Port 없음 |
| INV-10 | 거래 미리보기 값 = 저장 후 값 | `LedgerChange.ts` · `recalculateHolding` |
| INV-11 | 보유 수량 음수 없음 | 거래일 순서 검사 |
| INV-12 | 거래 쓰기와 보유 재계산 원자성 | `runInTransaction` + `pg_advisory_xact_lock`(사람 · 자산군 · 종목) |

### 재연결 멱등

| 항목 | 규칙 | 상태 |
|---|---|---|
| FR-1 | `messageId`를 요청 시점에 선발급하고 클라이언트가 그 id로 붙는다 | — |
| FR-2 · FR-3 · FR-4 | 재연결은 LLM을 다시 부르지 않는다. `complete`는 전문 한 번, `streaming`은 저장분 + 이후 델타 | — |
| FR-5 | 부분 내용을 주기 저장(기본안 2초 또는 500자 중 먼저) | 남음(LLM) |
| FR-6 | 같은 `messageId`의 LLM 호출 동시 실행 금지(advisory lock · 상태 검사) | — |
| FR-7 | `Last-Event-ID` 또는 `messageId` + 오프셋 | — |

### 카드

| 항목 | 규칙 |
|---|---|
| FR-10 · FR-11 | 완성 후 한 번에 저장. `renderable` · `blockedReason` · `signalTrackRecord` · `failureCases` 포함 |
| FR-12 | 게이트 미충족이면 추천 내용 없는 게이트 칸(`renderable:false` · `blockedReason` · `signalTrackRecord` · 빈 `failureCases` · 판단 시각) |
| FR-13 | SSE `message.card` 단일 이벤트. `delta`로 흘리지 않는다 |
| FR-14 | `insightId`를 저장하고 카드 내용은 복사한다 |

### 스트리밍 상태

| 항목 | 규칙 | 상태 |
|---|---|---|
| FR-20 · FR-21 | `streaming` 60초 초과 · 재기동 잔여는 `failed`(목록 읽기 자리) | 충족 |
| FR-22 | 연결이 끊기면 LLM 취소, `failed` / `complete` 마감 | 남음(LLM) |
| FR-23 · FR-24 | `failed`도 남긴다. `errorCode`: `LLM_TIMEOUT` · `LLM_ERROR` · `CANCELLED` | 충족 |

### 카운트 · 프롬프트 · 보관

| 항목 | 규칙 |
|---|---|
| FR-30 · FR-31 | `messageCount` · `lastMessageAt`은 질문 쓰기와 같은 중첩 쓰기 한 문장 |
| FR-32 | 검증 쿼리 없음 — 삭제가 대화째 Cascade라 어긋날 경로가 없다 |
| FR-40 · FR-41 · FR-42 | 프롬프트 컬럼 없음. `content`는 사용자 메시지와 답변만. 주입한 금액 · 보유는 저장하지 않는다 |
| FR-43 | `tokenCount`만 남긴다 |
| FR-85 | 대화 보관 한도로만 자동 삭제 — 사람 행만, `streaming` 제외, 빈 대화 삭제 · `message_count` 재계산(한 문장 UPDATE). 트랜잭션 없이 셋, 다시 불러도 같은 결과 |

### 주문 미실행

| 항목 | 규칙 | 상태 |
|---|---|---|
| FR-60 | 대화 도메인에 주문 Port 없음 | 충족 |
| FR-61 | "매수해줘"에는 계산과 근거까지만. 프롬프트 가드 + 후처리 | 규칙 답은 `languageGuard` 통과(충족) · 프롬프트 가드는 남음(LLM) |
| FR-62 · FR-63 | "주문했습니다" · "매수 완료" · "체결" 검출 시 규칙 문장으로 대체 | 남음(LLM) |

### 거래 기록

| 항목 | 규칙 |
|---|---|
| FR-70 | 미리보기와 저장이 같은 원장 함수(B14 기본안) |
| FR-71 | 생성 · 수정 · 삭제 · 미리보기에서 어느 시점이든 음수면 거부(`INSUFFICIENT_QUANTITY`) |
| FR-72 | 거래 쓰기와 `PortfolioHolding` 재계산이 한 트랜잭션 |
| FR-73 | 과거 거래 삽입 · 수정은 이후 전체 재계산. 평단은 **FIFO**, 같은 시각이면 매수 먼저. 조회 순서 `transaction_date, transaction_type, id` |
| FR-74 | 남의 거래 id는 404(`findOwned`) |

- 타임라인 읽기는 `findTimeline`(`(user_id, transaction_date)` 인덱스, 상한 5000, 넘으면 `timeline_truncated`).

### 알림

| 항목 | 규칙 |
|---|---|
| FR-81 · FR-82 · FR-83 | 읽음 UPDATE에 `userId` · `type in ('signal_update')`. 안 읽은 수 = 목록 범위. `InvestmentNotification.messageCode` · `title` / `message` nullable(`20261028100000`). 알림 주인은 Kotlin `notification` |

### 대체한 번호

| 번호 | 대체 |
|---|---|
| INV-6 · INV-7 · FR-50~54 | 홈은 F015 홈 요약 카드(`FE-REQ-055` FR-2). 3탭 IA는 만들지 않음(`FE-REQ-069`, 앱 하단 탭 `FE-REQ-054`) |
| INV-13 · INV-14 · FR-80 | 알림은 Kotlin `notification`(`SRV-REQ-048` FR-5), 켜기 · 끄기는 셸 `/settings`(`features/toggle-alerts`, `BFF-REQ-046` FR-8) |
| INV-15 · FR-84 | 온보딩 3스텝 은퇴(S3a) |
| 설정 화면 | `/plan`(`features/edit-plan-settings`, `FE-REQ-022` · `FE-REQ-023`) · `/coach/settings` · `/portfolio` 하단 링크(`FE-REQ-030` FR-109) |

### 관련 · 남은 질문

| 대상 | 내용 |
|---|---|
| 선행 · 구현 | `DB-REQ-021` · `DB-REQ-018` · `SRV-REQ-028` |
| 질문 | 재기동 정리 위치(기동 훅 / 워커) · 프롬프트에 넣을 대화 범위(최근 N턴 + 요약) · "체결" 후처리의 문맥 검사 |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전: FR-12 는 게이트 미충족이면 `cardPayload` `null`, FR-73 은 이동평균 평단, INV-7 은 세금 환율 구분. `HoldingRecalculation`
- **2026-11-19**: FR-85 신설. EXPLAIN 사람당 약 200행, 순차 스캔 0.17ms. `feat/f006-coach-chat-history`
- **2026-11-19**: 남은 FR 대조(루트 `requirements/specs/done/WEB-perf-req-close-slice.md`) — 대체 근거 추가, in-progress 유지
- **2026-11-19**: 파일만 걸침(`feat/f006-pc-panel-grid`)
- **2026-11-18**: 대화 불변식 일부 구현(`F006-coach-conversation-slice.md`), 2단계(`feat/f006-coach-conversation-s2`) FR-10 · 11 · 13 · 14 완료 · FR-12 정정
- **2026-11-18**: 포지션 1 · 2단계(`feat/f006-position-overview` · `feat/f006-position-trades`, `F006-position-overview-slice.md`) — FR-70~74. FR-73 을 FIFO 로 정정(사용자 결정). 마이그레이션 0
- **2026-10-28**: FR-81~83 을 F000 에서 먼저 닫음(`3320883`)
- **2026-09-21**: `ADR-002` · 갭 감사(D5 · D6 · B12 · B13 · B14) 반영 — INV-10~15 · FR-70~74 · FR-80~84 추가. 근거 `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
