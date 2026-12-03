---
id: SRV-REQ-044
area: server
kind: ARCH
title: "플랫폼 > 도메인 이벤트 구조 정의 — 트랜잭셔널 아웃박스 · RabbitMQ · contracts/events 스키마 · 멱등 구독"
labels: [스키마 정의, 플랫폼]
priority: high
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

서비스 사이 이벤트 구조를 정의한다. 아웃박스 · 릴레이 · 멱등 구독 · 이벤트 스키마 · 데드레터가 대상이다.

서비스끼리 서로 부르지 않는다. 한 도메인의 사건이 다른 도메인에 영향을 줄 때는 이벤트, 화면이 여러 도메인을 모을 때는 BFF 병렬 호출이다.

---

## Data Definition

### 아웃박스 (FR-1)

| 항목 | 내용 |
|---|---|
| 쓰기 | 발행 서비스가 같은 트랜잭션에 `outbox` 행을 쓴다 |
| 표 | 서비스 스키마마다 `outbox` 표 |
| 릴레이 | 직접 릴레이 `OutboxRelay` — 확인(confirm) 뒤 표시 · 브로커 I/O 는 트랜잭션 밖 · 서비스마다 ShedLock |
| 브로커 | RabbitMQ |

### 구독자 멱등 (FR-2)

- `processed_event(event_id)` 로 중복을 무시한다. 재전송해도 결과가 같다.

### 이벤트 스키마 (FR-3)

| 항목 | 내용 |
|---|---|
| 위치 | 루트 `contracts/events/<service>.<Event>.json`(JSON Schema) |
| 사용 | Kotlin · BFF(TS) · Python 이 같은 파일에서 타입 생성 또는 검증 |
| Kotlin | 발행 시점 검증(`EventSchemas` — 어긋나면 업무 트랜잭션째 롤백) |
| 형식 | `pattern` 으로(검증기가 `format` 을 기본 검사하지 않음) |
| BFF · Python | 그 쪽이 첫 구독자가 될 때(`FC-REQ-024` · `025`) |

### 이벤트 목록 (FR-4)

- S0 는 `ping.PingRecorded` 하나(경로 점검용).
- 첫 이벤트 13종은 발행하는 서비스가 생기는 단계에 스키마 파일과 같이 만든다. 본문 필드는 그 서비스 REQ 가 정한다(먼저 쓰면 짐작).

| 이벤트 |
|---|
| `identity.UserDeletionRequested` · `identity.UserRegistered` |
| `household.FixedCostIncreased` · `household.LandingIssued` · `household.ExpenseRecorded` · `household.MonthClosed` |
| `savings.GoalCreated` · `savings.GoalReached` · `savings.ProjectionIssued` |
| `portfolio.TransactionRecorded` |
| `market.DailyCandleClosed` |
| `coach.JudgmentPublished` |
| `content.PolicyParamChanged` |

- 13종 목록 밖에 `coach.DecisionChanged`(14번째 — 옛 signal_update 원인)가 있다.

### 금액 (FR-5)

- 이벤트 본문에 금액이 들어갈 때는 서비스 간에만(브로커 내부). 로그 · 추적 속성에는 금액 0.

### 프로젝션 (FR-6)

- 다른 도메인 데이터를 자주 읽으면 이벤트로 자기 스키마에 읽기 전용 사본을 둔다(예: coach 의 보유 프로젝션).
- 재구성 명령은 하나.

### 즉시 조회 (FR-7)

- 즉시 답이 필요한 조회만 내부 REST(서비스 토큰) + 타임아웃 · 서킷.
- 실패하면 `degraded`.

### 데드레터 · 재시도 (FR-8)

| 항목 | 내용 |
|---|---|
| 재시도 | 리스너 재시도 3 · `default-requeue-rejected: false` |
| 데드레터 | 구독마다 `<queue>.dlq` |
| 지표 | `salt.events.dead_letters{queue}` · `salt.outbox.dead{service}`(릴레이가 10회 뒤 포기한 이벤트) — `/actuator/metrics` |
| 경보 · 수집처 | `OPS-001` |

### Kafka 전환 조건 (FR-9)

- 이벤트 재생이 필요할 때(프로젝션 전체 재구성이 DB 재조회로 안 될 때) Kafka 로 전환한다.

### 서비스 간 통신 한 줄

- 남의 값으로 계산하는 읽기 = BFF 가 원천을 읽어 계산 서비스에 사실로 준다(계산 쪽 저장 · 로그 0 · 못 읽은 원천은 unknown · 민감 값은 이벤트 대신 이 길). 규칙 `salt-server/.claude/rules/msa-services.md` §5 · `bff/.claude/rules/bff-architecture.md` §5. 첫 예 금융 팁 내 숫자.

### 계약 영향

- BFF · Python 이 같은 스키마를 읽는다 — `FC-REQ-024`(`ProjectionIssued`) · `FC-REQ-025`(`DailyCandleClosed`)

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현(FR-1): 2026-11-03 "Spring Modulith 이벤트 발행 기록 · 외부화 사용"에서 서비스 스키마마다 `outbox` 표 + 직접 릴레이로 정정. Modulith 발행 기록은 프로세스에 표 하나라, 서비스 계정 · 트랜잭션이 따로인 구조(`DB-REQ-036` FR-1)에서 업무 쓰기와 한 트랜잭션이 될 수 없다. Modulith 는 경계 검증에만
  - 구현(FR-8): 2026-11-03 "데드레터 쌓이면 운영 점검(`forecast.ops_check` 와 같은 방식)에 남김 — 첫 실제 구독(S1)과 같이"에서 지표로 정함. S0 구현은 리스너 재시도 3 · `default-requeue-rejected: false` · 구독마다 `<queue>.dlq`
  - 확인(수용 기준): 트랜잭션 롤백 시 이벤트 0(테스트 — 실 Postgres, 2026-11-03). 트랜잭션 밖 쓰기는 거부
  - 확인(수용 기준): 같은 이벤트 2회 전달 시 구독 결과 1회분(`processed_event` `ON CONFLICT DO NOTHING` 영향 행 수 — 오류 코드를 잡지 않는다)
  - 확인(수용 기준): `contracts/events` 스키마와 다른 본문 발행 시 테스트 실패(발행 자체가 거부 · 아웃박스 0)
- **2026-11-26**: S4a 파일만 걸침 — application.yml(portfolio 계정 · PLAN_* 설정). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-21**: 걸침 — 웹 푸시(`SRV-REQ-062`, `feat/f019-s4-web-push`): 플랫폼 `application.yml`(머리 주인)에 `salt.notification.push.*`(기본 꺼짐). 아웃박스 · 이벤트 변화 0
- **2026-11-12**: 서버 S3b 짝(`MONEY-S3b-identity-accounts`): 플랫폼 `application.yml`(머리 주인) — identity 설정 · 공개 경로 여섯 · 옛 HS 끝 시각. 이벤트 `identity.UserRegistered` 첫 발행(계약 파일 · 스키마 검사 · 아웃박스 같은 트랜잭션)
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): 변경 없음 — identity 는 S3a 발행 0(아웃박스 표만 · `UserRegistered` 는 S3b FR-9)
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): FR-4 새 이벤트 `coach.DecisionChanged`(14번째 — 13종 목록 밖, 옛 signal_update 원인) · **첫 Express 발행** — `coach.outbox` 는 Kotlin Flyway, 행은 Express, 릴레이는 플랫폼(svc_coach). 쓰기 시점 스키마 검증을 지나지 않아 Express 테스트가 계약 파일과 맞춘다. 첫 notification 구독 셋
- **2026-11-05**: 금융 팁 S2d 확인 2회차 — 서비스 간 통신 표에 한 줄: **남의 값으로 계산하는 읽기 = BFF 가 원천을 읽어 계산 서비스에 사실로**(계산 쪽 저장 · 로그 0 · 못 읽은 원천은 unknown · 민감 값은 이벤트 대신 이 길). 규칙 `salt-server/.claude/rules/msa-services.md` §5 · `bff/.claude/rules/bff-architecture.md` §5. 첫 예 금융 팁 내 숫자
- **2026-11-05**: 금융 팁 S2d(`MONEY-S2d-tips-my-numbers`, 루트 `requirements/specs/done/MONEY-S2d-tips-my-numbers-slice.md`) — 이 REQ 에 걸린 몫: 두 번째 서비스 간 구독 — content 가 `household.FixedCostIncreased` 를 받는다(큐 `content.household.FixedCostIncreased` · 같은 멱등 · 데드레터). 종단 테스트가 가계부 쓰기 → 릴레이 → 구독 → 신호를 실 RabbitMQ 로 확인. 아웃박스 · 계약 필드 무변경 (`1a85dd2b`)
- **2026-11-05**: 금융 팁 S2b(`MONEY-S2b-tips-quiz-diff`, 루트 `requirements/specs/done/MONEY-S2b-tips-quiz-diff-slice.md`) — 이 REQ 에 걸린 몫: 플랫폼 공개 경로 표(`application.yml` `salt.auth.public-paths`)에 `/api/content/tips/*/quiz`(로그인 없는 채점). 이벤트 · 아웃박스 무변경(`d2d662d4`)
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: 새 계약 `content.PolicyParamChanged`(원문 동기화 때 줄마다) · **첫 서비스 간 구독** — content 가 `savings.GoalCreated` · `GoalReached` 를 받는다(큐 `content.<event>` · 데드레터 · `processed_event` 멱등). 종단 테스트가 저축 쓰기 → 릴레이 → 구독 → 신호를 실 RabbitMQ 로 확인
- **2026-11-05**: 가계부 S1f — `household.ExpenseRecorded` 계약 `category` 에 사용자 분류 꼴(`^u_[0-9a-f]{12}$`) 추가(`96c7c5b4`). 이름은 싣지 않는다 · 구독자 0 이라 깨지는 소비처 없음 · 발행 시점 스키마 검증 그대로
- **2026-11-04**: 가계부 S1e — FR-4 첫 이벤트 13종 중 `household.FixedCostIncreased`(새 계약 · 가맹점 0 · 가맹점 · 달마다 한 번)(`98895870`). 발행 시점 스키마 검증 그대로
- **2026-11-04**: 가계부 S1b — 이벤트 `household.MonthClosed`(새 계약 · 답 글 0) · `household.LandingIssued` 에 `scheduled` 필수 필드(`a32d349e`). 발행 시점 스키마 검증 그대로
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — 이벤트 2종 계약 `household.ExpenseRecorded` · `household.LandingIssued`(`contracts/events`) · 쓰기 시점 스키마 검증 · 종단 테스트가 아웃박스 행으로 발행 확인(`63146ddf`). FR-4 13종 중 가계부 몫 2(`MonthClosed` · `FixedCostIncreased` 는 S1b)
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`e83f7f80`): FR-4 첫 이벤트 13종 중 3 — `savings.GoalCreated` · `GoalReached` · `ProjectionIssued` 계약 + 발행(쓰기 시점 검증). 로컬 운영 실측 릴레이가 브로커로 보냄(published_at)
- **2026-11-03**: 커밋 대조 — `fafb6a0d`(아웃박스 · 릴레이 · 스키마 · 멱등) · `405e5683`(포기 · 순서 · 트랜잭션 확인 · 지표) · `b308718e`(문서). S0 수용 기준 3/3, FR-4 · 6 · 7 · 경보는 다음 단계라 in-progress
- **2026-11-03**: **코드 리뷰 뒤** `405e5683` — 릴레이: 영원히 실패하는 이벤트 하나가 그 서비스 뒤 이벤트를 전부 막던 것 → 10회 뒤 `dead_at` 으로 건너뜀 · 순서 `seq`(같은 트랜잭션의 같은 시각 둘). 쓰기: 다른 서비스 트랜잭션 아래 쓰기 거부. FR-8 지표 둘
- **2026-11-03**: **S0 구현**(`feat/srv-req-043-s0-platform`) — to-do → in-progress. `support/messaging`: `OutboxWriter` · `OutboxRelay` · `EventSchemas` · `EventTopology`(교환기 `salt.events` topic · 데드레터 `salt.events.dlx` · 큐 `<subscriber>.<eventType>`) · `ProcessedEvents` · `TraceParent`(아웃박스 행에 traceparent 를 저장해 릴레이가 그 추적 아래 발행 — 요청 → 구독 한 추적 ID). FR-1 정정(위). 수용 기준 3 + 재시도 3회 → 데드레터 실측. Kafka 대신 RabbitMQ 유지 확인(사용자 질문 2026-11-03 — FR-9 조건 그대로)
- **2026-10-30**: 신규(to-do)
