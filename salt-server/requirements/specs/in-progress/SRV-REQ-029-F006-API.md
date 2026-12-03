---
id: SRV-REQ-029
feature: F006
area: srv
kind: API
title: "코치 > F006 코치 대화 · 포지션 REST/SSE API 정의"
priority: critical
labels: [API 정의, API 연동, 코치, api, rest, sse, streaming, conversation, home]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F006 의 서버 API 를 정의한다 — 코치 대화(REST + SSE), 패널 배치, `portfolio` 포지션 · 거래 미리보기, 알림 목록 · 설정. 소비처는 `BFF-REQ-029`(F006 UPSTREAM)다.

대화는 2단계다. `POST` 로 메시지를 만들고 `GET` 으로 SSE 를 연다. 그래야 다시 연결하기가 단순해진다. 홈 · 온보딩 계약은 다른 문서로 옮겨 갔다(Changelog 2026-12-03).

## API Specs

### 대화

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| POST | `/api/coach/messages` | Y | `{ conversationId?, content }` | `201 { messageId, conversationId }` |
| GET | `/api/coach/messages/:messageId/stream` | Y | `Last-Event-ID?` | SSE |
| GET | `/api/coach/conversations` | Y | `?limit&cursor` | `{ items[], nextCursor }` |
| GET | `/api/coach/conversations/:id/messages` | Y | `?limit&cursor` | `{ items[], nextCursor, keep: { questions, days } }` (역순) |
| DELETE | `/api/coach/conversations/:id` | Y | — | `204` (사용자 요청 시에만) |
| GET | `/api/coach/briefing` | Y | — | 브리핑(저장 0) |

- 메시지 목록 항목에는 `card` 가 있다. 커서는 UUID 만 받고 아니면 400 이다.
- 답 스트림은 BFF 헤더 `X-Salt-Weekly-Plan`(JSON 한 줄 · 엄격 Zod · 2,000자 상한)을 읽는다. 틀리면 null 로 본다(500 은 0건).

### 패널 배치

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| GET/PUT | `/api/coach/panel-layout` | Y | `?surface=pc` / `{ surface, tree }` | `{ surface, tree, updatedAt }`(없으면 `tree: null`) / `204` |

### SSE 이벤트

```
event: message.start   data: { "messageId": "...", "conversationId": "...", "createdAt": "..." }
event: message.delta   data: { "text": "부분 문자열" }
event: message.card    data: { ...CardPayload }          ← 완성 객체 1회
event: message.done    data: { "messageId": "...", "tokenCount": 123, "explanationSource": "llm" }
event: message.error   data: { "code": "LLM_TIMEOUT", "fallbackText": "..." }
event: ping            data: {}
```

### 포지션 (`/api/portfolio`)

| Method | Path | 상태 | Request | Response |
|---|---|---|---|---|
| GET | `/api/portfolio/position` | 신규 | — | `PositionOverview` (Hero + 보유 목록) |
| GET | `/api/portfolio/performance` | 확장 | `?range=1d\|7d\|30d\|90d\|1y\|all` | `{ points[], worstObservedReturn: { pct, peakAt, troughAt } \| null }` |
| GET | `/api/portfolio/risk` | 신규 | — | `RiskRadar` |
| GET | `/api/portfolio/transactions` | 기존 | `?page&limit&symbol` | 목록 |
| POST | `/api/portfolio/transactions` | 기존 | `{ symbol, assetType, transactionType, quantity, price, fee?, note?, transactionDate }` | `201` |
| POST | `/api/portfolio/transactions/preview` | 신규 | 생성 본문 또는 `{ transactionId, ...변경 }` | `TransactionPreview` |
| PATCH | `/api/portfolio/transactions/:id` | 확장 | `{ quantity?, price?, fee?, note?, transactionDate? }` | `200` |
| DELETE | `/api/portfolio/transactions/:id` | 기존 | — | `200` |

```ts
type PositionOverview = {
  asOf: string;
  hero: { totalValueKrw: number; pnlKrw: number; pnlPct: number; principalKrw: number;
          holdingCount: number; maxWeight: { symbol: string; pct: number } | null; return30dPct: number | null };
  holdings: Array<{ symbol: string; assetType: string; weightPct: number; valueKrw: number; pnlPct: number; avgPrice: number; quantity: number }>;
};
type RiskRadar = {
  asOf: string;
  axes: Array<{ key: 'concentration' | 'volatility' | 'drawdown' | 'newsRisk';
                value: number | null; limit: number; breached: boolean; reasonCode: string | null }>;  // 정확히 4개
};
type TransactionPreview = {
  symbol: string;
  before: { quantity: number; avgPrice: number | null };
  after:  { quantity: number; avgPrice: number | null };
  totalCostKrw: number;
};
type CardPayload = {
  renderable: boolean;
  blockedReason: string | null;
  action: string; symbol: string; assetType: string; score: number; scoreNote: string;
  reasons: Array<{ type: string; message: string }>;
  signalTrackRecord: { signalType: string; sample: number; winRate: number; avgReturn: number; worstObservedReturn: number; lowSample: boolean } | null;
  failureCases: Array<{ date: string; event: string; outcome: string }>;
  insightId: string;
};
```

### 알림 (`/api/investment-notifications`)

| Method | Path | 상태 | 비고 |
|---|---|---|---|
| GET | `/api/investment-notifications` | 기존 → 좁힘 | `signal_update` 만. `?cursor&limit` |
| PATCH | `/api/investment-notifications/:id/read` | 기존 | 본인 것만. 남의 id 는 404 |
| PATCH | `/api/investment-notifications/read-all` | 기존 → 좁힘 | `signal_update` 만 |
| GET | `/api/investment-notifications/unread-count` | 기존 → 좁힘 | `{ count }` |
| GET/PATCH | `/api/investment-notifications/preferences` | 신규 | `{ alertsEnabled: boolean }` |

## API Integration

### 1. 스트림 규칙

| 항목 | 내용 |
|---|---|
| 2단계 방식 (FR-1) | POST → GET stream. 다시 연결해도 같은 `messageId` 로 붙으므로 멱등이 단순하다 |
| POST 응답 (FR-2) | 즉시 201 을 돌려준다. LLM 을 기다리지 않는다 |
| 이어받기 (FR-3) | `GET stream` 이 `Last-Event-ID` 를 받으면 그 이후 델타부터 보낸다 |
| 완료된 메시지 (FR-4) | 이미 `complete` 인 메시지에 붙으면 전문을 한 번에 보내고 `done` 으로 닫는다 |
| 카드 (FR-5) | 카드는 `message.card` 단일 이벤트다. `delta` 로 흘리지 않는다 — 게이트가 부분 상태에서 판정되면 안 된다. 이벤트 id 는 문장 수라, 마지막 문장까지 받고 끊긴 재연결도 카드를 받는다 |
| 오류 (FR-6) | `message.error` 에 `fallbackText`(규칙 기반 문장)를 함께 보낸다. 화면이 빈 채로 남지 않는다 |
| `ping` (FR-7) | 15초 주기로 보낸다. 서버에는 없고(답이 곧 끝난다) BFF 가 15초 주기로 보낸다 |
| 헤더 (FR-8) | `Content-Type: text/event-stream` · `Cache-Control: no-cache` · `X-Accel-Buffering: no`. 압축을 끈다 |
| 연결 종료 (FR-9) | 클라이언트 연결 종료(`req.on('close')`)를 감지한다. 끊을 LLM 이 없어 스트림 자리를 놓는다(`release`) |
| 동시 스트림 (FR-10) | 동시 스트림 상한을 둔다. 넘으면 429 |
| 시간 제한 (FR-11) | 대화당 최대 60초. 넘으면 `message.error` + 스트림 종료 |

### 2. 목록 · 삭제 · 배치 규약

| 항목 | 내용 |
|---|---|
| 목록 (FR-28) | 메시지 목록은 역순 커서 페이징이다 |
| 삭제 (FR-29) | `DELETE /conversations/:id` 는 사용자 요청 때만. 자동 삭제 경로가 없다 |
| 배치 크기 (FR-30) | `PUT /panel-layout` 은 `treeJson` 크기 상한 16KB(압축 JSON 바이트 기준 `PANEL_LAYOUT_MAX_BYTES`). 넘으면 413. 본문 100kb 를 넘는 것도 413, 객체가 아니면 400, 분당 60 |
| 문서 (FR-32) | Swagger 에 SSE 이벤트 계약을 적는다 |
| 보관 한도 (FR-49) | 메시지 목록 응답에 `keep: { questions, days }`(보관 한도 — 화면 문구의 숫자는 서버 한 곳). 커서는 UUID 만(아니면 400) |

### 3. 포지션 · 알림 규약

| 항목 | 내용 |
|---|---|
| 1년 구간 (FR-40) | `PerformanceRange` 에 `1y` 를 추가만 한다. 기존 값 응답이 바뀌지 않는다(`worstObservedReturn` 필드 추가는 하위 호환) |
| 레이더 축 (FR-41) | `RiskRadar.axes` 는 정확히 4개, 순서 고정. `value: null` 이면 `reasonCode` 가 있다 |
| 과매도 (FR-42) | 미리보기 · 생성 · 수정 · 삭제의 과매도는 422 `INSUFFICIENT_QUANTITY` |
| 새 값 (FR-43) | 거래 쓰기 응답 뒤 `overview` · `risk` 조회가 새 값을 준다(캐시 0건) |
| 금액 (FR-44) | 금액 필드는 전부 서버 계산 숫자다. 예상 수익 · 목표가 필드는 0건 |
| 알림 항목 (FR-45) | `{ id, messageCode, params, target: 'coach' \| 'home.weekly-plan', isRead, createdAt }`. 완성 문장 0건 |
| 알림 문장 (FR-24) | 알림은 `messageCode` + `params` 다. 완성 문장 0건 |
| 알림 생성 (FR-46) | 알림 생성 · 조건 알림 생성 경로(POST)를 열지 않는다(B19) |
| 문서 (FR-48) | Swagger 에 신규 · 확장 경로를 적는다 |
| 답 링크 · 빈 재료 | 답 링크 종류에 `plan`(밴드 적립 화면), 빈 재료에 `weekly_plan` 이 있다 |

### 4. 연관 문서

| 항목 | 내용 |
|---|---|
| 선행 | `SRV-REQ-028`(도메인) · `DB-REQ-021`~`024` |
| 소비 | `BFF-REQ-029`(F006 UPSTREAM) |
| 규칙 | `ddd-presentation.md` §6(스트리밍) · `bff/.claude/rules/streaming-sse.md` |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 정정: 포지션 경로 `/api/portfolio/overview` → `/api/portfolio/position`(실제 라우트 `portfolio.routes.ts` 기준, `SRV-REQ-028` 과 같게)
  - 옮긴 것: 머리 블록 셋(2026-09-21 개정 · 2026-11-06 정정 · 2026-11-19 정리), 대체 · 은퇴된 홈 · 온보딩 계약, Acceptance Criteria, Open Questions, `정리 2026-11-19` 표를 이 Changelog 로
  - 2026-09-21 개정(`ADR-002`): 홈 블록 엔드포인트는 3개(`total-asset` · `weekly-plan` · `coach`), `HomeBriefingResult` 에서 `taxDeadline` · `invoice` · `holdingsPreview` · `alerts[]` 를 뺐다. 포지션 · 거래 미리보기 · 알림 · 온보딩 건너뛰기 · 알림 설정 계약을 추가(§2026-09-21 엔드포인트). 근거: 스토리보드 갭 감사 D5 · D6 · D9 · B12 · B13 · B14
  - 2026-11-06 정정(서버 S3a, 루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`): 온보딩 3스텝(초대 → 첫 보유 기록/계좌 → 적립 · 목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 은퇴했다. 온보딩은 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝(`FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4)
  - 2026-11-19 정리: 남은 FR 은 LLM 경로(A/B 를 먼저 거쳐야 켠다)와 앱(RN) 몫뿐. 대조 표 제목은 `## 정리 2026-11-19`(`WEB-perf-req-close-slice.md`)
  - 표기 보충: 홈 블록 경로 `/api/home/blocks/:block` · 온보딩 건너뛰기 `/api/onboarding/steps/first_holding/skip` · 패널 배치 옛 경로 `/api/panel-layout`(2026-11-19 정정 — 컨텍스트 이름이 경로라 `/api/coach/panel-layout`). 수용 기준에는 `POST /api/coach/messages` 즉시 201 · `GET /stream` SSE 델타가 있었다. `homebriefing` 조합 컨텍스트가 `GET /api/home` 을 냈다. 정리 근거 문서 `requirements/specs/done/WEB-perf-req-close-slice.md`
  - 대조 표: 홈 3블록은 F015 홈 요약 카드(`FE-REQ-055` FR-2), 3탭 IA 는 만들지 않음(`FE-REQ-069` · 앱 하단 탭은 `FE-REQ-054`), 알림은 Kotlin `notification`(`SRV-REQ-048` FR-5), 온보딩 3스텝은 은퇴(S3a), 설정 한 화면은 도메인 zone 으로 흩어졌다 — ① 월 적립액 · ② 배분 · 밴드 읽기 전용은 `/plan`(`features/edit-plan-settings`, `FE-REQ-022` G절 · `FE-REQ-023` E절) · ③ 코치는 `/coach/settings` · ④ 알림 켜기/끄기는 셸 `/settings` 도메인별(`features/toggle-alerts`, `FE-REQ-055` · `BFF-REQ-046` FR-8) · ⑤ 보유 기록 관리는 `/portfolio` 하단 링크(`FE-REQ-030` FR-109)
    - FR-9: 남음(LLM) — 끊을 LLM 이 없다, 연결 종료는 스트림 자리 해제(`release`)
    - FR-20~27 · 31: 대체 — 홈 F015, 서버 `/api/home` 없음
  - 본문에서 뺀 홈 계약: `GET /api/home`(`HomeBriefingResult` 3블록) · `GET /api/home/blocks/:block`(`total-asset` · `weekly-plan` · `coach`, 그 외 404 — `tax-deadline` · `invoice` 삭제, ADR-002). `HomeBriefingResult` 필드: `asOf` · `onboarding`(`nextStep` `invite` | `first_holding` | `set_plan`, 2026-09-21 `link_account` → `first_holding`, 정정 2026-11-06 은퇴 `BFF-REQ-046` FR-6) · `degradedBlocks` · `totalAsset`(`totalKrw` · `changeKrw` · `changePct` · `changeWindow: '1d'` · `byAssetClass` · `fxRateUsed` · `fxBasisCode: 'current_rate' | null` · `status`) · `weeklyPlan`(`weekOf` · `totalKrw` · `items`) · `coach`(`action` · `symbol` · `score` · `renderable` · `blockedReason` · `scoreNote` · `status`) · `unreadAlertCount`(헤더 벨 배지) · `disclaimer`
  - 본문에서 뺀 홈 규약: FR-20 금액 블록 실패 `null`(`0` 금지) · FR-21 비원화 환산이면 `fxBasisCode: 'current_rate'`, 전부 원화면 `null`(2026-09-21 세금 기준 비교 삭제) · FR-22 AI 추천 블록 `renderable` · `blockedReason` · FR-23 `disclaimer` · FR-25 `holdingsPreview` 상위 5개 → 삭제(2026-09-21, D6 — 홈에 보유 목록 없음, 대신 `unreadAlertCount`) · FR-26 블록별 엔드포인트(웹 스트리밍이 소비) · FR-27 블록별 응답이 집계 응답과 동일 · FR-31 홈 `Cache-Control: no-store`
  - 본문에서 뺀 온보딩 계약: `GET /api/onboarding/status`(단계 키 `invite` · `first_holding` · `set_plan`) · `POST /api/onboarding/steps/first_holding/skip`(`204` · 멱등 · 다른 단계는 400) · FR-47 온보딩 `link_account` 키를 응답에서 없앰(BREAKING — 소비처 BFF · FE `OnboardingStepKey`)
  - 수용 기준(옛 체크 목록): POST 즉시 201 + `messageId` · SSE 델타 · `Last-Event-ID` 재연결 · `complete` 전문 한 번 + `done` · `message.card` 단일(`delta` 에 카드 조각 0건) · `fallbackText` · `ping` 15초 · SSE 헤더 3종 + 압축 끔 · 연결 종료 시 LLM 취소(서버 로그) · 동시 스트림 429 · 60초 초과 `message.error` · 홈 금액 블록 실패 `null`(`0` 0건) · `fxBasisCode` · 홈 AI 추천 `renderable` · `blockedReason` · `disclaimer` · 알림 `messageCode` + `params` · 홈 응답에 `taxDeadline` · `invoice` · `holdingsPreview` · `alerts[]` 0건 + `unreadAlertCount` · 블록 엔드포인트 3개(`tax-deadline` · `invoice` 404) · 역순 커서 · 자동 삭제 0건 · `treeJson` 16KB 초과 413 · 홈 `Cache-Control: no-store` · Swagger SSE 계약 · `/api/portfolio/overview` · `/risk` · `/transactions/preview` · `performance?range=1y` + MDD(기존 `range` 스냅샷 유지) · 레이더 4축 · 422 `INSUFFICIENT_QUANTITY` · PATCH `transactionDate` · 알림 `signal_update` 만 · 알림 생성 POST 0건 · `preferences` GET/PATCH
  - 열린 질문(당시): 2단계(POST → GET) vs 1단계(POST 응답이 SSE) — 2단계가 기본안, 첫 토큰 1s 예산 측정 필요(`BFF-REQ-006` Open Question) · 블록 엔드포인트 3개가 인증을 3번 거침(사용자 ≤10명이면 무시 가능, 측정 필요) · SSE 동시 스트림 상한(사용자 ≤10명 × 1 = 10이면 넉넉히 20) · `overview` 를 기존 `/holdings` · `/stats` 확장으로 할지 신규로 할지(신규가 기본안, F000 화면 보호) · 알림 목록을 `page` 에서 `cursor` 로 바꾸는 것이 기존 소비처를 깨는지 확인 필요
- **2026-11-26**: S4a(2026-11-26) — 답 스트림 `GET /api/coach/messages/:id/stream` 이 BFF 헤더 `X-Salt-Weekly-Plan`(JSON 한 줄 · 엄격 Zod · 2,000자 상한)을 읽는다. 틀리면 null(500 0). 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-19**: FR-49 신설 — 메시지 목록 `keep` · 커서 400(Swagger 갱신). `feat/f006-coach-chat-history`
- **2026-11-19**: 답 링크 종류에 `plan`(밴드 적립 화면) · 빈 재료에 `weekly_plan` 더함(`feat/f006-coach-chat-redesign`) — Swagger 설명 갱신. 경로 · 모양 그대로
- **2026-11-19**: 정리 — 남은 FR 대조(루트 `WEB-perf-req-close-slice.md`). 홈 · 3탭 · 알림 · 온보딩 · 설정 FR 에 대체 근거, 남은 것은 LLM 경로 · 앱. in-progress 유지
- **2026-11-19**: **패널 배치 구현**(`feat/f006-pc-panel-grid`) — GET · PUT `/api/coach/panel-layout`(정정 — 컨텍스트 경로) · FR-30 16KB 413 · Swagger. 같은 원인 — body-parser 오류(본문 너무 큼 · 깨진 JSON)가 500 → 413 · 400(`errorMiddleware`)
- **2026-11-18**: **F006 대화 2단계**(`feat/f006-coach-conversation-s2`) — FR-5 `message.card` 완성 객체 한 번(이벤트 id = 문장 수 — 마지막 문장까지 받고 끊긴 재연결도 카드를 받는다) · 메시지 목록에 `card` · 새 경로 `GET /api/coach/briefing`(저장 0). 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` 2단계
- **2026-11-18**: **F006 대화 경로 다섯 구현** — POST `/api/coach/messages` · GET `/messages/:id/stream` · 목록 둘 · DELETE. SSE FR-1~11(ping 은 답이 곧 끝나 서버엔 없고 BFF 15초) · FR-28 · 29 · 32. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-10-28**: **알림 목록 항목이 FR-24 · 45 모양에 가까워졌다**(F000 `3320883`). 지금 서버 항목 `{ id, kind, symbol, messageCode, params, isRead, createdAt }` — FR-45 와 다른 것: `target` 없음 · `kind` · `symbol` 추가 · `?cursor&limit` 대신 `?page&size`(상한 50). F006 이 커서 · `target` 을 붙인다
- **2026-09-21**: ADR-002 머리 배너. 개정: 홈 블록 엔드포인트 3개 · `HomeBriefingResult`(세금 · 청구서 · 보유 미리보기 · 알림 목록 삭제, `unreadAlertCount` 추가, `fxBasisCode` nullable) · FR-25 · 온보딩 `nextStep`. 추가: 포지션 계약(`overview` · `performance` `1y`+MDD · `risk` · `transactions/preview` · PATCH 거래일) · 알림 좁힘 + `preferences` · 온보딩 건너뛰기 · FR-40~48. **BREAKING**: 온보딩 `link_account` 키 삭제. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
