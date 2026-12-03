---
id: FE-REQ-032
feature: F006
area: fe
kind: API
title: "투자 > 코치 대화 · 포지션 · 알림 API 정의 · 연동 (SSE · 조회 · 거래 · 알림)"
priority: critical
labels: [API 정의, API 연동, 투자, fe, api, fsd, sse, rsc, streaming]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화 · 포지션 · 거래 · 알림 화면이 부르는 BFF 엔드포인트와 그 호출 방식(서버 컴포넌트 조회 · 클라이언트 쿼리 · mutation · SSE)을 정의한다.

대화는 클라이언트가 SSE 를 구독하고, 포지션 · 알림의 첫 화면은 서버 컴포넌트가 조회한다. 거래 쓰기는 재시도 0 · 성공 뒤 관련 쿼리 무효화, 서버 에러 원문은 화면에 노출하지 않는다.

## API Specs

### 알림 안 읽은 수

- 헤더 벨 배지(클라이언트 쿼리)

`GET /api/app/alerts/unread-count`

### 알림 목록 · 읽음

- 알림 화면 — 서버 컴포넌트 + mutation

`GET /api/app/alerts` · `PATCH /api/app/alerts/:id/read` · `PATCH /api/app/alerts/read-all`

### 포지션

- 포지션 화면 — 서버 컴포넌트(섹션별 경계) + 기간은 클라이언트 쿼리

`GET /api/app/portfolio` · `GET /api/app/portfolio/performance?range`

### 거래

- 조회 + mutation. 미리보기는 쓰기가 아니라 조회

`GET /api/app/portfolio/transactions` · `POST /api/app/portfolio/transactions` · `POST /api/app/portfolio/transactions/preview` · `PATCH /api/app/portfolio/transactions/:id` · `DELETE /api/app/portfolio/transactions/:id`

| 코드 | 경우 |
|---|---|
| `INSUFFICIENT_QUANTITY` | 과매도 |
| `VALIDATION` | 입력 검증 실패 |

### 설정

- 서버 컴포넌트 + 그룹별 쓰기

`GET /api/app/settings`

### 코치 대화

- 대화 목록 · 메시지 · 전송 · 구독 · 삭제

| 요소 | 호출 | 방식 |
|---|---|---|
| 대화 목록 | `GET /api/app/coach/conversations` | 서버 컴포넌트 |
| 메시지 목록 | `GET /api/app/coach/conversations/:id/messages` | 서버 컴포넌트 + 클라이언트 페이징 |
| 메시지 전송 | `POST /api/app/coach/messages` | mutation |
| SSE 구독 | `GET /api/app/coach/messages/:id/stream` | 클라이언트 스트림 |
| 대화 삭제 | `DELETE /api/app/coach/conversations/:id` | mutation |

### 패널 배치

- PC 오른쪽 고정 칸 배치

`GET /api/app/coach/panel-layout` · `PUT /api/app/coach/panel-layout`

| 코드 | 경우 |
|---|---|
| 413 | 배치가 16KB 초과 |

### 스트림 이벤트

| 이벤트 | 내용 |
|---|---|
| `delta` | `{ type: 'delta'; text }` |
| `card` | `{ type: 'card'; card }` — `CardViewModel` 은 F004 의 `recommendation` 과 같은 타입 |
| `done` | `{ type: 'done'; ... }` |
| `error` | `{ type: 'error'; code; fallbackText }` |

### 공통 Error

| 코드 | 경우 |
|---|---|
| 429 | 동시 스트림 초과 |
| 401 | 토큰 만료 |

## API Integration

### 1. 요청 조건

| 항목 | 규칙 |
|---|---|
| 토큰 (FR-3) | 클라이언트로 내리지 않는다 |
| 스트림 구독 (FR-10) | 클라이언트 컴포넌트에서만. 서버 컴포넌트에서 스트림을 열지 않는다 |
| 인증 (FR-11) | `EventSource` 는 헤더를 붙일 수 없으므로 ① 쿠키 ② `fetch` + `ReadableStream` 직접 구현 중 확정한다 |
| `POST /messages` (FR-12 · 13) | mutation, 재시도 0회(재시도하면 메시지가 두 개 생긴다). 201 응답의 `messageId` 로 스트림을 연다 |
| 거래 쓰기 (FR-62) | `POST` · `PATCH` · `DELETE` 는 mutation, 재시도 0회. 성공 후 `['portfolio']` · `['performance']` · `['transactions']` · 홈 총자산 태그를 무효화(`revalidateTag` 포함) |
| 미리보기 (FR-61) | `useMutation` 이 아니라 요청 취소 가능한 조회(`AbortController`) |
| 포지션 (FR-60) | 첫 화면은 서버 컴포넌트가 `GET /api/app/portfolio` 와 기본 기간(`1m`) 성과를 병렬 조회. 기간 변경은 클라이언트 `useQuery(['performance', range])` |
| 알림 (FR-64) | 첫 쪽은 서버 컴포넌트, 이후는 `useInfiniteQuery`. 읽음 · 모두 읽음은 mutation + 낙관적 반영(`FE-REQ-031` FR-100) |
| 안 읽은 수 (FR-65) | `useQuery(['alerts','unread'])`, `staleTime: 0`, 폴링 0. 읽음 mutation 성공 시 무효화 |
| 패널 저장 (FR-30 · 31 · 33) | 조회는 서버 컴포넌트, 저장은 mutation. 1초 디바운스, 재시도 0회 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| 스트림 `message.error` (FR-40) | `fallbackText` 렌더 + 배지. 오류 화면 0 |
| 거래 에러 코드 (FR-63) | `INSUFFICIENT_QUANTITY` · `VALIDATION` 을 `shared/i18n` 으로 매핑한다. 서버 원문 0 |
| HTTP 에러 (FR-44 · 45) | 문구 매핑은 `shared/i18n`. 서버 에러 원문을 화면에 노출하지 않는다 |
| 홈 금액 (FR-54) | 뷰모델 금액은 `number \| null` 이다. `null` 을 무시하면 컴파일 경고 |

### 3. 조회 동작

| 항목 | 동작 |
|---|---|
| 메시지 첫 쪽 (FR-20) | 서버 컴포넌트가 조회한다 |
| 추가 쪽 (FR-21 · 22) | 위로 스크롤 시 클라이언트 `useInfiniteQuery`(쪽마다 역순 → 뒤집어 오래된 것이 위). 커서 기반, offset 0 |
| 이어받기 (FR-23) | 서버 컴포넌트가 준 첫 쪽을 `HydrationBoundary` 로 이어받는다 |
| 재연결 (FR-14 ~ 16) | 언마운트 · 취소 시 스트림을 닫는다. 재연결은 브라우저가 자동으로 하고(직접 구현이면 백오프), 3회 실패 시 끊고 `다시 받기` 버튼 |
| 완료 뒤 (FR-17) | 메시지 목록 쿼리를 무효화하거나 로컬 상태에 반영한다 |

### 4. Empty / Error

| 상태 | 처리 |
|---|---|
| 패널 저장 실패 (FR-32) | 사용자에게 알리지 않는다. 기본 배치로 동작한다 |
| 413 (FR-34) | 저장을 포기하고 개발 로그에 남긴다 |
| `429` (FR-41) | `잠시 후 다시 시도하세요` |
| `401` (FR-42) | refresh → 실패 시 로그인 |
| 블록 실패 (FR-43) | error boundary 가 잡는다 |

### 5. 타입 (FR-50 ~ FR-55 · FR-68 · 69)

| 항목 | 규칙 |
|---|---|
| 공유 (FR-50) | 뷰모델 · SSE 이벤트 타입을 `packages/core` 에서 공유한다 |
| 이벤트 (FR-51) | discriminated union(위 스트림 이벤트) |
| 카드 (FR-52) | `CardViewModel` 은 F004 `recommendation` 과 같은 타입 — `CoachCard` = `ReportRecommendation` + `generatedAt`(`@repo/core/coach`) |
| 게이트 (FR-53) | discriminated union 으로 강제(`FE-REQ-028` FR-71 과 동일) |
| `any` (FR-55) | 0 |
| 신규 뷰모델 (FR-68) | `PositionViewModel` · `PerformanceViewModel` · `TransactionInput` · `TransactionPreviewViewModel` · `AlertViewModel`(`@repo/core/alerts`) · `SettingsViewModel` 을 `packages/core` 에서 가져온다 |
| 레이더 (FR-69) | `risk.axes` 를 길이 4 튜플 타입으로 좁힌다 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: 대화 API 층 — 목록 읽기 `entities/coach` `useCoachConversationHistory` · 묻기 mutation `features/ask-coach` · 429 문구 · 완료 뒤 캐시 낡음 표시(FR-10 · 12~17 · 40 · 41 · 50) · 알림 첫 쪽 `pages/alerts/api/serverAlerts.ts`. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` · `F006-alerts-screen-slice.md`
  - 은퇴 · 대체(2026-11-19 정리, 루트 `requirements/specs/done/WEB-perf-req-close-slice.md`): FR-1~6 홈 블록 조회 `GET /api/app/home/blocks/total-asset` · `.../weekly-plan` · `.../coach`(F015 홈 요약 카드 `FE-REQ-055` FR-2 — 카드 응답 하나) · FR-66 설정 조립(`GET /api/app/settings` 는 도메인 zone 으로 흩어짐 — ① 월 적립액 · ② 배분 · 밴드 읽기 전용은 `/plan` `features/edit-plan-settings` `FE-REQ-022` G절 · `FE-REQ-023` E절 · ③ `/coach/settings` · ④ 알림 켜기/끄기는 셸 `/settings` `features/toggle-alerts` `FE-REQ-055` · `BFF-REQ-046` FR-8 · ⑤ `/portfolio` 하단 링크 `FE-REQ-030` FR-109) · FR-67 온보딩 건너뛰기 `POST /api/app/onboarding/steps/first-holding/skip` · FR-4 온보딩 상태 `GET /api/app/onboarding/status`(S3a 은퇴 — `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4, 알림은 Kotlin `notification` `SRV-REQ-048` FR-5, 3탭 없음 `FE-REQ-069` · `FE-REQ-054`)
  - 정정 이력: 패널 배치 `GET/PUT /api/app/panel-layout` → `/api/app/coach/panel-layout`(`FE-REQ-030` 참조) · FR-68 `OnboardingStepKey` `'invite' | 'first_holding' | 'set_plan'`(**BREAKING**) · `link_account` 은퇴 — 옛 온보딩 3스텝 · `/api/onboarding/status` · 단계 키 `first_holding` · `set_plan`(루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`) · FR-62 거래 기록 추가는 `FE-REQ-039` 가 구현 · FR-11 · 15 `EventSource` · 인증 방식은 레포 선례(POST fetch 스트림 + Bearer)를 보고 재검토(2026-10-29 전수 조사) · FR-6 `FE-REQ-008` FR-31 측정 게이트(블록별 호출이 서버 부하를 3배로 만들면 집계 1콜로 되돌림)
  - 배경: 의존 — 선행 `BFF-REQ-028`(계약) · `FE-REQ-008`(RSC) · `FE-REQ-028`(F004 타입). 규칙 `api-convention.md` · `streaming-ssr.md`
  - 배경: Open Questions — `EventSource` 인증(FR-11, 쿠키 전환 `FE-REQ-008` 선행) · 블록별 호출 5회가 서버 부하 5배인지(`BFF-REQ-030`) · `HydrationBoundary` 로 첫 쪽을 이어받을지 · 거래 쓰기 후 홈 총자산 갱신 `revalidateTag` 로 충분한지(홈 `no-store`)
  - 식별자 보존(옛 표기): FR-13 · FR-15 · FR-16 · FR-22 · FR-33 · FR-45 · `PATCH .../:id/read` · `.../read-all` · `GET/POST /api/app/portfolio/transactions` · `POST .../preview` · `PATCH/DELETE .../:id` · `POST/PATCH/DELETE` · `/performance?range` · 설정 쓰기 소유자 경로 F003 적립 · F004 코치 · `/settings/alerts`(D9 · B16) · `BlockBoundary`(FR-5 블록 실패 error boundary) · `await` 연쇄 0(FR-2 병렬) · `number | null` · `OnboardingStepKey` `'invite' | 'first_holding' | ~~'set_plan'` · 이벤트 union `{ type: 'delta'; text } | { type: 'card'; card } | { type: 'done'; ... } | { type: 'error'; code; fallbackText }` · `/api/app/onboarding/status` · `FEATURE-015` FR-1 · ADR-002 003
  - 메모: 옛 호출 배치 — 홈 세금 · 청구서(삭제 2026-09-21 ADR-002) · 홈 알림 목록 삭제(D6) · `tax-deadline` · `invoice` · FR-54 · 레이더 · 마지막 정리 절 `## 정리 2026-11-19`
- **2026-11-19**: 정리 — 남은 FR 대조(루트 `WEB-perf-req-close-slice.md`). 홈 · 3탭 · 알림 · 온보딩 · 설정 FR 에 대체 근거, 남은 것은 LLM 경로 · 앱. in-progress 유지
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — FR-64 첫 쪽 서버 컴포넌트(`pages/alerts/api/serverAlerts.ts`) · 다음 쪽 `useInfiniteQuery` · FR-65 안 읽은 수 쿼리 · FR-68 `AlertViewModel` 을 `@repo/core/alerts` 에서. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: **F006 대화 2단계**(`feat/f006-coach-conversation-s2`) — FR-21 `useInfiniteQuery`(쪽마다 역순 → 뒤집어 오래된 것이 위) · FR-51 `card` 이벤트 · FR-52 `CoachCard` = `ReportRecommendation` + `generatedAt`(`@repo/core/coach`). 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` 2단계
- **2026-11-18**: **대화 API 층** — 목록 읽기 `entities/coach` `useCoachConversationHistory` · 묻기 mutation `features/ask-coach` · 429 문구 · 완료 뒤 캐시 낡음 표시. FR-10 · 12~17 · 40 · 41 · 50. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: ADR-002 머리 배너. 개정: 호출 배치 표(세금 · 청구서 · 홈 알림 삭제), FR-1 · FR-6(3블록). 추가: §G FR-60~69(포지션 B13 · 거래 · 미리보기 B14 · 알림 D5 · 설정 D9 · B16 · 온보딩 B12, **BREAKING** `OnboardingStepKey`). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
