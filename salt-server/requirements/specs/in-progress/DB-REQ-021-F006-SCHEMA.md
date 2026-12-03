---
id: DB-REQ-021
feature: F006
area: db
kind: SCHEMA
title: "코치 > 대화 · 메시지 · 패널 배치 스키마 정의"
priority: critical
labels: [스키마 정의, 코치, db, prisma, schema, conversation, sse, layout]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-006-coach-conversation-ia.md
---

## Summary

F006 코치 대화와 PC 이동식 격자 배치를 저장하는 모델을 정의한다. 대화 표 둘(`coach_conversations` · `coach_messages`)과 패널 배치 표 하나(`panel_layouts`)다.

대화가 제품의 핵심이라 대화를 저장할 모델이 필요하고(2026-09-09 결정), 사용자가 바꾼 PC 격자 배치도 사용자별로 저장한다. 포지션 세그먼트는 신규 모델 없이 기존 거래 · 보유 · 일봉 · 뉴스를 읽어 서버가 계산한다. 아직 남은 것은 `tokenCount`(LLM 경로가 켜질 때)와 `archivedAt` 아카이브(FR-11)다.

## Data Definition

### 대화 — `coach_conversations`

```prisma
model CoachConversation {
  id            String    @id @default(uuid())
  userId        String    @map("user_id")
  title         String?                                  // 첫 메시지에서 생성. null 허용
  lastMessageAt DateTime  @map("last_message_at")
  messageCount  Int       @default(0) @map("message_count")
  createdAt     DateTime  @default(now()) @map("created_at")
  archivedAt    DateTime? @map("archived_at")

  messages CoachMessage[]

  @@index([userId, lastMessageAt(sort: Desc)])
  @@map("coach_conversations")
}
```

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | uuid PK | 대화 id |
| `userId` | string | 소유 사용자 |
| `title` | string? | 첫 메시지에서 만든다. 만들기 실패해도 대화는 성립한다(FR-10) |
| `lastMessageAt` | datetime | 마지막 메시지 시각 |
| `messageCount` | int, 기본 0 | 메시지 수를 비정규화해 둔다. 목록에서 `COUNT(*)` 를 피한다(FR-12) |
| `createdAt` | datetime | 만든 시각 |
| `archivedAt` | datetime? | 보존 정책용. 지우지 않고 아카이브한다(FR-11) |

- 인덱스 `(userId, lastMessageAt DESC)` — 목록(최신순).

### 메시지 — `coach_messages`

```prisma
model CoachMessage {
  id             String   @id @default(uuid())
  conversationId String   @map("conversation_id")
  userId         String   @map("user_id")

  role           String                                  // "user" | "assistant"
  content        String   @db.Text
  status         String   @default("complete")           // "streaming" | "complete" | "failed"

  cardPayload    Json?    @map("card_payload")           // 추천 카드 (완성 객체). delta 로 흘리지 않는다
  insightId      String?  @map("insight_id")             // 카드가 참조하는 insight
  explanationSource String? @map("explanation_source")   // "llm" | "rule"

  tokenCount     Int?     @map("token_count")
  errorCode      String?  @map("error_code")

  createdAt      DateTime @default(now()) @map("created_at")
  completedAt    DateTime? @map("completed_at")

  conversation CoachConversation  @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  insight      InvestmentInsight? @relation(fields: [insightId], references: [id], onDelete: SetNull)

  @@index([conversationId, createdAt(sort: Desc)])
  @@index([userId, createdAt(sort: Desc)])
  @@map("coach_messages")
}
```

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `role` | string | `user` 또는 `assistant` |
| `content` | text | 사용자 메시지와 생성된 답변뿐이다. 프롬프트는 저장하지 않는다(FR-9) |
| `status` | string, 기본 `complete` | `streaming` · `complete` · `failed`. `streaming` 메시지가 있을 수 있고 재연결 때 이어 보낸다(FR-3) |
| `cardPayload` | json? | 추천 카드 완성 객체. `delta` 로 흘리지 않아 부분 상태가 저장되지 않는다. 3종 세트 게이트가 부분 상태에서 판정되면 안 된다(FR-4). 질문 줄에는 카드가 없다(CHECK) |
| `insightId` | string? | 카드가 참조하는 추천. FK `ON DELETE SET NULL` — insight 가 정리돼도 대화는 남는다(FR-5) |
| `explanationSource` | string? | `llm` 또는 `rule`. 화면이 배지로 보인다(FR-6) |
| `tokenCount` | int? | 비용 관측의 근거(FR-7). 아직 없다 — LLM 경로가 켜질 때 더한다 |
| `errorCode` | string? | 실패한 응답도 대화에 남긴다(FR-8) |
| `createdAt` · `completedAt` | datetime | 만든 시각 · 완료 시각 |

- 인덱스 `(conversationId, createdAt DESC)` — 역순 커서 페이징(FR-2). 대화는 최신부터 읽는다. `(userId, createdAt DESC)`.
- 마이그레이션 `20261118300000_coach_conversation`(표 둘 · CHECK 셋 · 역순 인덱스 · 등급 주석 `record`), `20261118400000_coach_message_card`(`card_payload` · `insight_id` FK + 인덱스, 추가만).
- 사람 표는 identity 라 `User` 관계를 두지 않는다. 계정 삭제는 목록으로 지운다(`coach/infrastructure/userRows.ts`).

| 항목 | 내용 |
|---|---|
| 대화 · 메시지 신설 (FR-1) | 두 표를 만든다 |
| 프롬프트 (FR-9) | 저장하는 컬럼이 0건이다 |
| 비정규화 (FR-12) | `messageCount` 로 목록에서 `COUNT(*)` 를 피한다 |
| 아카이브 (FR-11) | `archivedAt` 으로 보존한다. 아직 쓰지 않는다 — 사용자 10명 이하 · 대화 수십 줄이라 지금은 이득이 없다. `SRV-REQ-030` FR-71 · `DB-REQ-023` FR-20~23 · `DB-REQ-024` FR-31 · 60 · `SRV-REQ-031` FR-52 가 이쪽으로 옮겨 왔다. 우선순위 Should |
| 토큰 수 (FR-7) | LLM 경로가 켜질 때 `tokenCount` 컬럼을 더한다 |

### PC 패널 배치 — `panel_layouts`

PC 는 탭이 아니라 `MovableGrid`(이진 트리 분할)로 여러 패널을 한 화면에 본다(2026-09-09 결정).

```prisma
model PanelLayout {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  surface   String                                    // "pc" — 지금은 하나
  treeJson  Json     @map("tree_json")                // layoutTree 이진 트리 스냅샷
  updatedAt DateTime @updatedAt @map("updated_at")

  @@unique([userId, surface])
  @@map("panel_layouts")
}
```

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `userId` · `surface` | string | 사용자 · 서피스. 유니크 `(userId, surface)` — 사용자당 서피스당 1건(FR-22). 서피스는 `pc` 하나 |
| `treeJson` | json | 사용자가 바꾼 배치의 표시용 스냅샷. 쿼리 조건으로 쓰지 않는다(FR-21, `DB-REQ-002` FR-30 허용) |
| `updatedAt` | datetime | 갱신 시각 |

| 항목 | 내용 |
|---|---|
| 신설 (FR-20) | `PanelLayout` 을 만든다. 사용자가 바꾼 배치를 저장한다(Should) |
| 마이그레이션 | `20261119100000_panel_layout`(로컬 DB 적용) |
| CHECK 둘 | `surface IN ('pc')` · `octet_length(tree_json::text) <= 32768`. jsonb 글자에는 빈칸이 붙어 앱 문턱 16KB 의 두 배를 뒷문 잠금으로 둔다 |
| 검증 (FR-24) | 서버는 트리 구조를 검증하지 않는다. 프론트 `layoutTree` 순수 모듈이 소유한 형식이다. 크기 상한 16KB 만 둔다 |
| 저장 실패 (FR-23) | 저장에 실패해도 기본 배치로 동작한다. 배치 저장은 편의 기능이다 |
| 첫 저장 경합 | `ON CONFLICT (user_id, surface) DO UPDATE` 한 문장. 실 DB 에서 동시 2건이 1행이 된다 |
| 보관 | 등급 주석 `record` · 계정 삭제 목록에 들어 있다 |

### 포지션 · 설정 (신규 모델 없음)

보유 기록은 기존 `PortfolioTransaction` 그대로다(`ADR-002` §3).

| 항목 | 내용 |
|---|---|
| 신규 모델 (FR-50) | 포지션 세그먼트용 신규 모델이 없다. Hero · 평가금 흐름 · MDD · 리스크 레이더는 `PortfolioTransaction` · `PortfolioHolding` · `PriceHistory` · `NewsArticle` 을 읽어 서버가 계산한다(기본안 — 감사 문서 B13) |
| 원장 확장 금지 (FR-51) | `PortfolioTransaction` 에 결제일 · 환율 · 반사실 컬럼을 추가하지 않는다(`ADR-002`) |
| 거래 수정 (FR-52) | 거래 수정에 `transactionDate` 를 포함한다. 컬럼이 이미 있어 스키마 변경이 없다(기본안 — 감사 문서 B14) |
| 레이더 정의 (FR-55) | 축 정의 · 상한은 DB 에 두지 않는다. 사용자별 값이 아니라 도메인 정책 코드가 가진다 |
| 계산 결과 (FR-56) | 성과 계열 · MDD · 레이더 결과를 저장하지 않는다. 조회 때 계산한다. 느리면 `DB-REQ-024` 측정 뒤 스냅샷을 검토한다 |
| 설정 컬럼 (FR-57) | `defaultMode` · `notificationLevel` 컬럼은 F004 DB REQ 가 더한다(B16). F006 은 읽기 · 쓰기 경로만 조립한다 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Acceptance Criteria · 의존 · 열린 질문 · 대체된 FR 정리 · 머리 배너를 Changelog 로 옮겼다
  - 구현: 대화 · 메시지 · 패널 배치 Prisma 블록에서 `User` 관계 줄을 뺐다(사람 표는 identity — 2026-11-18 · 2026-11-19 정정을 본문에 반영)
  - 머리 배너(2026-10-29 전수 조사): Q2 는 닫혔다 — `kr_stock` 은 원화, 비원화는 미국 주식 착수 때. 환율 모델 결정 시점을 "미국 주식 착수 시"로
  - 머리 배너(2026-09-21 개정): `ADR-002` 로 F001 · F002 가 빠졌다 — 홈 3블록(세금 D-Day · 청구서 소스 `TaxLawConfig` · `SettlementCalendar` · `CounterfactualSnapshot` 삭제), 알림 1종, `FxRate` 의 출처였던 `DB-REQ-005` 삭제. 포지션 세그먼트 · 알림 설정 · 온보딩 2단계용 컬럼 2개를 추가했다. 근거: 스토리보드 갭 감사 D5 · D6 · D9 · B12 · B13 · B14
  - 머리 배너(정정 2026-11-06, 서버 S3a, 루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`): 온보딩 3스텝(초대 → 첫 보유 기록/계좌 → 적립·목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 은퇴했다. 온보딩은 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝(`FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4)
  - 머리 배너(2026-11-19 정리): 남은 FR 은 LLM 경로(A/B 를 먼저 거쳐야 켠다)와 앱(RN) 몫, 그리고 FR-11 아카이브(Should — 다른 F006 REQ 의 아카이브 FR 이 여기로 옮겨 왔다)다
  - 대체된 FR(2026-11-19, 루트 `requirements/specs/done/WEB-perf-req-close-slice.md` 대조): FR-30 · 31 · 32 · 33 홈 3블록(홈 조립만 · 홈 응답 캐시 없음 · 총자산 원화 합산 · `FxRate.kind` `current`) → F015 홈 요약 카드(`FE-REQ-055` FR-2). FR-40 · FR-41 · FR-42 · FR-43 · FR-53 알림(`InvestmentNotification` 그대로 · 안 읽은 수 `@@index([userId, isRead])` · 새 알림 `type` `signal_update` 하나 · `dedupeKey String?` + `@@unique([userId, type, dedupeKey])` · `User.alertsEnabled`) → Kotlin `notification`(`SRV-REQ-048` FR-5) · 알림 켜짐은 `notification_pref`(행 없음 = 꺼짐). FR-54 · FR-58 온보딩(`User.firstHoldingSkippedAt` · `link_account` 판정 · 원장 연결 여부 `ledger`) → 온보딩 은퇴. 3탭 IA 는 만들지 않는다(`FE-REQ-069` · 앱 하단 탭은 `FE-REQ-054`). 설정 한 화면은 도메인 zone 으로 흩어졌다 — ① 월 적립액 · ② 배분 · 밴드 읽기 전용은 `/plan`(`features/edit-plan-settings`, `FE-REQ-022` G절 · `FE-REQ-023` E절) · ③ 코치는 `/coach/settings` · ④ 알림 켜기/끄기는 셸 `/settings` 도메인별(`features/toggle-alerts`, `FE-REQ-055` · `BFF-REQ-046` FR-8) · ⑤ 보유 기록 관리는 `/portfolio` 하단 링크(`FE-REQ-030` FR-109)
  - 옛 알림: 타입은 `signal_update` 1종, 삭제된 옛 타입 `tax_deadline`(`ADR-002`) 행은 지우지 않고 목록 · 안 읽은 수에서 제외했다. `User.alertsEnabled` 기본값 `true`. 문서 안 절 이름 `## 정리 2026-11-19` 는 위 "대체된 FR" 줄로 옮겼다
  - 옛 홈 3블록 소스: 총자산 `PortfolioHolding`(원화 합산, 비원화 보유가 생기면 현재 환율 — 소스 미정 Q2) · 이번 주 적립 `WeeklyPlanExecution`(F003) · AI 추천 `InvestmentInsight`(F004). 삭제(2026-09-21 `ADR-002`): 세금 D-Day · 청구서 한 줄
  - 옛 `User` 컬럼(만들지 않음): `alertsEnabled Boolean @default(true) @map("alerts_enabled")`(설정 ④ 알림 켜기/끄기) · `firstHoldingSkippedAt DateTime? @map("first_holding_skipped_at")`(온보딩 2단계 건너뛰기, 은퇴 — `BFF-REQ-046` FR-6). 옛 FR-53: `false` 면 새 알림을 만들지 않는다 · 옛 FR-54: 온보딩 2단계 완료 = `PortfolioTransaction` 1건 이상 또는 이 값이 있음(기본안 — 감사 문서 B12)
  - 옛 FR-32 · 33: 총자산은 원화 합산이고 비원화 보유가 있을 때만 현재 환율이 필요하다. `FxRate` 모델을 정의하던 `DB-REQ-005` 가 `ADR-002` 로 삭제돼 환율 소스는 자산군 3종 유지 여부(감사 Q2)가 정해진 뒤 정한다. `FxRate.kind` 에 `current` 를 더하는 일은 보류(`settlement_base` 가 사라져 구분할 대상이 없다)
  - 옛 Acceptance Criteria: `CoachConversation`·`CoachMessage` · `@@index([conversationId, createdAt DESC])` · `status` 에 `streaming` 허용 · `cardPayload` `Json` 완성 객체 · `insightId` `onDelete: SetNull` · `explanationSource`·`tokenCount`·`errorCode` · 프롬프트 컬럼 0건 · `messageCount` 비정규화 · `PanelLayout` + `@@unique([userId, surface])` · `treeJson` 크기 상한 · 홈용 신규 모델 0건 · `FxRate.kind` `current`(보류, FR-33) · `npx prisma validate` · `generate` · `npm run build` 통과 · `User.alertsEnabled` · `User.firstHoldingSkippedAt` · `PortfolioTransaction` 결제일 · 환율 컬럼 0건 · 포지션 · 레이더용 신규 모델 0건 · 새 `InvestmentNotification.type` 은 `signal_update` 뿐 · 스키마에 `TaxLawConfig` · `SettlementCalendar` · `CounterfactualSnapshot` 참조 0건
  - 의존(옛): 선행 `DB-REQ-017`(`InvestmentInsight` 확장) · `DB-REQ-001` · F004 DB REQ(`defaultMode` · `notificationLevel` 컬럼, B16). 짝 `DB-REQ-022`(불변식) · `023`(마이그레이션) · `024`(성능). 소비 `SRV-REQ-028`~`031`(F006 서버)
  - 열린 질문(옛): 대화 보존 기간 — 무한히 쌓이면 프롬프트 컨텍스트 비용과 모바일 메모리 문제, 아카이브 정책 필요(FR-11). `cardPayload` 를 `InvestmentInsight` 에서 조회하지 않고 메시지에 복사하는 이유는 대화가 그 시점의 카드를 보여줘야 해서다(중복 저장). `PanelLayout` 을 서버에 둘지 브라우저 `localStorage` 에 둘지 — 기기 간 동기화가 필요하면 서버, PC 한 대면 로컬이 충분해 Should. `title` 생성을 LLM 으로 할지 첫 메시지 앞부분을 쓸지. 환율 모델(FR-32 · 33) — 자산군 3종을 유지하면 `FxRate` 를 세금 기준 없이 새로 정의. `alertsEnabled` 와 F004 `notificationLevel` 이 겹치는지. 리스크 레이더 뉴스 리스크 축이 `NewsArticle.sentiment` 에 기대는데 채움률이 낮으면 축별 `null` 허용이 필요할 수 있다
- **2026-11-19**: 파일만 걸침 — `PrismaCoachConversationStore` 에 보관 한도 두 메서드(`DB-REQ-022` FR-85). 스키마 변경 0. `feat/f006-coach-chat-history`
- **2026-11-19**: 정리 — 남은 FR 대조(루트 `WEB-perf-req-close-slice.md`). 홈 · 3탭 · 알림 · 온보딩 · 설정 FR 에 대체 근거, 남은 것은 LLM 경로 · 앱 · FR-11 아카이브. in-progress 유지
- **2026-11-19**: **FR-20~24 구현**(`feat/f006-pc-panel-grid`) — `panel_layouts`(`20261119100000_panel_layout`, 로컬 DB 적용). 정정: `User` 관계 없음 · CHECK 둘(서피스 · 크기 32KB 뒷문) · 등급 주석 · 계정 삭제 목록
- **2026-11-18**: **F006 대화 2단계**(`feat/f006-coach-conversation-s2`) — FR-4 · 5: `card_payload` JSONB · `insight_id` FK `ON DELETE SET NULL` + 인덱스 · 질문 줄엔 카드 0(CHECK). 마이그레이션 `20261118400000_coach_message_card`(추가만, 로컬 DB 적용 끝). 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` 2단계
- **2026-11-18**: **대화 표 둘 생김** — 마이그레이션 `20261118300000_coach_conversation`(`coach_conversations` · `coach_messages`, CHECK 셋 · 역순 인덱스 · 등급 주석 record). FR-1 · 2 · 6 · 8 · 10. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: ADR-002 머리 배너. 개정: 홈 5블록 → 3블록(D6), FR-32(`FxRate` 전제 제거) · FR-33 보류 · FR-41 · 알림 1종(D5). 추가: FR-42~43(알림 타입 · 중복), FR-50~58(포지션 신규 모델 없음 B13 · 거래일 수정 B14 · `User.alertsEnabled` D9 · `User.firstHoldingSkippedAt` B12 · 레이더 설정값 · F004 컬럼 소유). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
