---
id: SRV-REQ-030
feature: F006
area: srv
kind: DATA
title: "코치 > 대화 · 취소 · 컨텍스트 조립 스키마 정의"
priority: critical
labels: [스키마 정의, 코치, ddd, infrastructure, sse, llm-streaming, homebriefing, fx]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F006 코치 대화가 서버에서 쓰는 데이터와 동작 규칙을 정의한다. 대화는 `coach` 컨텍스트에 붙고, 대화 저장 · 취소 · 재료 조립 · 정리 규칙을 다룬다.

대화 답은 서버 규칙 문장이고(LLM 0), 질문과 답은 한 대화 안에 순서대로 쌓인다. 재료는 다른 컨텍스트의 공개 API에서 모으되 저장하지 않는다.

## Data Definition

### 컨텍스트 구조

```
src/coach/                                   (F004 에서 만든 것에 추가)
├── domain/
│   ├── CoachConversation · CoachMessage
│   ├── ConversationStore · MessageStore
│   ├── StreamingExplainerPort
│   └── policy/{contextRouting,promptGuard,answerGuard}
├── application/
│   ├── AnswerCoachMessage · ListConversations · ListMessages · DeleteConversation
│   └── api/  (F004 의 BiasLabelQuery 등에 추가)
├── infrastructure/
│   ├── PrismaConversationStore · PrismaMessageStore
│   ├── GeminiStreamingClient
│   └── ContextAssembler                  ← 각 컨텍스트 공개 API 를 모은다
└── presentation/    coach.routes(+SSE) · controller
```

| 항목 | 내용 |
|---|---|
| 대화의 자리 (FR-1) | 대화는 `coach` 컨텍스트에 둔다. 별도 컨텍스트를 만들지 않는다 |
| 패널 배치 (FR-4) | `PanelLayout` 저장은 `coach` 안(`ManagePanelLayout.ts`)이다 |
| 도메인 import (FR-5) | `domain` 이 `@prisma/client` · `express` · `axios` 를 import 하지 않는다(lint) |

### 대화 저장

| 항목 | 내용 |
|---|---|
| 동시 스트림 상한 (FR-18) | 사용자당 4개. 넘으면 429 |
| 연결 종료 (FR-20 · FR-21) | 연결이 끊기면 스트림 자리를 놓는다(`release`). BFF 가 abort 를 서버까지 전한다 |
| 상태 마감 (FR-23) | `status = 'streaming'` 조건부 UPDATE 로 마감한다(`PrismaCoachConversationStore`) |
| 완료 저장 (FR-33) | 답 · 상태는 UPDATE 한 번. 메시지 수 · 마지막 시각은 질문을 쓰는 같은 문장에서 올린다 |
| 남은 `streaming` 정리 (FR-70) | 대화 목록을 읽는 자리에서 `FailStaleCoachAnswers` 가 `streaming` 잔여를 `failed` 로 바꾼다 |
| 삭제 (FR-72) | 자동 삭제 0건. 삭제는 `DELETE /conversations/:id` 하나뿐이다 |

### 답 재료 조립 (`ContextAssembler`)

| 항목 | 내용 |
|---|---|
| 재료 (FR-40) | `ANSWER_MATERIALS` 가 정한 재료를 각 컨텍스트 공개 API에서 모은다 |
| 고르기 (FR-41) | `policy/contextRouting` 이 정한 것만 부른다. 전부 부르지 않는다 |
| 호출 방식 (FR-42) | 필요한 것들을 병렬로 부른다 |
| 일부 실패 (FR-43) | 하나가 실패하면 그 문장만 gap 으로 두고 진행한다 |
| 재료별 시간 제한 (FR-44) | 두지 않는다. 재료는 DB 읽기다(briefing p95 11.5ms) |
| 저장 (FR-45) | 조립 결과는 저장하지 않는다. 프롬프트(문장 만들기)에만 쓴다 |
| 대화 코드 위치 | `coach/application/CoachConversation.ts` |

### 일봉 · 뉴스 · 미리보기 연동

| 항목 | 내용 |
|---|---|
| 일봉 다종목 조회 (FR-80) | `PriceHistoryAdapter` 에 `symbols[]`, `from` 으로 한 번에 읽는다. 성과 계열 · 레이더가 요청 안에서 한 번만 부른다(`portfolio/infrastructure/DailyCloseAdapter.ts`). 기본안 — 감사 문서 B13 |
| 뉴스 리스크 축 (FR-81) | `news` 컨텍스트 공개 API `sentimentCounts`(보유 종목 · 기간 감정 집계)를 부른다. `NewsArticle` 을 `portfolio` 가 직접 읽지 않는다 |
| 레이더 설정 (FR-82) | 설정 파일 대신 도메인 정책 코드로 둔다. 형식 오류는 컴파일에서 잡힌다 |
| 미리보기 (FR-83) | `PrismaTransactionRepository` 에서 그 종목 거래만 읽고 `HoldingRecalculation` 을 메모리에서 돌린다. 쓰기 0건. 기본안 — 감사 문서 B14 |
| 옛 알림 생성 (FR-87) | 옛 알림 표를 지웠다. 고래 · 스마트머니 생성은 인사이트만 쓰고 알림 경로가 없다 (B19) |

### 하지 않는 것

- 대화 답을 LLM 스트림으로 쓰지 않는다 — 답은 서버 규칙 문장이고, LLM 포트는 `SRV-REQ-028` LLM FR 이 주인이다.
- 홈 3블록 조합(`homebriefing`)은 두지 않는다 — F015 홈 요약 카드가 대신한다.
- 환율 워커 확장은 하지 않는다 — 미국 주식 착수 때 다시 쓴다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 본문을 지금 기준 데이터 정의로 줄이고, 대체 · 범위 이동 FR · 개정 배너 · Acceptance Criteria · 열린 질문을 여기로 옮겼다
  - 배경: 선행 `SRV-REQ-028`(도메인) · `SRV-REQ-026`(F004 `coach` 인프라) · `DB-REQ-021`~`024`. 소비: 각 컨텍스트 공개 API(`portfolio` · `plan` · `coach` · `news` · `notification` — 2026-09-21 개정). 규칙: `ddd-infrastructure.md` · `workers-external.md`
  - 2026-11-19 FR 대조 근거: 루트 `requirements/specs/done/WEB-perf-req-close-slice.md`(브랜치 `feat/web-perf-close`). 바뀐 전제 넷 — ① 대화 답은 서버 규칙 문장이다(LLM 0, 루트 `F006-coach-conversation-slice.md` 판단 1). 문장 · 카드 · 끝이 한 번에 이어 써져 스트림이 밀리초 안에 끝난다 ② 홈 3블록은 F015 홈 요약 카드로 대체됐다(`FE-REQ-055` FR-2 · 서버 `/api/home` · `homebriefing` 없음) ③ 알림은 Kotlin `notification` 서비스다(`SRV-REQ-048` FR-5, 옛 표 삭제 `20261106120000_drop_legacy_notification`) ④ 3탭 IA 는 만들지 않는다(`FE-REQ-069`). 관측 카운터 · RUM 은 배포가 없어 보낼 곳이 없다 → `OPS-001`
  - 2026-10-29 전수 조사: Q2 닫힘 — 환율은 미국 주식 착수 때
  - 정정 2026-11-06(서버 S3a, 루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`): 온보딩 3스텝(초대 → 첫 보유 기록/계좌 → 적립·목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 은퇴했다. 온보딩은 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝(`FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4)
  - 개정 2026-09-21(`ADR-002`): `homebriefing` 어댑터 3개, `ContextAssembler` 에서 `tax` · `invoice` 삭제, 환율 워커 확장(FR-60~63) 보류. `portfolio` · `notification` · `onboarding` 인프라 연동 추가. 근거: 스토리보드 갭 감사 D5 · B12 · B13 · B14
  - 대체: FR-2 · FR-3 · FR-50~56 — `homebriefing` 없음, F015 홈 카드. 원문: `homebriefing` 을 Aggregate 없는 조합 컨텍스트로 신설(FR-2) · `portfolio` · `plan` · `coach` 공개 API만 부르고 Prisma 직접 읽기 0건(FR-3) · 3블록 병렬 조회(FR-50, D6) · 부분 실패 격리(FR-51) · 블록 타임아웃(FR-52) · 블록별과 집계가 같은 함수(FR-53) · 캐시 안 함(FR-54) · 비즈니스 규칙 0(FR-55) · 트랜잭션 0(FR-56)
  - 범위 이동: FR-10~17 스트리밍 LLM 포트(`StreamingExplainerPort` · 토큰 `AsyncIterable<string>` · `AbortSignal` · 타임아웃 60초 `LLM_TIMEOUT` · 재시도 0 · `fallbackText` · 원문 로깅 0 · 트랜잭션 밖) → `SRV-REQ-028` LLM FR(A/B 먼저). FR-71 대화 아카이브(마지막 메시지 90일 경과 시 `archivedAt`, 배치 UPDATE) → `DB-REQ-021` FR-11. FR-73 `CoachMessage` 행 수 추이 → `OPS-001`
  - 대체: FR-22 · FR-24 취소 마감 · 취소 건수 측정(취소할 생성이 없다 — 답을 계산한 뒤 한 번에 쓴다). FR-30~32 부분 저장 2초 또는 500자 · 트랜잭션 없는 단일 UPDATE · 저장 실패 무시(부분 저장 없음). FR-23 advisory lock 해제는 `status = 'streaming'` 조건부 UPDATE 로 정정. FR-84 · FR-85 알림 생성 연결(알림은 Kotlin — 판단 변화는 아웃박스 `OutboxDecisionChangeNotifier`, `notification.recordSignalUpdate`). FR-86 `LedgerLinkedProbe` → `HoldingRecordedProbe`(`portfolio.hasTransactions` + `User.firstHoldingSkippedAt`, B12) — 옛 온보딩 은퇴
  - 정정: FR-44 컨텍스트 호출 타임아웃 500ms → 재료별 타임아웃을 두지 않는다. FR-70 서버 기동 훅 1회 정리 → 목록을 읽는 자리의 `FailStaleCoachAnswers`. FR-82 설정 파일 `portfolio/config/riskRadar` 기동 검증 → 도메인 정책 코드
  - 보류(FR-60~63, 환율 워커 확장): `fx-rate.worker` 가 `kind: 'current'` 를 추가 수집(FR-60) · `current` 1시간마다, `settlement_base` 일 1회(FR-61) · `current` 가 없으면 총자산 `degraded`, `settlement_base` 폴백 안 함(FR-62) · 환율 소스 호출 한도 확인(FR-63). `FxRate` 와 `settlement_base` 가 `ADR-002` 로 사라졌다(`DB-REQ-021` FR-32 · 33). 환율은 미국 주식 착수 때
  - 옛 Acceptance Criteria 요지: `grep -rn "@prisma/client\|express\|axios" src/{coach,homebriefing}/domain` = 0 · `StreamingExplainerPort` 에 Gemini 타입 0건 · `ContextAssembler` · `homebriefing` 에 `tax` · `invoice` 호출 0건 · 일봉 다종목 조회 요청당 1회 · 미리보기 쓰기 0건 · 레이더 설정 형식 오류 시 기동 실패(코드로 대체) · 옛 타입 알림 생성 워커 꺼짐 · `LedgerLinkedProbe` 미사용(온보딩 은퇴)
  - 옛 열린 질문: Gemini 스트리밍 API 의 `AbortSignal` 지원 여부 · 컨텍스트 조립 500ms 가 첫 토큰 1s 예산 안에 들어오는가(조립을 더 짧게 하거나 예산 조정) · `PanelLayout` 을 둘 컨텍스트(`shared/presentation` 도 후보) · `current` 환율 1시간 주기와 호출 한도 · `news` 기간 감정 집계 공개 API 가 없으면 F000(뉴스 감정 배지, B11)과 같이 만들기
  - 옛 취소 · 저장 · LLM 원문: FR-12 `AbortSignal` 수신, 클라이언트 종료 시 취소 · FR-13 타임아웃 60초 · FR-14 재시도 0(스트리밍 중 재시도는 앞부분이 중복) · FR-15 실패 시 규칙 기반 문장 `fallbackText` · FR-16 로그는 `tokenCount` · `durationMs` · `errorCode` 만 · FR-17 LLM 호출은 트랜잭션 밖. 취소는 `presentation` 이 `req.on('close')` 로 감지해 `AbortController.abort()`(FR-20), `application` 이 포트에 전달(FR-21), 마감은 `complete`(부분 저장분) 또는 `failed`(FR-22). 부분 저장은 트랜잭션 없이 단일 UPDATE(FR-31). 완료 저장은 한 트랜잭션에서 `content` · `status` · `tokenCount` · `completedAt` 저장 + `messageCount` · `lastMessageAt` 갱신(FR-33, 지금은 UPDATE 한 번으로 정정). 레이어: `domain` · `application` · `presentation`
  - 옛 Acceptance Criteria 원문 grep: `grep -rn "@prisma/client\|express\|axios" src/{coach,homebriefing}/domain`
  - 동기 맥락: F003 주간 밴드 변경도 같은 공개 API로 알림을 만든다(FR-85, 워커 신규 없음) — 알림은 Kotlin 으로 이전. 옛 FR-40 재료 목록에는 `indicator` 가 있었다
  - 2026-11-19 FR 판정 요약: 충족 FR-1 · 4 · 5 · 18 · 20 · 21 · 33 · 40~43 · 45 · 72 · 80 · 81 · 83 · 87, 정정 FR-44 · 70 · 82, 대체 FR-2 · 3 · 22 · 23 · 24 · 30~32 · 50~56 · 60~63 · 84 · 85 · 86, 범위 이동 FR-10~17 · 71 · 73
- **2026-11-19**: **정리 · done** — FR 대조(루트 `WEB-perf-req-close-slice.md`). `homebriefing` · 부분 저장 대체, FR-44 정정, LLM 포트는 `SRV-REQ-028`, 아카이브는 `DB-REQ-021` FR-11, 행 수 추이는 `OPS-001` 로 범위 이동
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: ADR-002 머리 배너. 개정: FR-3 · FR-40 · FR-50(3블록, `tax` · `invoice` 삭제), 환율 워커 FR-60~63 보류. 추가: FR-80~87(일봉 다종목 · 뉴스 감정 · 레이더 설정 B13, 미리보기 B14, 알림 생성 연결 D5 · B19, 온보딩 probe B12). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
