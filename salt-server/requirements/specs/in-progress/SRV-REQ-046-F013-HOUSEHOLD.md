---
id: SRV-REQ-046
feature: F013
area: server
kind: API
title: "가계부 > household 서비스(Kotlin, S1) API 정의 · 연동 — 빠른 입력 · 문자 파싱 · 반복 · 봉투 · 착지 구간 · 목표 시계 · 재미"
priority: high
labels: [API 정의, API 연동, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-budget.md
---

## Summary

신규 서비스 household(Kotlin)의 `/api/household/*` 계약을 정의한다. 지출 저장 · 문자 파싱 · 반복 템플릿 · 봉투 · 월말 착지 구간 · 챌린지 · 이야기 카드 · 리볼빙 · 사람 장부를 준다.

입력은 수동(연동 0)이다. 예산은 막지 않는다 — 초과는 숫자로만 말한다. 금액 · 착지 · 지연 일수는 전부 서버가 계산한다.

---

## API Specs

### 지출 · 입력

```
POST /api/household/expenses
POST /api/household/expenses/batch
DELETE /api/household/expenses/:id
GET /api/household/expenses?month=
POST /api/household/parse
GET /api/household/suggestions
PUT /api/household/expenses/:id/feeling
```

- 실제 목록: `GET /expenses?month=` 는 월 화면 응답 `expenses` 로 들어갔다(목록 300건 · 합계는 전부).
- `POST /parse` 는 `mode=line` · `mode=messages`.

### 반복 템플릿

```
GET/POST /api/household/templates
PUT/DELETE /api/household/templates/:id
POST /api/household/occurrences/:id/confirm|skip
```

### 월 화면 · 마감 · 예산 · 홈

```
GET /api/household/month/:ym
POST /api/household/month/:ym/close
GET/PUT /api/household/budget
GET /api/household/home-card
GET /api/household/story/{period}
```

#### Error — 이야기 카드

| 코드 | 경우 |
|---|---|
| 400 `STORY_PERIOD_FUTURE` | 미래 기간 |
| 400 `STORY_PERIOD_INVALID` | 형식(`YYYY-MM` · `YYYY`)이 틀림 |

### 챌린지 · 무지출 · 근무 시간

```
GET/POST /api/household/challenges
POST /api/household/challenges/:id/end
/api/household/challenges/:id/days/:date
/api/household/challenges/:id/savings
GET|DELETE /api/household/challenge-savings/:id
PUT /api/household/challenge-savings/:id/contribution
PUT/DELETE /api/household/no-spend/:date
GET/PUT /api/household/settings/work-hours
```

### 고정비 · 분류 · 사람 장부 · 리볼빙

```
POST /api/household/fixed-costs/hide
POST /api/household/fixed-costs/show
GET/POST /api/household/categories
PUT/DELETE /api/household/categories/:key
```

- 고정비 후보 목록은 월 화면 `fixedCosts`(S1e).
- 사람 장부 · 경조사 봉투 · 리볼빙은 `RevolvingPeopleController`.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `FIXED_COST_KEY_INVALID` | 서버가 준 키가 아닐 때 |
| 400 `BUDGET_SPLIT_OVER_INCOME` | 통장 셋의 합이 소득보다 클 때 |
| 409 | 챌린지 진행 · 예정 5개 상한 · 보탠 아낀 돈 지우기 · 다른 목표로 보탠 재시도 · 끝낸 명세서 고치기 · 끝내지 않은 명세서 5장 상한 · 같은 이름 분류 · 한 번 더 답 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 목표 시계(FR-1) | 서버가 아니라 BFF 가 붙인다(서비스 간 동기 호출 0). 저장 응답에는 그 분류의 봉투 · 이번 달 합 · `savedTotal`. 50ms 대신 BFF 300ms 예산을 넘으면 `goalClock:"pending"`. 저축 조회 `SRV-REQ-045` FR-17 |
| 결제 문자(FR-4) | 카드번호 · 이름 · 누적 금액 패턴은 파싱 전에 마스킹. 원문은 요청 메모리에서만 · 로그 0 · 저장 0 · 예외 메시지 0. 저장 전 후보 목록만 반환. 취소 문자는 버린다 |
| 한 줄 파싱(FR-3) | 금액은 정규식으로 확정(만 · 천 · 쉼표 · 영문 뒤 숫자 제외). 분류는 최근 같은 가맹점 → 낱말 표. LLM 0(실패해도 저장을 막지 않는다) |
| 사용자 분류(FR-22) | 이름 1~12자 · 묶음(`needs` · `wants`) · 보관 안 한 것 20개. 키는 서버가 짓는다(`u_` + 12자리) |

### 2. 응답 → 화면 매핑

| 항목 | 값 |
|---|---|
| 최근 항목(FR-2) | 사용자 최근 30일 가맹점 횟수 순 8개 + 마지막 분류 · 금액 |
| 대략 합계(FR-6) | `precision:approx` 는 `inputKind approx` 에서만(DB CHECK 와 같은 뜻). 월 통계에서 정확/대략 분리 |
| 봉투(FR-7) | 남은 금액 음수 그대로 · 하루 가용액(내림, 0 이하면 0). 경고 · 차단 필드 0. 방식 `50_30_20` · `envelope` · `account_split` |
| 통장 쪼개기(FR-7) | 소득 + 생활비 · 저축 · 비상금 통장(0 이면 빈 칸). 셋의 합 > 소득이면 400. 급여 통장 몫 `salaryShare` = 소득 − 셋(저장 안 함). 반복 템플릿 지출 = 급여 통장, 나머지 = 생활비 통장. 저축 · 비상금은 지출이 들지 않는 칸 |
| 월말 착지(FR-8) | 오늘 시작 기준: 어제까지 + 아직 확인 안 한 예정 + 변동 분포. 변동 표본에서 템플릿 지출을 뺀다. 남은 날 ≤ 7 이면 연속 창 합 분위, 더 길면 요일 평균 합 ± 1.2816 × sd(7일 합) × √(R/7). 14일 미만이면 `history_short`. 말일에도 구간(`month_over` 는 계약 값만). `landing_issued` 기록(이벤트에 `scheduled`) · 지난달 같은 날짜 적중 |
| 월 마감(FR-9) | 리뷰 3문항(키 `satisfied` · `try_next` · `known_next`, 300자, 비워도 닫힘, 점수 0). 닫을 수 있는 달 = 지난 달 + 이번 달 마지막 3일. 처음 닫을 때 그달 예산 사본. 다시 내면 답만. `MonthClosed` 처음 한 번 |
| 할부 · 리볼빙(FR-10) | 할부: 첫 청구는 산 다음 달 · 원 단위 나머지는 첫 달 · 회차 합 = 원거래 · 앞으로 6개월은 그 달 끝까지 산 할부만. 리볼빙: 명세서 한 장(이월 잔액 1원~1억 · 약정결제비율 10~100 정수 · 연 수수료율 0 초과 20 이하 소수 둘째 자리 · 명세서 달 = 이번 달~6개월 전 · 이름 20자). 추정은 다음 달부터 6개월, 청구 = 잔액 × 비율(원 미만 버림 · 1원도 못 줄면 남은 잔액 전부) + 잔액 × 연율 × 넘어가 있던 달 일수 ÷ 365(윤년 366, 원 미만 버림). 새로 쓰는 돈 0 가정(`assumption: no_new_use`). 월 화면 `revolving` 띠(지출 합에 더하지 않음 · 6개월 지나면 `stale` · 끝낸 달부터 빠짐). 지시 · 경고 칸 0 · 이벤트 · 로그 0 |
| 공제 계기판(FR-11) | 총급여(사용자 입력) 25% 문턱 · 결제수단별 추정. 공제율 · 한도는 content 파라미터 · 기준 연도, `estimate:true`. S2 content 뒤 |
| 고정비(FR-12) | 후보는 저장하지 않고 표본(가맹점 있는 정확한 직접 입력 120일)에서 센다. 간격 25~35일 · 세 번 이상 · 마지막 회차 40일 안 · 이웃 30% 안 비슷한 금액 · 숨긴 키 · 템플릿 이름 키 제외 · 오름 = 앞 회차보다 5% 이상(아니면 `increase` null) · 이번 달 화면에만 |
| 이상치(FR-12) | 그달 앞 90일 분류 중앙값(`percentile_disc`)의 3배 이상 · 표본 5개 이상 · 정확한 직접 입력만. 응답은 그 중앙값 하나(`typicalAmount`, 배수 · 평가 0) |
| 감정 태그(FR-13) | 지출당 하나(`stress` · `reward` · `boredom`) + 산 직후 만족(선택 1~5). 저장 때 같이(`emotion` · `feltNow`) 또는 `PUT …/feeling`. 다음 날 ~ 7일 한 번 묻기(두 번째 409, 당일 400). 거울 = 그 달 태그별 1~5점 건수(분포만, 평균 · 점수 0, 이벤트 · 로그 0) |
| 사람 장부(FR-14) | 이름(20자 · 민감 정보) · 준 돈/받은 돈 · 어떤 일 7(키만) · 날(2000-01-01~오늘) · 메모 100 · 해 목록 · 사람별 합(차액 칸 0). 해 경조사 봉투(한 해 금액 · 남은 금액 = 봉투 − 그해 준 합, 음수 가능 · 해 2000~내년). 이벤트 · 로그 · 이야기 카드 0 |
| 근무 시간(FR-15) | 시급 또는 월급 ÷ 월 근로시간(기본 209)(사용자 입력). 켰을 때만 근무 분(지출 · 저장 합 · 달 합, 분 반올림 한 번). 끄면 급여 남김. 저장 응답 `savedWorkMinutes` |
| 무지출일(FR-16) | 사용자가 "안 쓴 날" 표시(지출 있는 날 400 · 멱등). 달력 칸 상태 future · spent · no_spend · blank + `markable` · `weekday`. 표시 뒤 지출이면 숨김. 연속 일수 0. 챌린지 스티커: "한 날"은 표시한 날만(기간 안 · 오늘까지 · 그만둔 날까지), 달력 칸에 상태와 따로(`challenge`), 개수만(`challengeDays`) |
| 영수증 인식(FR-17) | 보류(Could, 한국어 정확도 실측 뒤 별도 REQ) |
| 홈 카드(FR-18) | 이번 달 지출 · 건수 · 예산 남은 금액 · 착지 |
| 챌린지(FR-19) | 이름(1~40자) · 기간(1~92일, 시작 오늘~30일 뒤). 진행 · 예정 5개 상한(409 — 잠그지 않음). 상태 `active` · `ended`(실패 0) · 단계 `upcoming` · `running` · `ended`(기간 지남 = 그만둠). 그만두기 멱등. 아낀 돈(원 단위 · 1천만 원 · 메모 100자 · 기간 안). 보탠 것은 못 지움(409). 목표에 보태기: 서비스 간 호출 0 — 읽기 `GET /challenge-savings/:id` 와 "보탰다" `PUT …/contribution` 만 두고 저축 적립은 BFF 가 부른다(`saved_by_challenge`) |
| 이야기 카드(FR-20) | 줄은 사실만(쓴 돈 · 가장 많이 쓴 분류 몫 % · 가장 많이 쓴 달(해 · 달 둘 이상) · 안 쓴 날 · 챌린지 한 날 · 아낀 돈 · 기분 남긴 수). 값이 없으면 줄 없음. 볼 수 있는 날 = 월 마감 규칙(아니면 `readyOn`). 저장 · 이벤트 0. 금액은 그대로(가림은 화면). 공유 이미지는 금액 가림이 기본 |
| 보관한 분류(FR-22) | 보관(지우기 — 지난 지출 · 봉투 · 템플릿 이름은 남는다). 보관한 분류로 새 지출 · 새 봉투 · 새 템플릿은 400(지금 예산에 이미 있던 봉투 · 고치는 템플릿이 이미 든 분류는 받음). 제안은 보관한 분류를 내지 않음. 이름 · 묶음 고치기는 다른 보관 안 한 분류와 같은 이름이면 409 |

### 3. 조회 동작

| 항목 | 내용 |
|---|---|
| 반복 템플릿(FR-5) | 매달 하나 · `day_of_month` 짧은 달은 말일 · 상한 30. 예정 행 달마다 하나. 워커 매시 5분(ShedLock, `INSERT … SELECT … ON CONFLICT` 한 문장 — 놓친 회차를 다음 시간이 메운다). 확인 필요 없는 템플릿만 예정일에 지출로. 확인 전에는 착지 계산에 "예정"으로만 |
| 지출 삭제(FR-1) | 확인한 지출도 같은 길(`ExpenseWriter` — 이벤트 · 착지 발행 · 봉투). 지우면 이어진 예정 행을 먼저 "예정"으로 되돌린다 |
| 발행(FR-21) | `ExpenseRecorded`(`category` 에 사용자 분류 키 — 이름 0) · `MonthClosed`(답 글 0) · `FixedCostIncreased`(이번에 적은 지출이 후보의 마지막 회차이고 올랐을 때 `fixed_cost_increase` `ON CONFLICT DO NOTHING` 이 넣었을 때만 — 가맹점 · 달마다 한 번 · 본문에 가맹점 · 메모 0) · `LandingIssued`(채점 `FC-REQ-024`) |

### 4. Empty / Error

| 대상 | 동작 |
|---|---|
| 예산 초과 | 응답에 경고 · 차단 필드 0 |
| 목표 시계 못 받음 | `goalClock:"pending"` |
| 구간 이력 부족 | `history_short` |

### 5. 쿼리 수(종단 테스트 고정)

| 화면 | 쿼리 |
|---|---|
| 월 화면 | 24(마감 · 예정 · 할부 · 태그 · 달력 · 설정 · 표본 · 분류 표 · 명세서 · 착지 적중 포함) |
| 저장 | 11/10(가맹점 있는 직접 입력은 +3, 오르면 기록 · 아웃박스) |
| 홈 카드 | 6 |
| 챌린지 목록 | 4 |
| 이야기 카드 | 6 |
| 사람 장부 | 4 |
| 리볼빙 목록 | 2 |

### 6. 계약 영향

- DB `DB-REQ-038` · BFF `BFF-REQ-048` · 프론트 `FE-REQ-057` · 휴대폰 F019 `/m`(`ADR-012`) · savings `SRV-REQ-045` FR-17

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현(S1a, `requirements/specs/done/MONEY-S1-household-entry-slice.md`): FR-1 `RecordExpenses` · `POST /expenses` · `/expenses/batch`. FR-2 `GET /suggestions`. FR-3 `POST /parse` mode=line. FR-4 `InputParser.messages` · mode=messages. FR-6 `Expense.create` · `monthSummary`. FR-7 `BudgetMath` · `GET/PUT /budget`. FR-8 `LandingEngine` · `GET /month/:ym`. FR-18 `GET /home-card`. FR-21 `OutboxHouseholdEvents`
  - 구현(S1b, `requirements/specs/done/MONEY-S1b-household-month-slice.md`): FR-5 `RecurringTemplate` · `RunRecurring` · `RecurringWorker` · `GET/POST/PUT/DELETE /templates` · `POST /occurrences/:id/confirm|skip`. FR-8 `LandingEngine.project(scheduled)` · `LandingReader`. FR-9 `CloseMonth` · `POST /month/:ym/close` · 월 화면 `close` · `closable`. FR-10 `InstallmentPlan` · `InstallmentMath.band` · 월 화면 `installments`. FR-1 `DeleteExpense`. 쿼리 월 11(+ 마감 1 · 예정 1 · 할부 1) · 저장 10/9 · 홈 카드 6. EXPLAIN 사용자별 셋 0.05ms 아래, 워커 쿼리 템플릿 2만에서 4ms(로컬 운영 DB, 행 넣고 롤백)
  - 구현(S1c, `requirements/specs/done/MONEY-S1c-household-mirror-slice.md`): FR-13 `Feeling.kt` · `TagFeeling` · `AnswerNextDay` · `GET /month/:ym` `feelings`(`INSERT … SELECT … ON CONFLICT` 한 문장 · 답 · 넘김 조건부 UPDATE). FR-15 `WorkHours.kt` · `GET/PUT /settings/work-hours`(거절 표 9). FR-16 `Calendar.kt` · `PUT/DELETE /no-spend/:date` · 월 화면 `calendar`. 쿼리 월 11 → 16 · 저장 10/9 → 11/10 · 홈 카드 6. EXPLAIN 넷 다 인덱스 · 0.08ms 아래(행 2만 넣고 롤백)
  - 구현(S1d, `requirements/specs/done/MONEY-S1d-household-challenge-slice.md`): FR-19 `Challenge.kt` · `ChallengeUseCases.kt` · `ChallengeController`(`/challenges` · `/challenges/:id/end` · `/challenges/:id/days/:date` · `/challenges/:id/savings` · `/challenge-savings/:id`(GET · DELETE) · `/challenge-savings/:id/contribution`). 챌린지 스티커 `CalendarRules.month(challengeDays)`. `GetChallengeSaving` · `MarkSavingContributed`. 쿼리 월 16 → 17 · 챌린지 목록 4. EXPLAIN 다섯 다 인덱스 · 0.2ms 아래
  - 구현(S1e, `requirements/specs/done/MONEY-S1e-household-fixed-cost-slice.md`): FR-12 `FixedCost.kt` `FixedCostRules` · `FixedCostReader` · `UnusualRules` · `POST /fixed-costs/hide` · `/show` · 월 화면 `fixedCosts` · `expenses[].typicalAmount`. FR-21 `FixedCostWatcher` · `ExpenseWriter.afterInsert` · `contracts/events/household.FixedCostIncreased.json`(가맹점 있는 직접 입력이 없으면 쿼리 0). 쿼리 월 17 → 21(표본 · 숨긴 키 · 템플릿 이름 · 분류 기준) · 저장(가맹점 없음) 11/10 · 홈 6. EXPLAIN 표본 부분 인덱스 0.055ms · 기준 0.037ms
  - 구현(S1f, `requirements/specs/done/MONEY-S1f-household-categories-accounts-slice.md`): FR-22 `Categories.kt` · `CategoryUseCases.kt` · `CategoryController`(`/categories`) · `JooqCustomCategories` · `CategoryBook`(기본 12 + `u_` 난수 12자리, 같은 `expense.category` 열 · 넣기 한 문장 — 상한 · 같은 이름은 문장 안, 못 넣었으면 그 뒤 읽어 409 두 코드). FR-7 `account_split` `Budget.kt` `Accounts` · `BudgetMath.envelopes(budget, summary, book)` · 월 합 `templateSpent`. 이벤트 `contracts/events/household.ExpenseRecorded.json`(`SRV-REQ-044`). 쿼리 월 21 → 22(분류 표) · 저장 11/10 · 홈 6(내 분류 꼴 키를 적거나 50/30/20 이면 +1). EXPLAIN 월 합 0.084ms · 분류 표 0.014ms
  - 구현(S1g, `requirements/specs/done/MONEY-S1g-household-story-slice.md`): FR-20 `Story.kt` `StoryRules` · `GetStory` · `StoryController` · `JooqStories`(같은 합이면 분류 표 순서 · 앞 달 · 스티커 뒤 지출 날은 안 쓴 날에서 빠짐). 쿼리 이야기 카드 6(지출 묶음 한 문장 · 스티커 · 챌린지 날 · 아낀 돈 · 기분 수 · 분류 표) · 월 22. EXPLAIN 지출 묶음 0.068ms · 아낀 돈(V7 인덱스) 0.124ms · 기분 수 0.312ms
  - 구현(S1h, `requirements/specs/done/MONEY-S1h-household-revolving-people-slice.md`): FR-10 리볼빙 `Revolving.kt` `RevolvingMath` · `ListRevolving` 등 넷 · `RevolvingPeopleController` · `JooqRevolvingPlans`. FR-14 `People.kt` · `GetPeople` 등 다섯 · `JooqPersonEntries` · `JooqOccasionEnvelopes`. 쿼리 월 22 → 23(명세서 1) · 사람 장부 4(사람별 합 · 줄 · 봉투 · 그해 준 합) · 리볼빙 목록 2. EXPLAIN 사람별 합 0.100ms · 해 줄 0.009ms · 한 사람 0.044ms · 명세서 0.022ms
  - 구현(세부): 목표 시계 못 받으면 `pending`. `precision approx` · 챌린지 적립 `source=saved_by_challenge`. 보관한 분류를 다시 보관하면 404. 변동 표본 날별 합은 `FILTER` 한 문장, 사람별 합은 `GROUP BY` 한 문장. `ExpenseRecorded.category` 에 사용자 분류 키(이름 0). 슬라이스 `MONEY-S1e-household-fixed-cost-slice.md` · `MONEY-S1f-household-categories-accounts-slice.md` · `MONEY-S1g-household-story-slice.md`
  - 구현(2026-11-18 O4): 월 화면 쿼리 23 → 24(`coverage`)
  - 확인(수용 기준): 결제 문자 원문이 DB · 로그 · 추적에 0(로그 캡처 테스트). 예산 초과 응답에 경고 · 차단 필드 0. 카드사 문자 표본 파싱 테스트(마스킹 포함). 착지 구간 백테스트(지난 3개월 표본) — 2026-11-04 생활 꼴 셋 흉내(고정 난수) 3개월 79.7%(220/276) · 36개월 82.1%(꾸준형 74.7 · 주말형 79.0 · 월세형 92.4) · `LandingBacktestSpec`(실사용 표본은 채점 `FC-REQ-024` 이 이어 본다)
  - 확인(규정 대조 2026-11-05, 카드사 약관 안내 · 감독 당국 개선안): 청구 = 약정 적용 금액 × 약정결제비율 + 이월 · 약정결제비율 = 최소결제비율(신용도별 10% 이상)~100% 1% 단위 · 수수료 = 이월 잔액 × 수수료율 × 일수 ÷ 365(윤년 366) · 법정 최고금리 연 20% · 이름은 "리볼빙(일부결제금액이월약정)"("최소결제" · "일부만 결제" 금지) · 3개월 이상 쓸 때의 결제 부담을 보이는 방향. 결제일을 모르므로 달 단위 근사 — 화면 문장에 "실제 청구는 카드사 명세서"
  - 정정(S1a 리뷰): FR-1 의 "50ms 타임아웃"은 BFF 300ms 예산으로, FR-3 의 LLM 제안은 LLM 0(판단 5)으로. FR-8 은 "첫 저장일~어제 날별 합의 연속 창 합 10 · 90% 분위 × 오늘 포함 남은 날"이었다(`5e5894dd` 로 정정). 말일 `month_over` 는 계약 값만
  - 정정: FR-5 "일 1회 워커"는 매시 5분 워커로(놓친 회차를 다음 시간이 메움). FR-10 리볼빙은 S1c → S1d → S1e → S1f → S1g → S1h 로 미뤄졌다가 S1h 에 닫힘. FR-15 시급은 사용자 입력(2026-11-04 정정)
  - 이전 값(FR-7): `account_split`(통장 쪼개기 이름표)은 S1b 에서 S1c · S1f 로 미뤄졌다가 done 2026-11-05 S1f
  - 이전 값(계약 영향): 휴대폰 소비처는 `RN-REQ-034` 였다 → F019 `/m` · `ADR-012`
  - 배경: FEATURE-013 FR 대응 — FR-1↔FR-1 · 8, FR-2↔FR-1, FR-3↔FR-2, FR-4↔FR-3, FR-5↔FR-4, FR-6↔FR-5, FR-7↔FR-6, FR-8↔FR-7, FR-9↔FR-9, FR-10~15↔FR-10~15, FR-16↔FR-16 · 20, FR-17↔FR-17, FR-18↔FR-18, FR-19↔FR-19, FR-20↔FR-21, FR-22↔FR-6
- **2026-11-18**: FR-8 이어서(O4) — 월 화면 `coverage`(쌓인 착지 적중 — 예측 집계, 6개월 판정 10 이상) · `coverageReason`(history_short · unavailable · not_current_month). export 뷰 `v_landing_outcome_export` 의 판정식이 `LandingEngine.track` 과 같음을 E2E 가 4경계로 묶는다. 월 화면 쿼리 23 → 24. 루트 `requirements/specs/in-progress/MONEY-O4-personal-projection-scoring-slice.md`
- **2026-11-12**: 서버 S3c 내 데이터(짝 — 루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): 가계부 조립에 `PersonalData` 빈 · `HouseholdUserRows`(표 20 · 연쇄 아닌 FK 순서). 이 REQ 몫 기능 변경 0
- **2026-11-05**: 금융 팁 S2d(루트 `requirements/specs/done/MONEY-S2d-tips-my-numbers-slice.md`) — 이 REQ 에 걸린 몫(둘째): **계약 무변경 · 새 소비자** — BFF 금융 팁 내 숫자가 `GET /api/household/settings/work-hours`(FR-15) 를 읽는다. 켜 둔 급여만 쓰고 끈 칸은 `not_set` — 사용자가 끈 값을 다른 화면이 쓰지 않는다
- **2026-11-05**: 금융 팁 S2d(루트 `requirements/specs/done/MONEY-S2d-tips-my-numbers-slice.md`) — 이 REQ 에 걸린 몫: 가계부 이벤트 어댑터 주석 — `FixedCostIncreased` 의 "구독 예정" → **구독**(content — 주거 분류만 신호, 분류 · 시각만 읽는다). 코드 · 계약 필드 무변경 (`1a85dd2b`)
- **2026-11-05**: 금융 팁 S2b(루트 `requirements/specs/done/MONEY-S2b-tips-quiz-diff-slice.md`) — 이 REQ 에 걸린 몫: 가계부 이벤트 어댑터 주석 한 줄 — `FixedCostIncreased` 구독은 ~~금융 팁 S2b~~ 금융 팁 S2d(S2b 는 퀴즈 · 줄 diff 로 좁혔다). 코드 · 계약 무변경 (`a1938bb2`)
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`) — 가계부 이벤트 어댑터 주석 한 줄 — `FixedCostIncreased` 구독은 금융 팁 S2b(S2a 는 저축 두 이벤트만). 코드 · 계약 무변경
- **2026-11-05**: 가계부 S1h — FR-10 리볼빙 · FR-14 사람 장부 done(`f998f36d`) — 남은 것 FR-11 공제(S2 content 뒤). 도메인 테스트 +7(76) · 종단 +2(33) · 쿼리 월 23. 파싱 로그 검사 우연 실패 고침(`d782ecdf` — 카드 번호를 괄호까지) · 주석 `MonthClose.kt` 의 낡은 S1h 포인터
- **2026-11-05**: 가계부 S1g — FR-20 이야기 카드 done(`2c31ce55`). 도메인 테스트 +8(69) · 종단 +1(31) · 쿼리 6. 범위를 다시 나눴다 — 사람 장부 · 리볼빙은 S1h · 옛 "S1g" 포인터 정정 · 주석 `MonthClose.kt`(`ef543fd4`)
- **2026-11-05**: `a45d4cd5` — 지금 예산에 있던 봉투는 그 분류를 보관해도 다시 저장된다(`Budget.envelopes(keep)` · 보관 키가 들어왔을 때만 지금 예산을 읽음). 사용자 "베스트케이스로" — 한계 기록을 닫음. 도메인 · 종단 테스트 한 줄씩
- **2026-11-05**: 가계부 S1f 확인 단계 — 서버 코드 변경 0 · 종단 테스트 +1(30 — 보관한 분류 템플릿, `7961a322`). 최종 HEAD `./gradlew check` 다시 통과 · 보관한 분류가 든 템플릿 고치기 200 · 새 템플릿 400(실스택) · 한계 기록: 보관한 분류의 고정비 후보 "매달 적기로" 400
- **2026-11-05**: 가계부 S1f — FR-22 사용자 분류 신설 · done · FR-7 `account_split` done(`96c7c5b4`). 도메인 테스트 +8 · 종단 +3(29) · 쿼리 수 월 22. 범위를 다시 나눴다 — 사람 장부 · 이야기 카드 · 리볼빙은 S1g · 옛 "S1f" 포인터 정정(주석 `MonthClose.kt` 도 같은 커밋)
- **2026-11-04**: 가계부 S1e — FR-12 고정비 · 이상치 · FR-21 `FixedCostIncreased` done(`98895870`, FR-21 전부 닫힘). 도메인 테스트 +9 · 종단 +2(26) · 쿼리 수 월 21. 범위를 다시 나눴다 — 사람 장부 · 이야기 카드 · 리볼빙 · 통장 쪼개기 · 사용자 분류는 S1f · 같은 커밋에서 주석의 낡은 "S1e" → S1f
- **2026-11-04**: `7eb8004d` — 주석의 낡은 "S1d"(사용자 분류 · 통장 쪼개기 · 리볼빙 · 고정비 감지 → S1e). 적용된 V3 SQL 주석("챌린지 스티커는 S1d 에 kind")은 체크섬 때문에 그대로 — 실제는 `challenge_day` 표(V4)
- **2026-11-04**: 가계부 S1d — FR-19 챌린지 · FR-16 챌린지 스티커 done(`8d0e2723`). 도메인 테스트 +7(44) · 종단 테스트 +3(24) · 쿼리 수 월 17. 범위를 다시 나눴다 — 사람 장부 · 이야기 카드 · 고정비 · 리볼빙 · 통장 쪼개기 · 사용자 분류는 S1e
- **2026-11-04**: `672f892d` — 주석의 낡은 "S1c"(사용자 분류 · 통장 쪼개기 · 리볼빙 · 고정비 감지 → S1d). 적용된 V1~V3 SQL 주석은 체크섬 때문에 그대로
- **2026-11-04**: 가계부 S1c — FR-13 · 15 · 16(무지출) done(`dd330297`). 도메인 테스트 +7(37) · 종단 테스트 +4(21) · 쿼리 수 월 16 · 저장 11/10
- **2026-11-04**: `922cd25a` — 주석 · 이벤트 설명의 낡은 "S1b"(사용자 분류 · 통장 쪼개기 → S1c, 저축 구독 → 저축 S2). 적용된 V1 · V2 주석은 체크섬 때문에 그대로
- **2026-11-04**: 가계부 S1b — FR-5 · 9 · 10(할부) done · FR-8 개정(예정 더함 · 템플릿 표본 제외) · FR-21 `MonthClosed`(`a32d349e`). 도메인 테스트 +10 · 종단 테스트 +5(17)
- **2026-11-04**: `5e5894dd` — 백테스트에서 구간이 이름표보다 좁았다(36개월 67.9%) → 긴 남은 기간 정규 근사로 82.1%. 수용 기준 4/4 · 쿼리 수 종단 테스트(월 8 · 저장 9/8 · 홈 5)
- **2026-11-04**: 리뷰(high) 1회 반영 `85512af5` — 착지 "오늘 시작 기준"(어제까지 + 오늘 포함 남은 날 — 그날 첫 저장 발행이 그날 나머지를 놓치던 것 · 말일 한 점) · 표본 시작 = 첫 저장일 · `1만2000` · `1,200만` · 소수 원 거절. 재리뷰 없음(규칙: 리뷰는 슬라이스당 1회)
- **2026-11-04**: 가계부 S1a — in-progress. Kotlin `services/household` 첫 판(`63146ddf`) · FR-1~4 · 6~8 · 18 · 21 일부. 목표 시계는 BFF 조립(`b162ac6f`) + 저축 조회(`a16356f6`). 수용 기준 3/4(백테스트는 3개월 표본 뒤)
- **2026-10-30**: 신규(to-do)
