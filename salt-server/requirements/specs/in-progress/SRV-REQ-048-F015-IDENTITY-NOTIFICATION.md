---
id: SRV-REQ-048
feature: F015
area: server
kind: API
title: "계정 · 알림 > identity(S3) · notification(S2) API 정의 · 연동 — 도메인 선택 온보딩 · 내 데이터 내보내기 · 삭제 · 도메인별 알림 · JWKS"
priority: high
labels: [API 정의, API 연동, 계정 · 알림]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-home-onboarding.md
---

## Summary

셸이 쓰는 서버 몫인 identity(Kotlin) · notification(Kotlin) 계약을 정의한다. 도메인 선택 온보딩 · 홈 카드 순서 · 내 데이터 내보내기 · 계정 삭제 · 도메인별 알림 · 민감 정보 분류 · 사용 계측 · JWKS 를 다룬다.

토큰 발급자가 바뀌는 단계라 이중 검증 기간을 둔다. 알림은 이벤트 구독자로 바꾼다(587줄 — 첫 기존 컨텍스트 이전).

---

## API Specs

### 셸 설정 · 온보딩

- 도메인 선택(savings · household · invest) → 고른 도메인 첫 입력 하나 → 끝. 투자를 안 고르면 투자 질문 0.
- 홈 카드 순서 · 숨김: 카드 넷 순열 · 하나는 보임. 저장 전이면 서버 기본값(안 고른 도메인 숨김).

```
/api/identity/shell
/api/identity/shell/domains
/api/identity/shell/layout
/api/identity/onboarding/finish
```

### 내 데이터 · 계정 삭제 · 분류

- 각 서비스가 같은 모양을 준다(플랫폼 `MyDataController` · identity `MyAccountController` · Express `/api/investment/me/...`).
- 내보내기: 서비스마다 `GET /api/<service>/me/data`. 모아 zip 은 BFF(`BFF-REQ-046` FR-7).
- 삭제: 서비스마다 `DELETE /api/<service>/me/data`(접근 + 허가가 같은 사람일 때만).
- 분류 공개: 서비스마다 `GET /api/<service>/me/data-classification`.

```
GET /api/<service>/me/data
DELETE /api/<service>/me/data
GET /api/<service>/me/data-classification
```

### 사용 계측

- 도메인 = 셸 카드 넷, 종류 = `visit` · `card_click`. 모르면 400.

```
POST /api/identity/me/usage {domain, kind}
```

### 알림

- notification 은 이벤트 구독만 한다. 목록 · 안 읽은 수 · 읽음 · 모두 읽음은 BFF `app-alerts.service.ts` 가 부른다.

```
GET /api/notification/unread-count
POST /api/notification/{id}/read
POST /api/notification/read-all
```

### JWKS

```
/.well-known/jwks.json
```

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 온보딩(FR-1) | 옛 3스텝은 은퇴 — 소비처(BFF 하나)가 같은 PR 에서 옮겨 Express `onboarding` · `/api/onboarding/status` 를 지웠다(`msa-services.md` §7 은퇴). Kotlin `services/identity` `ShellPrefs` |
| 내보내기(FR-3) | 본인만. 저장 0 — 요청한 응답으로 바로 내려 보낸다(만료할 사본이 생기지 않는다). 값은 전부 글자 · 시각 UTC · 비밀번호 해시 · 아웃박스 · 운영 로그 제외 |
| 계정 삭제(FR-4) | 이벤트가 아니라 BFF 가 순서를 정한다(`msa-services.md` §5 · 행 수를 그 자리에서 모아 기록에 남기려면 응답이 필요하다). identity 가 비밀번호를 다시 확인해 5분 허가(`aud` salt-erase) → 서비스마다 `DELETE …/me/data` → 계정 마지막 + `account_deletion_log`(사람 칸 0) 한 트랜잭션 |
| 알림 설정(FR-5) | 도메인별 설정 기본 꺼짐. 설정 주인은 notification. 설정 꺼진 도메인 0건. Kotlin `services/notification` · Express 은퇴 |

### 2. 응답 → 화면 매핑

| 항목 | 값 |
|---|---|
| 온보딩 · 셸(FR-1 · FR-2) | `ShellPrefs` · `/api/identity/shell` · `/domains` · `/onboarding/finish`. 홈 카드 `/api/identity/shell/layout` |
| 지운 행 수(FR-4) | 지운 계정의 갱신은 401. 판정 원장(`judgment_ledger`)에는 사람 칸이 없어 가명화 대상 0. 사람의 발행 원장 둘(`projection_issued` · `landing_issued`)은 지운다(`salt.erase` 켠 DELETE 만 · UPDATE 는 그때도 막음). LLM 호출 기록은 사람 칸만 비움(전체 상한) |
| 알림 구독(FR-5) | `savings.GoalReached` · `household.FixedCostIncreased` · `coach.DecisionChanged`(MonthClosed 는 사용자가 한 일이라 빼고, 코치는 판단 변화). 2시간 억제 · 만료 정리 |
| 민감 정보 분류(FR-6) | "LLM 에 보내는 필드" 목록 API. 원천은 표 주석 `"<record\|financial\|sensitive>: <설명>"` 하나(`DB-REQ-040` FR-6). AI 입력은 Express 만(`coach/domain/policy/llmInputs.ts` — 프롬프트가 읽는 칸과 시험으로 묶음 · `ExplainCaller.userId: null` 타입). LLM 을 부르는 곳은 투자 코치 배치 둘뿐 |
| 사용 계측(FR-7) | 주간 활성 · 재개율 · 카드 클릭(금액 0, 사용자 해시). `usage_day` 하루 · 도메인 · 종류당 한 행 횟수(`DB-REQ-040` FR-7). 사람 칸 = `sha256(user_id)` SQL 한 식. 계정 삭제 · 내보내기 목록에 든다. 집계는 HTTP 로 열지 않고 `ops/salt.sh usage`(`OPS-002` FR-8) |
| JWKS(FR-8) | identity 가 RS256 발급 · `/.well-known/jwks.json`. 접근 · 갱신 · 게스트 = 같은 키 · 다른 `aud`. 판정 `DualTokenVerifier`(플랫폼) = `TokenVerifier`(Express 리소스 서버) |
| `UserRegistered`(FR-9) | 점유 · 생성과 같은 트랜잭션에 발행(계약 `contracts/events/identity.UserRegistered.json`, 개인 정보 0). 구독자 0 — savings · household · content 는 첫 요청에 상태를 만들어 초기 상태가 필요 없다 |

### 3. 조회 동작

| 항목 | 내용 |
|---|---|
| 이중 검증(FR-8) | 옛 HS + 새 RS 2주. 옛 HS 끝 2026-11-26T15:00Z(설정 하나). 끝나면 HS 제거(HS 코드 · 비밀 삭제 2026-11-27). 초대 코드 시도 제한 셋 · 감사 앞 4자 그대로. Express `auth` · `modules/user` 삭제 |
| 홈 카드 순서(FR-2) | 저장 전이면 서버 기본값. 카드 넷 순열 · 하나는 보임 |

### 4. Empty / Error

| 대상 | 동작 |
|---|---|
| 사용 계측 | 도메인 · 종류를 모르면 400 |
| 지운 계정 | 갱신은 401 |
| 설정 없는 사용자 | 알림 발송 0 |

### 5. 계약 영향

- DB `DB-REQ-040` · BFF `BFF-REQ-046` · 프론트 `FE-REQ-055` · 휴대폰 F019 `/m`(`ADR-012`)

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현(FR-1 · FR-2, 2026-11-06 S3a): Kotlin `services/identity` `ShellPrefs` · `/api/identity/shell` · `/domains` · `/onboarding/finish` · `/api/identity/shell/layout`
  - 구현(FR-3 · FR-4, 2026-11-12 S3c): 서비스마다 `GET /api/<service>/me/data`(플랫폼 `MyDataController` · identity `MyAccountController` · Express `/api/investment/me/data`). 모아 zip 은 BFF(`BFF-REQ-046` FR-7)
  - 구현(FR-5, 2026-11-06 S2c): Kotlin `services/notification` · 설정 주인 notification · Express 은퇴
  - 구현(FR-6 · FR-7, 2026-11-13 S3d): 서비스마다 `GET /api/<service>/me/data-classification`(Express `/api/investment/me/data-classification`). identity `POST /api/identity/me/usage {domain, kind}`
  - 구현(FR-8, 2026-11-12 S3b): Kotlin 계정 · 토큰 · JWKS. 남은 것: HS 코드 · 비밀 삭제 2026-11-27
  - 확인(수용 기준): 투자 미선택 사용자 온보딩에 투자 질문 0(E2E) — 2026-11-06 S3a(`ShellPrefsSpec` · 종단 테스트 · 실화면 네 길)
  - 확인(수용 기준): 내보내기 zip 에 모든 도메인 기록 존재(임시 사용자 실스택) — 2026-11-12 S3c(BFF 경유 zip 52 표 · 8 서비스 · 남의 id 0 · 비밀번호 0). 계정 삭제 뒤 그 사람 행 0 · 남의 행 그대로 · 갱신 401(모든 `user_id` 칸 훑기 0 · 종단 테스트 · 변이 8/8)
  - 확인(수용 기준): 이중 검증 기간 옛 · 새 토큰 모두 통과, 종료 후 옛 토큰 401 — 2026-11-12 S3b(경계 표 두 벌 · 실스택 옛 HS 통과). 실제 종료 실측은 2026-11-27. 알림 설정 없는 사용자 발송 0 — 2026-11-06 S2c(종단 테스트 · 실스택)
  - 확인(수용 기준): 내보내는 사람 표마다 등급 · 설명(빠지면 시험이 깸) · AI 입력 공개 = 프롬프트가 읽는 칸 — 2026-11-13 S3d(종단 8/8 · `llmInputs.test.ts` · 변이 9/9). 계측 행에 금액 · 시각 · 사람 id 0 · 계정 삭제 때 함께 지워짐 — 2026-11-13 S3d(실스택 임시 사용자 — 지운 뒤 0)
  - 배경: FR-3 원문은 각 서비스 `export` 내부 API 를 모아 CSV · JSON(zip). FR-6 분류 주석 꼴 `"<record|financial|sensitive>: <설명>"`
  - 정정(FR-1, 2026-11-06 S3a): "기존 3스텝 경로는 BFF 스위치 뒤까지 유지"였다 → 옛 3스텝 은퇴
  - 정정(FR-3, 2026-11-12 S3c): "24시간 만료"였다 → 저장 0
  - 정정(FR-4, 2026-11-12 S3c): `UserDeletionRequested` 이벤트였다 → BFF 가 순서를 정한다. Open Question(판정 원장 사용자 식별자 가명화 처리 방식, ADR-003 범위) 닫음 — 판정 원장에는 사람 칸이 없어 가명화 대상 0
  - 정정(FR-5, 2026-11-06 S2c): 구독 이벤트가 `GoalReached` · `MonthClosed` · `JudgmentPublished` 였다 → `savings.GoalReached` · `household.FixedCostIncreased` · `coach.DecisionChanged`
  - 정정(FR-6, 2026-11-13 S3d): `data_classification` 을 읽는 방식이었다 → 분류 표를 따로 두지 않고 표 주석 하나. S3c 가 아니라 S3d 로(2026-11-12)
  - 정정(FR-9): 구독자 0 — 세 서비스가 초기 상태를 첫 요청에 만든다
  - 이전 값(계약 영향): 휴대폰 소비처는 `RN-REQ-035` 였다 → F019 `/m` · `ADR-012`
  - 배경: FEATURE-015 FR 대응 — FR-1↔FR-1 · FR-2↔FR-2 · FR-3↔FR-3 · FR-4↔FR-3 · FR-5↔FR-4 · FR-6↔FR-5 · FR-7↔FR-6 · FR-8↔S3
- **2026-12-02**: 코인 판단 입력 셋 짝(`fix/srv-req-067-069-coin-judgment-inputs`) — 이 REQ 머리의 `salt-server/src/composition.ts` 에 market 조립에 `judgment`(코인 유니버스 · 심리 최대 나이 · 국면 기준 심볼) 설정 한 덩어리(`SRV-REQ-068` · `069`) — identity 와 무관, 파일 머리 주인이라 기록. 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F010-coin-judgment-inputs-slice.md`
- **2026-12-02**: `composition.ts`(머리 주인) KIS 클라이언트에 `adaptivePacing: env.KIS_ADAPTIVE_PACING`(`SRV-REQ-071`, 기본 off) — identity 와 무관, 파일 머리 주인이라 기록
- **2026-12-02**: 파일만 걸침(`SRV-REQ-072` 코인 기사 종목 태그 · 매체 RSS 제목) — `composition.ts` — `CoinNameAdapter` 조립(뉴스 태그 · 매체 RSS 제목이 같은 사전) · `AiTitleAdapter` 인자
- **2026-11-26**: 코치 포트 파일에 해설 스냅샷 `listDaily` · `prune(…, historyDays)` 추가(`SRV-REQ-063`) — identity 와 무관, 파일 머리 주인이라 기록
- **2026-11-26**: S4a 파일만 걸침 — identity 요청 제한 부품을 support 로 옮김(FixedWindowLimit · @Qualifier). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-21**: 걸침 — 웹 푸시(`SRV-REQ-062`, `feat/f019-s4-web-push`): notification 조립 · 내 데이터 목록(`push_subscription` — 내보내기엔 주소 · 시각만) · BFF 알림 서비스 파일. FR-5 알림 · 설정 동작 변화 0(`NotificationEndToEndTest` 4 통과)
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-19**: 파일만 걸침 — `coach/domain/ports.ts`(머리가 이 REQ) 대화 저장 포트에 보관 한도 두 메서드(`SRV-REQ-028` FR-113). `feat/f006-coach-chat-history`
- **2026-11-19**: 조립 파일(`composition.ts`)이 걸침(`feat/f006-coach-chat-redesign`) — 코치에 `plan` 주간 계획 끼움. identity · notification 변경 0
- **2026-11-19**: 피드백 결함 · 보존 짝(`feat/web-perf-close`, 파일만 걸침) — 이 REQ 머리의 `coach/domain/ports.ts` 에 `FEEDBACK_KEY_PREFIX`(피드백 키 접두사) · `CoachGenerationLogStore.pruneBefore` 포트. 주인 `DB-REQ-020` FR-1 · 41. 이 REQ 의 동작 변경 0. 루트 `WEB-perf-req-close-slice.md`
- **2026-11-19**: F003 v2 순서 2 짝(`feat/f003-v2-s2-plan-server`, 파일만 걸침) — `salt-server/src/composition.mydata.ts` 내 데이터 목록에 plan 표 둘(`PLAN_USER_ROWS` — 내보내기 · 계정 삭제 실확인). 이 REQ 의 동작 변경 0. 루트 `F003-v2-s2-plan-server-slice.md`
- **2026-11-19**: 파일만 걸침(`feat/f006-pc-panel-grid`) — 계정 삭제 · 내보내기 목록(`coach/infrastructure/userRows.ts`)에 `panel_layouts`. 이 REQ 동작 무변경
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — BFF `app-alerts.service.ts`(머리에 이 REQ) 가 Kotlin notification 의 `unread-count` · `/{id}/read` · `/read-all` 을 처음 부른다. 서버 코드 변경 0. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: F006 포지션 2단계 짝(`feat/f006-position-trades`, 파일만 걸침) — `salt-server/src/composition.ts` — portfolio 조립에 `ledger: { run: runInTransaction }` 한 줄. identity · 알림 무변경
- **2026-11-18**: F006 포지션 1단계 짝(`feat/f006-position-overview`) — 이 REQ 머리의 `salt-server/src/composition.ts` 에 포트폴리오 조립에 일봉 · 뉴스 감성 ACL 과 레이더 설정을 꽂았다. 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-18**: F006 대화 2단계 짝(`feat/f006-coach-conversation-s2`) — `coach/domain/ports.ts`(머리 주인)의 대화 메시지 포트에 `card` · `insightId`(주인 `SRV-REQ-028`). identity · notification 포트 변경 0
- **2026-11-18**: 이 REQ 머리의 파일에 F006 코치 대화 1단계가 더해졌다(대화 경로 · 메뉴 한 줄 · 엔드포인트 등) — 이 REQ 범위 · 계약 변경 0. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-11-18**: 변경 없음 기록 — 이 REQ 가 머리 주인인 coach `domain/ports.ts` 에 포트 둘(`AgentToolReader` · `AgentPlanner`) · LLM 용도 `agent_plan` 을 더했다(주인 `SRV-REQ-059`). `ExplainCaller.userId: null` 그대로 — LLM 으로 가는 사람 기록 0. 루트 `requirements/specs/done/F008-O3-agent-tools-slice.md`
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝(공유 파일 `coach/domain/ports.ts`) — `ForecastReader.earningsOutlook`
- **2026-11-16**: F017 v4 순서 5 짝(루트 `requirements/specs/in-progress/F017-v4-stage5-ontology-slice.md`) — `coach/domain/ports.ts` · `composition.ts`(머리 주인)에 원인 스냅샷 포트 둘 · 조립(원인 칸과 같은 ACL 하나) — identity · notification 무변경
- **2026-11-16**: `SRV-REQ-057` FR-8 짝(`fix/news-crawler-sleep-gap`) — `composition.ts`(머리 주인)에 뉴스 빈 날 메우기 조립(같은 수집기 · 기사 저장소) — identity · notification 무변경
- **2026-11-16**: F017 v4 순서 3a 짝(루트 `requirements/specs/in-progress/F017-v4-stage3-intraday-slice.md`) — `ops/salt.sh`(머리 주인)에 `forecast-intraday`(5분 · `StartInterval 300`) 이름 · plist · 상태 줄 — identity · notification 무변경
- **2026-11-16**: 새 맥 이전(루트 `requirements/specs/done/OPS-002-new-mac-setup-slice.md`) — `ops/salt.sh` 머리가 이 REQ 를 가리켜 걸림: plist 의 node 를 루트 `.node-version` 으로. identity · notification 무변경
- **2026-11-14**: `composition.ts` 에 `news` AI 경로 본문 조립(`SRV-REQ-058` 2a) — identity · notification 무변경
- **2026-11-13**: F017 v4 1d 짝(`SRV-REQ-053` FR-13) — `coach/domain/ports.ts`(머리 주인)에 `MoveCauseReader` · `PanelMoveCause`(원인 칸 ACL 포트). identity · notification 변경 0
- **2026-11-13**: F017 v4 순서 1b 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): `composition.ts` 등락 의존(`move`)에 원인 근거 리더(`PrismaMoveEvidenceReader`) 조립 한 줄. 주인 REQ `SRV-REQ-053` FR-11 · 17 · `BFF-REQ-052` FR-6(앞당김) · `FE-REQ-063` FR-9
- **2026-11-13**: **서버 S3d**(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`) — FR-6 · 7 done(정정: 분류 표 대신 표 주석). 수용 기준 둘
- **2026-11-12**: **서버 S3c**(루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`) — FR-3 · 4 done(정정 둘: 저장 0 · 이벤트 대신 BFF 순서 + 지우기 허가), Open Question 닫음(판정 원장 사람 칸 0). FR-6 · 7 은 S3d. 수용 기준 2 충족 · 새 기준 하나
- **2026-11-12**: 서버 S3b 확인 2회차(루트 체크리스트) — 새 결함 0
- **2026-11-12**: 서버 S3b 마이그레이션 적용(사용자 승인) · 새 가입자 Express 쓰기 확인. FR-8 남은 것: HS 삭제(2026-11-27)
- **2026-11-12**: **서버 S3b**(`MONEY-S3b-identity-accounts`, 루트 `requirements/specs/in-progress/MONEY-S3b-identity-accounts-slice.md`) — FR-8 · 9 구현 · 로컬 운영 적용(Flyway V2 · 가져오기 대조 5 · 6 · 6 · BFF 라우팅 둘). 수용 기준 3 충족. 남은 것: Prisma 마이그레이션 적용(승인 대기) · HS 삭제(11-27) · FR-3 · 4 · 6 · 7(S3c)
- **2026-11-12**: F016 단계 D(짝 — 이 REQ 가 머리 주인인 파일): coach `domain/ports.ts`(머리 주인) — 포트 셋(`MoveCardReader` · `MoveSummaryStore` · `MoveSummaryWriter`) · 사용량 `purpose` 에 `move_summary` 추가. 알림 · identity 몫 변경 0
- **2026-11-11**: F017 v2 단계 5 — `coach/domain/ports.ts` 에 `ShortHorizonReader` 포트(머리 주석 주인)
- **2026-11-11**: F017 v2 단계 4 등급(`feat/f017-s4-grade`) — 이 REQ 머리 주석 파일 `salt-server/src/coach/domain/ports.ts` 에 걸린 몫: 포트 `JudgmentTierReader` 추가. 주인 `SRV-REQ-053` FR-7. 루트 슬라이스 `F017-v2-stage4-tier-slice.md`
- **2026-11-11**: **F017 v2 단계 3**(`feat/f017-s3-explain-always`) — coach `ports.ts` — `ExplanationSnapshotStore` · `ExplanationSnapshotRecord` · `ExplainCaller.userId` 가 `null` 가능(배치) · `batch` 표지 · `LlmUsageStore.usageSince` 사용자 `null`
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: `coach/domain/ports.ts` 에 포트 `BaseRateReader` · `TradeCheckLedger`. 기존 포트 무변경. 주인 REQ 는 `SRV-REQ-053` · BFF `BFF-REQ-052` · FE `FE-REQ-064`
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): FR-1 · FR-2 done — identity 서비스가 셸 설정 표 하나로 플랫폼에서 태어남(사용자 · 토큰은 S3b). 옛 3스텝 · 저축 `/goals/exists` 프로브 은퇴. 수용 기준 1 충족. 커밋 `fc0207cb` · `7f2ba1ed`. 남은 FR-3 · 4 · 6 · 7(S3c) · 8 · 9(S3b)
- **2026-11-06**: 서버 S2c 확인 2회차 — 국내 종목 코드 관문 · `enabled` 타입 · 쓰기 실패 격리(루트 `requirements/reports/checklists/MONEY-S2c-notification.md`)
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): to-do → in-progress. FR-5 done — Kotlin notification(설정 기본 꺼짐 · 구독 셋 · 2시간 억제 · 만료 정리) · coach 발행 창구(`coach.outbox`) · Express notification 은퇴 · 옛 표 drop. 수용 기준 4 충족. 나머지 FR 은 identity(S3)
- **2026-10-30**: 신규(to-do)
