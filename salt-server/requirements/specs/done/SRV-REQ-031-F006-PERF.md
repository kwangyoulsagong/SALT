---
id: SRV-REQ-031
feature: F006
area: srv
kind: PERF
title: "코치 > 대화 · 포지션 서버 성능 정의"
priority: critical
labels: [스키마 정의, 코치, performance, budget, sse, first-token, home]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F006 서버 성능 예산과 경계를 정의한다. 대화 보내기 · 포지션 · 알림 경로의 시간 예산과, 스트림 · 트랜잭션 · 관측 규칙을 다룬다.

대화 답은 서버 규칙 문장이라 스트림이 밀리초 안에 끝난다. 재료는 DB 읽기라 조립이 가볍고, 포지션 두 경로는 같은 일봉 조회를 한 번만 공유한다.

## Data Definition

### 예산

| 작업 | 예산 | 실측 · 내역 |
|---|---|---|
| `POST /api/coach/messages` | 200ms | 메시지 저장만. LLM을 기다리지 않는다 |
| 질문 → 첫 문장 (FR-1) | 1s | BFF p95 38ms |
| 델타 간격 | 버퍼링 없이 즉시 | 프록시 버퍼링 0 |
| 재연결 조회 | 50ms | PK |
| 대화 목록 | 100ms | 커서 |
| 메시지 목록(30) | 150ms | 커서 역순 |
| `GET /api/portfolio/position` · `/position/flow` | 정정 — 옛 overview · risk · performance 셋을 이 둘로 | position 서버 p95 9.6ms(쿼리 4) · flow 1y 서버 p95 11.4ms(쿼리 3 · 계산 포함) |
| `POST /api/portfolio/transactions/preview` | 150ms | 쓰기 없음. BFF p95 4.2ms |
| 거래 생성 · 수정 · 삭제 | 200ms | 재계산 포함 |
| 알림 목록 · 안 읽은 수 · 모두 읽음 | 150 · 50 · 100ms | 안 읽은 수 BFF p95 2.7ms |
| 패널 배치 조회/저장 | 30ms | PK |

### 컨텍스트 조립 (FR-1 · FR-2 · FR-3 · FR-4)

| 항목 | 요구 |
|---|---|
| 시간 (FR-1) | 재료는 DB 읽기 — briefing 13쿼리 서버 p95 11.5ms |
| 고르기 (FR-2) | `ANSWER_MATERIALS` 가 정한 재료만 부른다. 전부 부르지 않는다 |
| 병렬 (FR-3) | `Promise.all` 로 부른다 |
| 재사용 (FR-4) | 요청 안에서 한 번만 부른다(`coach/application/CoachConversation.ts` `gatherFacts`) |

### 포지션 · 알림 (FR-70 · FR-71 · FR-72 · FR-73 · FR-74 · FR-75)

| 항목 | 요구 |
|---|---|
| 일봉 공유 (FR-70) | Hero · 레이더가 `dailyClosesSince` 한 번을 공유한다(`portfolio/application/ReadPosition.ts` `GetPositionOverview`). 공유는 요청 안에서만 (기본안 — 감사 문서 B13) |
| 1년 계열 (FR-71) | 보유 10종목 × 365일 = 3,650점. flow 1y 서버 p95 11.4ms |
| 레이더 설정 (FR-72) | 설정은 파일이 아니라 도메인 정책이다(`portfolio/domain/policy/riskRadar`). 요청마다 파일 I/O 0 |
| 미리보기 · 재계산 (FR-73) | 그 종목 거래만 읽는다 — `findLedger(userId, symbol, assetType)`(`portfolio/application/RecordTransaction.ts`) |
| 안 읽은 수 (FR-74) | Kotlin `countUnread` 한 번. 캐시 없이 BFF p95 2.7ms |
| 측정 (FR-75) | position 서버 p95 9.6ms(쿼리 4) · 미리보기 BFF 4.2ms · 안 읽은 수 2.7ms |

### SSE 운영 (FR-30 · FR-31 · FR-33 · FR-34)

| 항목 | 요구 |
|---|---|
| 압축 (FR-30) | 끈다 — gzip 버퍼링이 토큰을 모아 버린다 |
| 버퍼링 (FR-31) | `X-Accel-Buffering: no`(`coachConversation.controller.ts`) |
| 동시 스트림 (FR-33) | 사용자당 4개. 넘으면 429 |
| 대화당 시간 (FR-34) | 60초 상한 — `FailStaleCoachAnswers` |

### 트랜잭션 (FR-41 · FR-42 · FR-43)

| 항목 | 요구 |
|---|---|
| 재료 조회 (FR-41) | 트랜잭션 밖에서 한다 |
| 쓰기 (FR-42) | 질문 + 답 자리 + 메시지 수 · 마지막 시각을 중첩 쓰기 한 문장으로 쓴다 |
| 경계 (FR-43) | `prisma.$transaction` 은 `application` 에서만 연다 |

### 워커 · 정리 (FR-51)

| 항목 | 요구 |
|---|---|
| `streaming` 정리 (FR-51) | 부팅 때가 아니라 대화 목록을 읽는 자리에서 한다(`SRV-REQ-028` FR-8 정정) |

### 관측 (FR-63 · FR-64)

| 항목 | 요구 |
|---|---|
| 로깅 (FR-63) | 프롬프트가 없다. 로그는 오류 이름뿐이다 |
| 성능 수정 (FR-64) | 커밋에 before/after 수치를 남긴다(슬라이스 실측 표) |

### 하지 않는 것

- 홈(`GET /api/home`) 예산 · 부분 저장 · LLM 경로 예산은 이 REQ 의 요구가 아니다 — 홈은 F015 홈 카드가, LLM 은 `SRV-REQ-028` 이 가진다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 본문을 지금 기준으로 줄이고 대체 · 범위 이동 FR · 개정 배너 · Acceptance Criteria · 열린 질문을 여기로 옮겼다
  - 배경: 선행 `SRV-REQ-028`~`030` · `DB-REQ-024`(DB 성능). 규칙: `performance-server.md` · `bff/.claude/rules/streaming-sse.md`
  - 2026-11-19 FR 대조 근거: 루트 `requirements/specs/done/WEB-perf-req-close-slice.md`(브랜치 `feat/web-perf-close`). 바뀐 전제 넷 — ① 대화 답은 서버 규칙 문장이다(LLM 0, 루트 `F006-coach-conversation-slice.md` 판단 1). 문장 · 카드 · 끝이 한 번에 이어 써져 스트림이 밀리초 안에 끝난다 ② 홈 3블록은 F015 홈 요약 카드로 대체됐다(`FE-REQ-055` FR-2 · 서버 `/api/home` · `homebriefing` 없음) ③ 알림은 Kotlin `notification` 서비스다(`SRV-REQ-048` FR-5, 옛 표 삭제 `20261106120000_drop_legacy_notification`) ④ 3탭 IA 는 만들지 않는다(`FE-REQ-069`). 관측 카운터 · RUM 은 배포가 없어 보낼 곳이 없다 → `OPS-001`. LLM 경로는 `SRV-REQ-028` LLM FR(A/B 먼저)이 주인이다
  - 개정 2026-09-21(`ADR-002`): 홈은 3블록, 청구서 스냅샷 경로(FR-14) 삭제. 포지션(1년 계열 · MDD · 레이더 · 미리보기)과 알림 읽음 예산 추가(급소 4). 근거: 스토리보드 갭 감사 D5 · B13 · B14
  - 옛 Summary: F006 예산 두 개가 어렵다 — 첫 토큰 1초와 홈 400ms. 첫 토큰은 컨텍스트 조립 + LLM 응답 시작이고, 홈은 3개 소스 병렬(2026-09-21 개정 — 5 → 3)
  - 옛 예산 행(대체): 첫 토큰 도착 1s(컨텍스트 조립 + LLM 첫 응답) · 카드 생성 · 전송 300ms(게이트 판정 + 조립) · 부분 저장 20ms/회(단일 UPDATE) · 완료 저장 50ms(트랜잭션 1회) · `GET /api/home` 400ms(3블록 병렬) · `GET /api/portfolio/overview` 200ms(보유 + 최신가) · `GET /api/portfolio/performance?range=1y` 350ms(일봉 1년 × 보유 + MDD) · `GET /api/portfolio/risk` 350ms(4축) · 블록 개별 50~150ms
  - 범위 이동: FR-5~7(프롬프트 토큰 상한 · 첫 토큰 지연 분해 측정 · 답변 가드 문장 단위 버퍼링) · FR-61 · FR-62(토큰 수 비용 집계 · 가드 검출 건수) → `SRV-REQ-028` LLM FR(FR-5 · 6 · 26 · 30~34 · 44 · 46)과 같이, A/B 뒤. FR-52 아카이브 워커 배치 UPDATE → `DB-REQ-021` FR-11. FR-60 카운터 → `OPS-001`, LLM 항목은 `SRV-REQ-028`, 홈 항목은 F015 대체
  - 대체: FR-10~16(홈 3블록 병렬 · 블록 타임아웃 · 쿼리 수 ≤ 10 · 최신 insight 1건 · 캐시 안 함 — F015, 서버 `/api/home` 없음). FR-20~24(부분 저장 2초 또는 500자 · 메시지당 최대 30회 · 단일 UPDATE · `CoachMessage` · `CoachConversation` autovacuum 임계값 · 비동기 저장 · 실패 무시 — 부분 저장 없음, 답은 조건부 UPDATE 한 번 `PrismaCoachConversationStore`, autovacuum 을 낮출 UPDATE 빈도가 없다). FR-32(`ping` 15초 — 서버 스트림은 밀리초에 닫혀 유휴가 없다, BFF ping 15초). FR-35 · FR-40 · FR-50(클라이언트 종료 시 LLM 취소 · LLM 호출 트랜잭션 밖 · 대화 LLM 은 요청 경로 — LLM 0)
  - 판정 충족: FR-1(측정) · FR-2 · 3 · 4 · FR-30 · 31 · 33 · 34 · FR-41 · 42 · 43 · FR-51(정정) · FR-63 · 64 · FR-70 · FR-71(측정) · FR-72(정정) · FR-73 · FR-74 · FR-75(측정)
  - 옛 FR 원문(대체): FR-12 블록별 타임아웃 · FR-13 홈 조립 1회 쿼리 수 ≤ 10 · FR-15 AI 추천 블록은 최신 insight 1건 · FR-16 홈 캐시 안 함 · FR-21 부분 저장 단일 UPDATE · FR-22 autovacuum 임계값 · FR-23 부분 저장 지연이 델타를 막지 않음 · FR-24 저장 실패가 스트리밍을 중단시키지 않음. 홈 3블록 병렬은 `await` 연쇄 0건(FR-10). 계열은 `1y`, 홈 · 관측 항목에 `unavailable` 발생률 포함(FR-60)
  - 옛 Acceptance Criteria 요지: `POST /messages` p95 < 200ms · 첫 토큰 p95 < 1s · 조립 300ms 이내 병렬 · 홈 쿼리 수 ≤ 10 · `GET /api/home` p95 < 400ms · SSE 압축 꺼짐 + `X-Accel-Buffering: no` · `ping` 15초 · 관측 항목 9종 · `performance?range=1y` p95 < 350ms · `risk` p95 < 350ms(보유 10종목) · 미리보기 p95 < 150ms · 안 읽은 수 p95 < 50ms · 레이더 설정 파일 I/O 요청 경로 0건 · `prisma.$transaction` 이 `application` 밖에 0건 · 기동 시 `streaming` 정리가 기동을 막지 않는다 · 프롬프트 · 응답 로깅 0건
  - 옛 열린 질문: 첫 토큰 1s 달성 가능성(조립 300ms + LLM 첫 응답, 조립 캐시 또는 최소 컨텍스트) · 답변 가드 문장 단위 버퍼링과 첫 토큰 예산 충돌(FR-7, 첫 문장만 짧게 자르는 프롬프트 지시가 절충안) · 홈 400ms 3블록 병렬 달성(가장 느린 블록은 AI 추천 — 최신 insight + 게이트 필드, 청구서 블록 삭제) · Gemini 스트리밍 첫 토큰 지연 실측 · 포지션 진입 시 BFF 가 `overview` · `performance` · `risk` 를 동시에 부르면 일봉 조회가 두 번 — 느리면 서버 `GET /api/portfolio/position` 조합 경로 검토
- **2026-11-19**: **정리 · done** — FR 대조(루트 `WEB-perf-req-close-slice.md`) · 실측. 홈 · 부분 저장 FR 대체, LLM FR 은 `SRV-REQ-028`, 아카이브는 `DB-REQ-021` FR-11, 카운터는 `OPS-001` 로 범위 이동
- **2026-09-21**: ADR-002 머리 배너. 개정: 홈 5 → 3블록, FR-10 · FR-14(청구서 삭제). 추가: 예산 6행 · FR-70~75(포지션 1년 계열 · 레이더 · 미리보기 B13 · B14, 안 읽은 수 D5). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
