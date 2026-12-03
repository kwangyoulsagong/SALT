---
id: DB-REQ-024
feature: F006
area: db
kind: PERF
title: "코치 > 대화 페이징 · 포지션 계열 · 알림 읽음 성능 정의"
priority: critical
labels: [스키마 정의, 코치, db, performance, cursor-paging, streaming-write, home]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F006 의 DB 성능 예산과 쿼리 규칙을 정의한다. 대화 · 메시지 커서 페이징, 포지션 1년 평가금 계열 · MDD · 리스크 레이더, 거래 쓰기, 알림 읽음이 대상이다.

급소는 포지션의 1년 평가금 계열이 `PriceHistory` 를 넓게 읽는 것이다. 대화 답은 서버 규칙 문장이라 한 번 쓰고, 홈 조립은 F015 홈 요약 카드가 맡아 스트리밍 부분 저장 · 홈 3블록 규칙은 두지 않는다.

## Data Definition

### 예산

| 작업 | 예산 | 비고 |
|---|---|---|
| 대화 목록 (최근 20) | 100ms | 커서 |
| 메시지 목록 (역순 30) | 150ms | 커서 |
| 메시지 생성 (사용자) | 50ms | |
| 메시지 완료 저장 | 50ms | |
| 카드 저장 | 50ms | 완성 객체 1회 |
| 재연결 조회 | 50ms | `messageId` PK |
| 포지션 Hero + 보유 목록 | 150ms | `PortfolioHolding` + 최신가 |
| 평가금 흐름 `1y` + MDD | 300ms | `PriceHistory` 일봉 × 보유 종목 + 거래 |
| 리스크 레이더 4축 | 300ms | 보유 + 30일 일봉 + 뉴스 감정 |
| 거래 미리보기 | 100ms | 해당 종목 거래 전체 재계산(쓰기 없음) |
| 거래 생성 · 수정 · 삭제 | 150ms | 쓰기 + 재계산 1트랜잭션 |
| 거래 목록(30) | 100ms | `@@index([userId, transactionDate])` |
| 알림 목록 · 안 읽은 수 · 모두 읽음 | 100 · 30 · 50ms | `@@index([userId, isRead])` |
| 패널 배치 조회/저장 | 30ms | PK |

### 커서 페이징 (FR-20 · FR-21 · FR-22 · FR-23 · FR-24)

| 항목 | 요구 |
|---|---|
| 대화 목록 (FR-20) | `@@index([userId, lastMessageAt DESC])` + 커서 |
| 메시지 목록 (FR-21) | `@@index([conversationId, createdAt DESC])` + 커서. 역순(최신부터) |
| offset 금지 (FR-22) | offset 페이징을 쓰지 않는다. 대화가 길어지면 깊은 offset 이 느려진다 |
| 비정규화 (FR-23) | `messageCount` 를 비정규화해 목록에서 `COUNT(*)` 를 피한다 |
| 페이지 크기 (FR-24) | 대화 · 메시지 둘 다 기본 20 · 상한 50(`coachConversation.controller.ts`) |

### 인덱스 (FR-30 · FR-32)

| 쿼리 | 인덱스 |
|---|---|
| `WHERE userId=? AND archivedAt IS NULL ORDER BY lastMessageAt DESC` | `@@index([userId, lastMessageAt DESC])` |
| `WHERE conversationId=? ORDER BY createdAt DESC` | `@@index([conversationId, createdAt DESC])` |
| `WHERE id=?` (재연결) | PK |
| `WHERE userId=? AND surface=?` | `@@unique([userId, surface])` |
| `WHERE userId=? ORDER BY transactionDate DESC` (거래 목록) | `PortfolioTransaction @@index([userId, transactionDate])` — 이미 있다 |
| `WHERE symbol=? AND timeframe='1d' AND timestamp >= ?` (성과 · 레이더) | `PriceHistory @@index([symbol, timeframe, timestamp])` — 이미 있다 |
| `WHERE userId=? AND type='signal_update' AND isRead=false` (안 읽은 수) | `InvestmentNotification @@index([userId, isRead])` — 이미 있다. `type` 포함 복합 인덱스는 측정 뒤 |

- 위 인덱스를 만든다(FR-30). 대화 · 메시지 두 인덱스는 `20261118300000_coach_conversation` 에 있다.
- `EXPLAIN (ANALYZE, BUFFERS)` 결과를 체크리스트에 첨부한다(FR-32).
- `archivedAt IS NULL` 부분 인덱스는 아카이브가 쌓이면 유효하다. 아카이브는 `DB-REQ-021` FR-11 로 옮겼다.

### 포지션 1년 계열 (FR-70 · FR-71 · FR-72 · FR-73 · FR-74 · FR-75)

| 항목 | 요구 |
|---|---|
| 일봉만 (FR-70) | 평가금 계열은 일봉(`timeframe='1d'`)으로 계산한다. `1y` 에 분봉을 읽지 않는다(기본안 — 감사 문서 B13) |
| 한 번에 읽기 (FR-71) | 보유 종목별로 한 번에 읽는다(`symbol IN (...)`). 종목마다 쿼리 0건 |
| MDD (FR-72) | 같은 계열에서 한 번 순회로 구한다. 추가 쿼리 0건 |
| 레이더 (FR-73) | 변동성 · 낙폭은 성과 계열과 같은 일봉 조회를 재사용한다(요청 스코프, `portfolio/application/ReadPosition.ts`) |
| 뉴스 리스크 (FR-74) | 보유 코인 기사 감정만 센다(`sentimentCounts` — `symbols has` + 기간) |
| 쿼리 수 (FR-75) | 포지션 조회 1회 쿼리 수는 8 이하다 |

### 거래 쓰기 · 알림 읽음 (FR-80 · FR-81 · FR-82 · FR-83)

| 항목 | 요구 |
|---|---|
| 재계산 범위 (FR-80) | 거래 쓰기 + 보유 재계산은 그 종목의 원장만 다시 읽는다. 전 종목 재계산 0건 |
| 미리보기 (FR-81) | 읽기 전용 트랜잭션도 열지 않는다 — 단일 조회 뒤 메모리 계산 |
| 모두 읽음 (FR-82) | 단일 `UPDATE … WHERE userId=? AND type='signal_update' AND isRead=false` 다. 행마다 UPDATE 0건(Kotlin `JooqNotification`) |
| 안 읽은 수 (FR-83) | `COUNT(*)` 1회. 벨 배지가 자주 부르므로 30ms 예산 |

### 응답 크기 · 보존

| 항목 | 요구 |
|---|---|
| 패널 배치 크기 (FR-53) | `treeJson` 크기 상한 16KB — 넘으면 413(`coachConversation.controller.ts`) |
| 자동 삭제 (FR-61) | 0건 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 대체 · 범위 이동한 FR · Acceptance Criteria · 의존 · 열린 질문 · 측정값을 Changelog 로 옮겼다
  - 대체된 FR(2026-11-19 정리): FR-1 · FR-2 · FR-3 · FR-4 · FR-5 · FR-6 · FR-40 · FR-41 스트리밍 부분 저장(2초 또는 500자 · 전체 교체 UPDATE · `CoachMessage` autovacuum 임계값 · 트랜잭션 없는 단일 UPDATE · 저장 실패가 스트림을 끊지 않음 · 죽은 튜플 모니터링 · 메시지당 최대 30회 UPDATE) → 부분 저장 UPDATE 없음, 답은 한 번 쓴다. 죽은 튜플을 쌓을 빈도가 없다. 예산 행 스트리밍 부분 저장 20ms/회 · MVCC 표(`CoachMessage` · `CoachConversation` · `PanelLayout` autovacuum)도 같이 뺐다
  - 대체된 FR: FR-10 · FR-11 · FR-12 · FR-13 · FR-14 · FR-15 · FR-16 · FR-17 · FR-18 · FR-52 홈 3블록(병렬 조립 · 쿼리 10개 이하 · 홈 캐시 없음 · 홈 응답에 보유 종목 없이 총합만 — 개정 2026-09-21 홈 보유 미리보기 삭제 D6) → F015 홈 요약 카드(`FE-REQ-055` FR-2 · 서버 `/api/home` · `homebriefing` 없음). 예산 행 홈 3블록 조립 400ms · 총자산 100ms · 이번 주 적립 50ms · AI 추천 50ms(`WeeklyPlanExecution` · `InvestmentInsight` `@@index([userId, type, createdAt DESC])` · `@@unique([userId, weekOf, symbol])`)도 같이. 삭제(2026-09-21 `ADR-002`): 세금 D-Day · 청구서 한 줄(`CounterfactualSnapshot` · `TaxLawConfig`) · `FxRate` 미사용(`DB-REQ-021` FR-32 개정)
  - 대체된 FR: FR-50 메시지 목록에 `cardPayload` 전체를 싣지 않기 → 목록에 카드 사본을 싣기로 정함(코치 대화 2단계). FR-51 목록에서 `content` 앞부분 200자만 → 답은 규칙 문장 몇 줄이라 자르기 불필요. FR-76 계열이 300ms 를 넘으면 일별 평가금 스냅샷 검토(`DB-REQ-021` FR-56) → 흐름 `1y` 서버 p95 11.4ms 라 스냅샷 불필요
  - 범위 이동: FR-31 · FR-60 `archivedAt IS NULL` 부분 인덱스 · 아카이브 배치 UPDATE → `DB-REQ-021` FR-11. FR-62 `CoachMessage` 행 수 추이 측정 → `OPS-001`(관측 카운터 · RUM 은 배포가 없어 보낼 곳이 없다)
  - 바뀐 전제 넷: ① 대화 답은 서버 규칙 문장이다(LLM 0, 루트 `F006-coach-conversation-slice.md` 판단 1). 문장 · 카드 · 끝이 한 번에 이어 써져 스트림이 밀리초 안에 끝난다 ② 홈 3블록은 F015 홈 요약 카드로 대체 ③ 알림은 Kotlin `notification` 서비스(`SRV-REQ-048` FR-5, 옛 표 삭제 `20261106120000_drop_legacy_notification`) ④ 3탭 IA 는 만들지 않는다(`FE-REQ-069`). LLM 경로는 `SRV-REQ-028` LLM FR(A/B 먼저)이 주인
  - 확인(2026-11-19, 루트 `requirements/specs/done/WEB-perf-req-close-slice.md`): FR-32 `EXPLAIN (ANALYZE, BUFFERS)` — 행이 1~3페이지라 Seq Scan(0.08~0.15ms), `enable_seqscan = off` 로 두 인덱스를 타는 것 확인(슬라이스 실측). FR-75 포지션 조회 쿼리 4(8 이하) 측정 충족. 흐름 1y 서버 p95 11.4ms. FR-20 · 21 · 30 · 22 · 23 · 24 · 53 · 61 · 70~74 · 80~83 충족
  - 옛 Acceptance Criteria: 부분 저장 2초 또는 500자 · 메시지당 UPDATE 30회 이하(측정값) · 단일 UPDATE · 저장 실패가 스트리밍 비중단 · `CoachMessage`·`CoachConversation` autovacuum 임계값 · 죽은 튜플 모니터링 · 홈 3블록 병렬 · 홈 쿼리 수 10 이하(`log: ['query']`) · 홈 p95 < 400ms · 홈 캐시 없음 · 커서 페이징(offset 0건) · 역순 · `messageCount` · 인덱스 + `EXPLAIN` 결과 checklist · 재연결 PK 50ms 이내 · 목록에 `cardPayload` 전체 없음 · 홈 응답에 보유 목록 없이 총합 · `treeJson` 크기 상한 · 자동 삭제 0건 · `CoachMessage` row 수 추이 · `1y` 평가금 계열 + MDD p95 < 300ms(보유 10종목 기준) · 일봉만 읽고 종목별 쿼리 0 · 레이더가 일봉 조회 재사용 · 포지션 쿼리 수 ≤ 8 · 거래 쓰기 해당 종목만 · 모두 읽음 단일 UPDATE · 안 읽은 수 p95 < 30ms
  - 의존(옛): 선행 `DB-REQ-021`~`023` · `DB-REQ-008`·`012`·`020`(각 기능 스냅샷). 구현 `SRV-REQ-031`(F006 PERF). 규칙 `performance-database.md`
  - 열린 질문(옛): 부분 저장 30회/메시지가 허용 범위인가(사용자 10명 이하면 동시 스트림이 적어 문제가 아닐 가능성) · 목록에서 `content` 를 자를지 · `cardPayload` 를 목록에서 제외하면 카드가 있는 메시지를 스크롤할 때 추가 조회가 필요(포함하는 것이 나을 수 있다 — 크기 측정 뒤 결정) · `PriceHistory` 일봉이 1년치 없는 종목(최근 상장 · 백필 전)의 짧은 구간 표시 규칙을 FE 와 맞춘다
  - 머리 배너(2026-09-21 개정): `ADR-002` — 홈은 3블록(세금 D-Day · 청구서 소스 쿼리 삭제). 포지션 세그먼트(1년 성과 계열 · MDD · 리스크 레이더 · 거래 미리보기)와 알림 읽음의 예산 · 인덱스를 추가했다(급소 3 · 4). 근거: 스토리보드 갭 감사 D5 · B13 · B14
  - 옛 세부: 부분 저장은 `UPDATE coach_messages SET content = ? WHERE id = ?`(append 가 아니라 전체 교체). 인덱스 실제 이름은 `(user_id, last_message_at DESC)` · `(conversation_id, created_at DESC)`, 부분 인덱스 후보 `WHERE archived_at IS NULL`. 옛 뉴스 리스크는 `@@index([symbols])` + `publishedAt` 범위. 옛 인덱스 행 `FxRate … kind='current'` 은 보류(2026-09-21). 정리 브랜치 `feat/web-perf-close`
  - 옛 MVCC 표: `CoachMessage` 스트리밍 중 잦은 `UPDATE`(가장 위험한 표) · `CoachConversation` 메시지마다 `lastMessageAt`·`messageCount` UPDATE · `PanelLayout` 드물게 UPDATE(기본값)
- **2026-11-19**: **정리 · done** — FR 대조(루트 `WEB-perf-req-close-slice.md`) · EXPLAIN · 쿼리 수 실측. 부분 저장 · 홈 대체, FR-24 정정, 아카이브는 `DB-REQ-021` FR-11, 행 수 추이는 `OPS-001` 로 범위 이동
- **2026-09-21**: ADR-002 머리 배너. 개정: 홈 5 → 3블록, FR-12 · FR-15 삭제, FR-16(`FxRate` 미사용), FR-52(홈 보유 미리보기 삭제, D6). 추가: 예산 8행 · 인덱스 3행 · FR-70~76(포지션 1년 계열 · MDD · 레이더, B13) · FR-80~83(거래 쓰기 B14 · 알림 읽음 D5). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
