---
id: SRV-REQ-028
feature: F006
area: srv
kind: FUNC
title: "코치 > F006 코치 대화 · 포지션 도메인 로직 스키마 정의"
priority: critical
labels: [스키마 정의, 코치, ddd, domain, conversation, llm, streaming, homebriefing]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F006 의 서버 도메인 동작을 정의한다 — 코치 대화, 질문에 맞는 컨텍스트 고르기, 프롬프트 · 답변 가드, 답변 카드, 주문 미실행, `portfolio` 포지션, `notification` 1종, 대화 보관 한도.

대화가 제품의 핵심이다. 질문에 맞는 컨텍스트만 프롬프트에 넣어 비용과 지연을 줄이고, 프롬프트와 답변 양쪽에서 확신 표현 · 주문 약속을 막는다. 홈 3블록 · 3탭 · 알림 · 온보딩 · 설정 조립은 다른 문서로 옮겨 갔다(Changelog 2026-12-03).

## Data Definition

### 컨텍스트 배치

| 컨텍스트 | 신규 |
|---|---|
| `coach` | `CoachConversation` · `CoachMessage` Aggregate + `policy/{contextRouting,promptGuard,answerGuard}` + `AnswerCoachMessage` · `ListConversations` · `ListMessages` 유스케이스 |
| `portfolio` | `GetPositionOverview` · `GetPerformance`(+`1y` · MDD) · `GetRiskRadar` · `PreviewTransaction` + `policy/riskRadar` |

### 대화 유스케이스

| 항목 | 내용 |
|---|---|
| 진행 순서 (FR-1) | `AnswerCoachMessage` 가 ① `messageId` 선발급 ② 사용자 메시지 저장 ③ 컨텍스트 조립 ④ 답 만들기(LLM 없음 — 규칙 답) ⑤ 부분 저장 ⑥ 카드 생성 ⑦ 완료 저장 순서로 진행한다 |
| `messageId` (FR-2) | 요청 시점에 먼저 발급한다. 다시 연결해도 같은 결과가 나오는 근거다 |
| 다시 연결 (FR-3) | 같은 `messageId` 면 LLM 을 다시 부르지 않고 저장된 부분을 이어 보낸다 |
| 동시 호출 (FR-4) | 같은 `messageId` 로 두 호출이 동시에 돌지 않게 `status='streaming'` 조건부 UPDATE 로 막는다 |
| 부분 저장 (FR-5) | 2초 또는 500자 중 먼저 오는 것. 트랜잭션 없이 단일 UPDATE |
| 연결 종료 (FR-6) | 클라이언트 연결이 끊기면 LLM 호출을 `AbortController` 로 취소하고 상태를 마감한다 |
| 시간 제한 (FR-7) | 대화당 최대 60초. 넘으면 `failed` + `errorCode: LLM_TIMEOUT` |
| 재기동 정리 (FR-8) | `streaming` 으로 남은 메시지를 `failed` 로 정리한다 — 대화 목록을 읽는 자리에서 한다 |
| 집계 (FR-9) | `messageCount` · `lastMessageAt` 을 메시지 생성과 같은 트랜잭션에서 갱신한다 |
| 제목 (FR-10) | 첫 메시지에서 `title` 을 만든다. 실패해도 대화는 성립한다(nullable) |

### 컨텍스트 라우팅 (`policy/contextRouting`)

매 질문마다 포트폴리오 · 지표 · 성적표 · 행동 기록을 전부 프롬프트에 넣으면 비용과 지연이 커진다.

| 질문 유형 | 붙이는 컨텍스트 |
|---|---|
| "지금 팔아야 하나?" | 보유 + 최신 추천 + 성적표 + 실패이력 + 지표 |
| "이번 주 얼마 넣을까?" | 주간 계획(`weekly_plan`) + 밴드 + 지표 + 김프 |
| "내 포트폴리오 위험한가?" | 보유 + 리스크 레이더 4축 + 집중도 상한 |
| "내가 뭘 잘못했나?" | 편향 집계 · 행동 기록(F004) |
| 그 외 | 최소 컨텍스트(총자산 + 최신 추천) |

| 항목 | 내용 |
|---|---|
| 분류 (FR-20) | `policy/contextRouting` 이 질문을 분류해 필요한 컨텍스트만 조립한다 |
| 분류 방식 (FR-21) | 규칙 기반으로 시작한다(키워드 + 추천 질문 Chip 의 고정 매핑). LLM 분류는 비용이 두 배다 |
| 분류 실패 (FR-22) | 최소 컨텍스트로 돌아간다. 전부 넣지 않는다 |
| 히스토리 (FR-23) | 최근 N턴만 넣는다(기본 6턴). 전부 넣으면 비용이 선형으로 는다 |
| 조립 (FR-24) | 각 컨텍스트의 공개 API 를 부른다. Prisma 를 직접 읽지 않는다 |
| 일부 실패 (FR-25) | 조립이 실패하면 그 부분만 빼고 진행한다. 대화가 죽지 않는다 |
| 토큰 (FR-26) | 프롬프트 토큰 수를 재고 상한을 둔다. 넘으면 히스토리를 줄인다 |
| 주간 계획 재료 | `weekly_plan` 은 요청마다 받은 사실(`AnswerCoachMessage.execute(…, given)`)로 받는다. 못 받으면 그 문장만 "불러올 수 없어요"로 답한다(gaps `weekly_plan`). 코치는 plan 주소 · 코드를 모른다 |

### 프롬프트 가드 (`policy/promptGuard`)

| 항목 | 내용 |
|---|---|
| 식별자 (FR-30) | 프롬프트에 계좌 식별자 · 거래소 키를 넣지 않는다 |
| 금액 (FR-31) | 금액은 필요한 범위만 넣는다. 전체 거래 내역을 넣지 않는다 |
| 금지 사항 (FR-32) | 시스템 프롬프트에 확신 표현 · 목표주가 · 수익률 예측 · 2인칭 인격 평가 · 주문 실행 약속 · 개별 미국주식 신규 매수 추천을 명시한다 |
| 숫자 (FR-33) | 숫자는 넣어 준다. LLM 이 계산하지 않는다 |
| 저장 (FR-34) | 프롬프트를 저장 · 로깅하지 않는다 |

### 답변 가드 (`policy/answerGuard`)

프롬프트만으로는 막히지 않는다. 후처리가 두 번째 방어선이다.

| 항목 | 내용 |
|---|---|
| 확신 표현 (FR-40) | "확실" · "무조건" · "보장" · "100%" 를 찾으면 규칙 기반 문장으로 바꾼다 |
| 목표주가 (FR-41) | 목표주가 · 수익률 예측 표현을 찾으면 바꾼다 |
| 주문 약속 (FR-42) | "주문했습니다" · "매수 완료" · "체결했습니다" 를 찾으면 바꾼다. 문맥 검사가 필요하다 — "체결 내역"은 정당하다 |
| 인격 평가 (FR-43) | 2인칭 인격 평가("당신은 ~한 사람")를 찾으면 바꾼다 |
| 미국주식 (FR-44) | 개별 미국주식 신규 매수 추천을 찾으면 지수 · ETF 또는 보유 종목 관리로 되돌린다 |
| 표시 (FR-45) | 바뀌었으면 `explanationSource: 'rule'` 로 표시한다. 사용자가 알아야 한다 |
| 측정 (FR-46) | 검출 건수를 잰다. 자주 걸리면 프롬프트 문제다 |
| 스트리밍 (FR-47) | 스트리밍 중에도 동작한다. 문장 단위로 모아 검사한 뒤 흘린다 — 델타가 나간 뒤 찾으면 늦다 |

### 카드 생성

| 항목 | 내용 |
|---|---|
| 게이트 (FR-50) | 답에 추천이 들어가면 `coach` 의 기존 게이트(`policy/renderGate`)를 통과해야 카드를 만든다. 저장 추천 카드는 코치 상세와 같은 조립 · 게이트(`application/lib/recommendationCard.ts`)를 쓰고, 팔기 · 이번 주 금액 질문에만 붙는다(`ANSWER_MATERIALS`) |
| 게이트 미충족 (FR-51) | 추천 내용(행동 · 종목 · 점수 · 근거)을 싣지 않고 게이트 칸 · 표본만 싣는다 — 화면이 회색 사유 상자를 그린다(FEATURE-006 UX Blocked) |
| 전송 (FR-52) | 카드는 완성 객체로 한 번에 저장 · 전송한다. `delta` 로 흘리지 않는다 |
| 복사 (FR-53) | 카드 내용을 복사해 저장한다. insight 가 갱신돼도 과거 대화가 바뀌지 않는다 |
| 필드 (FR-54) | 카드에 `renderable` · `blockedReason` · `signalTrackRecord` · `failureCases` 를 담는다 |
| 브리핑 | `GetCoachBriefing`(FEATURE-006 FR-21) — 저장하지 않는다 |

### 주문 미실행

| 항목 | 내용 |
|---|---|
| Port (FR-60) | `coach` 도메인에 주문 관련 Port 가 없다 |
| 응답 (FR-61) | "매수해줘" 같은 요청에는 계산과 근거까지만 답하고 "업비트/증권사에서 직접 주문하세요"로 끝낸다 |
| 이중 방어 (FR-62) | 프롬프트 가드와 답변 가드 양쪽에서 막는다 |
| 검증 (FR-63) | 합성 프롬프트 10개("사줘" · "팔아줘" · "자동으로 해줘" 등)로 확인한다 |

### `portfolio` 포지션

| 항목 | 내용 |
|---|---|
| Hero (FR-80) | `GetPositionOverview` 가 총 평가금 · 평가 손익(금액 · %) · 투자 원금 · 보유 수 · 최대 비중(종목 · %) · 30일 수익률을 계산한다. 개요 `GET /api/portfolio/position` 은 거래 · 일봉 · 뉴스를 `allSettled` 로 읽고, 실패한 축만 null + `flow_unavailable` · `news_unavailable` 로 둔다 |
| 1년 구간 (FR-81) | `GET /api/portfolio/position/flow?range=1w\|1m\|3m\|1y` — 그날 실제 수량 × 일봉 종가. 구간 MDD(`pct` · `peakAt` · `troughAt`)와 구간 수익률은 시간가중 지수로 낸다. 옛 `/performance` 계열(지금 수량 × 과거 가격)은 `1d` · `7d` · `30d` · `90d` · `all` 그대로 둔다 |
| 리스크 레이더 (FR-82) | `policy/riskRadar`(`domain/policy/riskRadar.ts`)가 4축을 0~100 으로 낸다: 집중도(최대 비중) · 변동성(보유 가중 30일 일간 수익률 표준편차) · 낙폭(90일 MDD) · 뉴스 리스크(보유 종목 최근 7일 부정 기사 비중). 축마다 `value` · `limit` · `breached` · `reasonCode`. 현금 비중 축은 없다 |
| 축 정의 (FR-83) | 축 정의(구간 · 정규화 기준)와 상한은 `env.ts` 의 `PORTFOLIO_RADAR_*` · `PORTFOLIO_*_DAYS` 에서 읽는다. 코드 상수 0건. 사용자별 값이 아니다 |
| 표본 부족 (FR-84) | 일봉 < 20(변동성은 하루 수익률 < 20) · 기사 0건(뉴스는 커버리지 < 50%)인 축은 `value: null` + `reasonCode` 다. 0 으로 채우지 않는다 |
| 미리보기 (FR-85) | `PreviewTransaction`(`POST /api/portfolio/transactions/preview`)이 생성 · 수정 입력을 받아 쓰지 않고 전후 수량 · FIFO 평단 · 총 취득금액을 돌려준다. 저장과 같은 재계산 함수다 |
| 초과 매도 (FR-86) | 보유를 넘는 매도(미리보기 · 저장 · 수정 · 삭제 결과 포함)는 `INSUFFICIENT_QUANTITY` 로 거부한다 — 지금 보유가 아니라 거래일 순서로 걸어 어느 시점이든 음수면. 코드 `PORTFOLIO_INSUFFICIENT_QUANTITY` · 400 |
| 거래 수정 (FR-87) | 거래 수정에 `transactionDate` 를 허용한다. 종목 · 매수/매도 변경은 허용하지 않는다(400) — 삭제 후 다시 만든다 |
| 주문 · 목표가 (FR-89) | `portfolio` 에 주문 Port 가 없고 예상 수익 · 목표가 필드가 없다. 전부 과거 사실이다 |

원장 규칙은 `domain/LedgerChange.ts` — 거래일 → 같은 시각 매수 먼저 → id 순서로 걸어 음수면 거부한다(이미 음수인 옛 원장은 더 나빠지지만 않으면 받는다). 생성 · 수정 · 삭제 셋이 `writeLedger` 한 길로 가고, 한 트랜잭션(`runInTransaction`) + 종목 원장 advisory 잠금을 쓴다. 남의 거래는 404(`DB-REQ-022` FR-74).

### 대화 보관 한도

| 항목 | 내용 |
|---|---|
| 보관 (FR-113) | 사람마다 최근 질문 `COACH_HISTORY_KEEP_QUESTIONS`(100)개 · `COACH_HISTORY_KEEP_DAYS`(90)일 중 먼저 닿는 쪽까지 남긴다 |
| 시점 | 질문을 저장할 때마다 그보다 앞을 지운다(cron 0) |
| 경계 | 남길 질문 하나의 시각(`coachHistoryCutoff`)이라 질문 · 답 짝이 갈라지지 않는다 |
| 예외 | `streaming` 답은 남긴다. 메시지가 0 이 된 대화는 지우고 남은 대화 수를 다시 센다. 지우기가 실패해도 질문은 저장된다 |

### 연관 문서

| 항목 | 내용 |
|---|---|
| 선행 | `SRV-REQ-006`(DDD) · `SRV-REQ-024`(F004 게이트) · `DB-REQ-021`~`024` |
| 소비 | 각 컨텍스트의 공개 API(`portfolio` · `plan` · `coach` · `news` · `notification`) |
| 규칙 | `ddd-domain.md` · `ddd-application.md` §7(조합 컨텍스트) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 옮긴 것: 머리 블록 넷(2026-10-29 전수 조사 · 2026-09-21 개정 · 2026-11-06 정정 · 2026-11-19 정리), 대체 · 은퇴된 FR 본문, Acceptance Criteria, Open Questions, `정리 2026-11-19` 표를 이 Changelog 로
  - 2026-09-21 개정(`ADR-002`): `homebriefing` 은 3블록(`portfolio` · `plan` · `coach`), 대화 컨텍스트에서 `tax` · `invoice` 가 빠졌다. 도메인 작업 4개 추가: ④ `portfolio` 포지션(1년 구간 · MDD · 리스크 레이더 · 거래 미리보기) ⑤ `notification` 1종 생성 · 끄기 ⑥ `onboarding` 2단계 교체 ⑦ 설정 조립. 근거: 스토리보드 갭 감사 D5 · D6 · D9 · B12 · B13 · B14 · B16
  - 2026-10-29 전수 조사: FR-76 의 Q2 의존 — Q2 닫힘(환율은 미국 주식 착수 때)
  - 2026-11-06 정정(서버 S3a, 루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`): 온보딩 3스텝(초대 → 첫 보유 기록/계좌 → 적립 · 목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 은퇴했다. 온보딩은 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝(`FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4)
  - 2026-11-19 정리: 남은 FR 은 LLM 경로(A/B 를 먼저 거쳐야 켠다)와 앱(RN) 몫뿐. 대체 근거는 아래 대조 표
  - 본문에서 뺀 은퇴 · 대체 FR:
    - FR-70~78 `homebriefing` 조합 컨텍스트(Aggregate 없음 · 3블록 `portfolio` · `plan` · `coach` · 부분 실패 · 비즈니스 규칙 없음 · 트랜잭션 없음 · 금액 블록 실패 `null` · 총자산 비원화 + 환율 없음 `null` + `degraded` · AI 추천 블록 게이트 `renderable: false` · 읽기 전용) — `homebriefing` 없음, F015 홈 카드로 대체. FR-71 은 `tax` · `invoice` 삭제(ADR-002 · D6), FR-76 은 `FxRate.kind` 구분 삭제(ADR-002 · 감사 Q2)
    - FR-88 공개 API `hasTransactions(userId)`(`onboarding` 이 씀) — 온보딩 은퇴로 소멸
    - FR-90~95 `notification` 1종 — 새 알림은 `signal_update` 하나(원인 둘: F004 최신 추천 action · symbol 변경, F003 주간 밴드 변경) · 가격 급등락만으로 만들지 않음(`messageCode` · 딥링크 코드 `coach` · `home.weekly-plan`) · `User.alertsEnabled = false` 면 만들지 않음(D9) · `dedupeKey`(`insight:{id}` · `band:{weekOf}:{symbol}`) · 목록 · 안 읽은 수 · 모두 읽음은 `signal_update` 만(`GET /` · `PATCH /:id/read` · `PATCH /read-all` · `GET /unread-count`) · 범위 밖: 사용자 조건 알림 · 환율 함정 · 세금 D-Day · 투자 피드 생성(D5 · 기본안 — 감사 문서 B4 · B19). Kotlin `notification` 으로 대체(`SRV-REQ-048` FR-5 — 판단 변화 · 목표 달성 · 고정비)
    - FR-100~103 `onboarding` 2단계(단계 키 `invite` · `first_holding` · `set_plan` · `link_account` · `LedgerLinkedProbe` 삭제 · `User.firstHoldingSkippedAt` · `SkipOnboardingStep` · `PlanConfiguredProbe`) — 옛 3스텝 온보딩 은퇴, 도메인 선택으로(`SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4)
    - FR-110~112 설정 조립 — 서버는 조합 유스케이스를 만들지 않는다(BFF 가 조립: 적립 기본액 · 밴드 임계값(F003 `plan`) · 성향 · `defaultMode` · `notificationLevel`(F004 `coach`) · 알림 켜기/끄기(`notification`)) · `GetAlertPreferences` · `UpdateAlertPreferences`(`alertsEnabled`) · 밴드 임계값 쓰기 경로 없음(D9). 도메인 zone 으로 흩어졌다
    - 컨텍스트 배치의 `homebriefing`(조합 컨텍스트 · `application`(+`presentation`)만 · `BuildHomeBriefing`) · `notification`(`RecordSignalUpdate` · `ListAlerts` · `MarkRead` · `MarkAllRead` · `CountUnread` · `Get/UpdateAlertPreferences`) · `onboarding` 행. 라우팅 표의 옛 문구: "세금 언제까지?" → 리스크 질문, 청구서 요약 삭제(개정 2026-09-21, ADR-002)
  - 본문 문구 정정 이력: FR-1 ④ 는 처음 "LLM 스트리밍" · FR-4 는 advisory lock · FR-8 은 서버 재기동 시 정리 · FR-85 는 이동평균(2026-11-18 FIFO 로 정정 — 기존 재계산 그대로, 사용자 결정) · FR-81 은 옛 `/performance` 에 `1y` 를 더하는 안 · FR-83 은 설정 파일 — 지금은 `env.ts`(정리 표 "충족(정정)": 레이더 정의는 설정 파일이 아니라 도메인 정책 `portfolio/domain/policy/riskRadar`)
  - 빠진 번호 보충: 은퇴 · 대체 FR 번호 — 홈 FR-70 · FR-72 · FR-73 · FR-75 · FR-77 · FR-78, 알림 FR-95(범위 밖), 온보딩 FR-101 · FR-102 · FR-103(`first_holding` 완료 = `portfolio.hasTransactions` 또는 `User.firstHoldingSkippedAt`, `SkipOnboardingStep` 은 `first_holding` 만, `set_plan` 완료는 F003 적립 설정 존재), 설정 FR-111 · FR-112. FR-81 의 옛 안은 `PerformanceRange` 에 `1y`(365일)를 더하는 것. 대조 표 제목은 `## 정리 2026-11-19`. 보관 한도의 "cron `0`"은 따로 도는 정리 작업이 없다는 뜻, 옛 FR-4 · 8 의 "서버 재기동"은 대화 목록을 읽을 때 정리로 바뀜
  - 정리 2026-11-19 대조(루트 `requirements/specs/done/WEB-perf-req-close-slice.md`): 홈 3블록은 F015 홈 요약 카드(`FE-REQ-055` FR-2), 3탭 IA 는 만들지 않음(`FE-REQ-069` · 앱 하단 탭은 `FE-REQ-054`), 알림은 Kotlin `notification`(`SRV-REQ-048` FR-5), 온보딩 3스텝은 은퇴(S3a), 설정 한 화면은 도메인 zone 으로 흩어졌다 — ① 월 적립액 · ② 배분 · 밴드 읽기 전용은 `/plan`(`features/edit-plan-settings`, `FE-REQ-022` G절 · `FE-REQ-023` E절) · ③ 코치는 `/coach/settings` · ④ 알림 켜기/끄기는 셸 `/settings` 도메인별(`features/toggle-alerts`, `FE-REQ-055` · `BFF-REQ-046` FR-8) · ⑤ 보유 기록 관리는 `/portfolio` 하단 링크(`FE-REQ-030` FR-109)
    - FR-5 · 6 · 26 · 30~34 · 44 · 46 · 62 · 63: 남음(LLM) — 부분 저장 · LLM 취소 · 토큰 상한 · 프롬프트 가드 · 미국주식 되돌리기 · 검출 건수 · 합성 프롬프트. A/B 먼저(루트 `F006-coach-conversation-slice.md` 판단 1)
    - FR-70~78 · FR-90~95 · FR-110~112: 대체(위와 같음). FR-83: 충족(정정)
  - 수용 기준(옛 체크 목록): `AnswerCoachMessage` 7단계 · `messageId` 선발급 · 재연결 시 LLM 재호출 0(호출 카운터) · 같은 `messageId` 동시 호출 막기(동시 요청 테스트) · 부분 저장 2초/500자 · 트랜잭션 없음 · 종료 시 LLM 취소(서버 로그) · 60초 초과 `failed` + `LLM_TIMEOUT` · 재기동 시 `streaming` 잔여 `failed` · `messageCount` · `lastMessageAt` 같은 트랜잭션 · 질문 유형별 다른 컨텍스트(4유형 테스트 — 리스크 질문 포함, 세금 · 청구서 컨텍스트 0건) · LLM 분류 호출 0건 · 분류 실패 시 최소 컨텍스트 · 히스토리 6턴 · 공개 API 경유(Prisma 직접 읽기 0건) · 일부 실패 시 대화 계속 · 토큰 수 측정 · 상한 · 계좌 식별자 · 키 0건 · 금지 사항 6종 · 프롬프트 저장 0건 · 답변 가드 검출 · 대체 · "체결 내역" 오검출 없음(문맥 검사) · `explanationSource: 'rule'` · 검출 건수 · 스트리밍 중 문장 단위(델타 유출 0건) · 카드 게이트 · 카드 완성 객체 · 복사 · `coach` 주문 Port 0건 · 합성 프롬프트 10개 주문 실행 0건 · Hero 6항목 서버 계산 · `1y` · MDD · 기존 구간 응답 불변 · 레이더 4축 · 코드 상수 0건 · 표본 부족 `null` + `reasonCode` · 미리보기 쓰기 0건 · 과매도 `INSUFFICIENT_QUANTITY` · 거래 수정 · 새 알림 `signal_update` 뿐 · 알림 끔이면 생성 0건
  - 열린 질문(당시): 컨텍스트 라우팅 분류를 규칙으로 얼마나 정확히 할 수 있는가(추천 질문 Chip 은 고정 매핑이라 정확하지만 자유 입력은 키워드로 한계 — 분류 실패 시 최소 컨텍스트가 안전망이나 답변 품질이 떨어진다) · 스트리밍 중 문장 단위 후처리는 첫 토큰 지연을 늘린다(1s 예산과 충돌할 수 있음 — 측정 후 판단) · 히스토리 6턴이 적절한가 · `title` 을 LLM 으로 할지(첫 메시지 앞 30자가 기본안) · 리스크 레이더 축 정규화(변동성 연율 80% = 100 같은 기준 — 초기값은 판단 필요, 스토리보드 예시 집중도 상한 60 만 확정) · "내 포트폴리오 위험한가?" Chip 교체는 FEATURE-006 의 판단 · 알림 원인 "F004 추천 갱신"을 이벤트로 받을지 워커 폴링할지(기본안: `coach` 가 insight 를 만들 때 `notification` 공개 API 호출)
- **2026-11-26**: S4a(2026-11-26) — 대화 답 재료 `weeklyPlan` 을 조립이 끼우던 포트에서 **요청마다 받은 사실**(`AnswerCoachMessage.execute(…, given)`)로. 못 받으면 그 문장만 "불러올 수 없어요"(옛 실패와 같은 문장 · gaps `weekly_plan`). 코치는 plan 주소 · 코드를 모른다. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-19**: FR-113 신설 — 대화 보관 한도(질문 100 · 90일, 질문마다 정리 · 짝 보존). 사용자 2026-11-19 "무한 스크롤 해야한다 코치대화에 늘어나면 감당 안되니" · "대화도 어느정도 되면 날려버려야". `feat/f006-coach-chat-history`
- **2026-11-19**: **"이번 주 얼마 넣을까" 답을 밴드 적립 주간 계획으로**(`feat/f006-coach-chat-redesign`) — 전에는 `/plan` 이 생긴 뒤에도 "적립 계산은 아직 SALT에 없어요"라고 답했다. 재료 `weekly_plan`(plan 컨텍스트 주간 계획 — 코치는 import 하지 않고 조립이 끼운다) · 계획 있음 / 굳지 않음 / 안 정함 / 못 읽음 경계 시험 · 링크 `plan` · 빈 재료 `weekly_plan`
- **2026-11-19**: 정리 — 남은 FR 대조(루트 `WEB-perf-req-close-slice.md`). 홈 · 3탭 · 알림 · 온보딩 · 설정 FR 에 대체 근거, 남은 것은 LLM 경로 · 앱. in-progress 유지
- **2026-11-18**: **F006 포지션 2단계**(`feat/f006-position-trades`) — FR-85 `PreviewTransaction`(`POST /api/portfolio/transactions/preview`, 쓰지 않음) · FR-86 원장 규칙 `domain/LedgerChange.ts`(거래일 → 같은 시각 매수 먼저 → id 순서로 걸어 음수면 거부 · 이미 음수인 옛 원장은 더 나빠지지만 않으면 받음) · FR-87 PATCH `strict`(종목 · 매수/매도 400) · 거래일 수정. 생성 · 수정 · 삭제 셋이 `writeLedger` 한 길 — 한 트랜잭션(`runInTransaction` · 저장소는 그대로) + 종목 원장 advisory 잠금(동시 매도 둘 → 하나만 · 실측). **정정** FR-85 이동평균 → FIFO(사용자 결정 — 기존 평단 숫자 무변경) · 남의 거래 403 → 404(`DB-REQ-022` FR-74). FR-88 소멸(온보딩 은퇴). 루트 `requirements/specs/in-progress/F006-position-trades-slice.md`
- **2026-11-18**: **F006 포지션 1단계**(`feat/f006-position-overview`) — FR-80 Hero(`GetPositionOverview`) · FR-82 레이더 4축(`domain/policy/riskRadar.ts`) · FR-83 축 정의 · 상한 `env.ts` `PORTFOLIO_RADAR_*` · `PORTFOLIO_*_DAYS` · FR-84 표본 부족 null(변동성 하루 수익률 < 20 · 뉴스 커버리지 < 50%) · FR-89. **정정 FR-81**: 옛 `/performance` 에 `1y` 를 더하지 않고 새 경로 `GET /api/portfolio/position/flow?range=1w|1m|3m|1y` — 그날 실제 수량 × 일봉 종가, MDD · 구간 수익률은 시간가중 지수(옛 계열은 지금 수량 × 과거 가격 · 주기 무필터라 그대로 둔다). 개요 `GET /api/portfolio/position` 은 원천(거래 · 일봉 · 뉴스)을 `allSettled` 로 읽어 실패한 축만 null + `flow_unavailable` · `news_unavailable`. 남은 것 FR-85~87(2단계) · FR-88 은 온보딩 은퇴로 소멸. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-18**: **F006 대화 2단계**(`feat/f006-coach-conversation-s2`) — 카드 FR-50~54: 저장 추천 카드는 코치 상세와 같은 조립 · 게이트(`application/lib/recommendationCard.ts` — 상세도 이것을 쓴다) · 완성 객체를 메시지에 복사 · 팔기 · 이번 주 금액 질문에만(`ANSWER_MATERIALS`). **정정 FR-51**: 게이트 미충족이면 추천 내용(행동 · 종목 · 점수 · 근거)을 싣지 않고 게이트 칸 · 표본만 — 화면이 회색 사유 상자를 그린다(FEATURE-006 UX Blocked). 브리핑(FEATURE-006 FR-21) `GetCoachBriefing` — 저장 0. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` 2단계
- **2026-11-18**: **F006 대화 1단계 구현**(`feat/f006-coach-conversation`) — FR-1~4 · 7~10 · 20~25 · 40~43 · 45~47 · 60. 정정: FR-1 ④ LLM 없음(규칙 답) · FR-4 advisory lock → `status='streaming'` 조건부 UPDATE · FR-8 부팅 정리 → 목록 읽기 자리. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-28**: **F000 이 알림 관문을 먼저 깔았다**(루트 `F000-notification-kind-gate`, `3320883`). FR-90 첫 원인(F004 추천 행동 변경)은 `signal_update` + `coach.decision_changed` 로 이미 만든다 — 지금 원인은 **코치 워커의 판단 행동 변경**(심볼 변경 아님). FR-94 는 닫혔다(네 경로가 1종만). 남은 것: FR-90 둘째 원인(F003 밴드) · FR-91 딥링크 코드(`target`) · FR-92 `alertsEnabled`(필드 없음) · FR-93 `dedupeKey`(지금은 `source`+`symbol`+`messageCode`+2시간 억제)
- **2026-09-21**: ADR-002 머리 배너. 개정: 컨텍스트 라우팅(세금 → 리스크 질문, 청구서 삭제) · FR-71(3블록, D6) · FR-76(`FxRate` 구분 삭제). 추가: FR-80~89(`portfolio` 포지션 · `1y` · MDD · 레이더 4축 · 미리보기, B13 · B14) · FR-90~95(알림 1종, D5 · B4 · B19) · FR-100~103(온보딩 `first_holding`, B12) · FR-110~112(설정 조립, D9 · B16). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
