---
id: SRV-REQ-045
feature: F012
area: server
kind: API
title: "저축 > savings 서비스(Kotlin, S1) API 정의 · 연동 — 양방향 계산 · 도달 구간 · 저울 · 이정표 · 실물 환산 · 재미 상태"
priority: high
labels: [API 정의, API 연동, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goals.md
---

## Summary

`modules/goals`(601줄)를 옮긴 savings 서비스(Kotlin)의 `/api/savings/*` 계약을 정의한다. 목표를 계산기로 만들고, 목록 · 상세 · 적립 · 저울 · 비상시 비교 · 요약 띠 · 홈 카드를 준다.

모든 금액 · 날짜 · 구간은 이 서비스가 계산한다. 프론트 계산은 0이다. 서버 문장은 상태 키만 내리고, 화면이 중립 문구로 바꾼다.

---

## API Specs

### 목표

- `GET /api/savings/goals` — 목록.
- `POST /api/savings/goals` — 만들기.
- `GET /api/savings/goals/:id` — 상세.
- `PUT /api/savings/goals/plans` — 저울 확정(월 적립 변경 저장).

```
GET /api/savings/goals
POST /api/savings/goals
GET /api/savings/goals/:id
PUT /api/savings/goals/plans
```

- 목록 · 상세 응답 칸: `scene` · `stampCount` · `postcard` · `unitLine` · `planMeetsDeadline`. 상세는 `missedMonths` · `units` · `unitLimit` 도 있다.

### 계산 · 적립

- 저장 없는 계산: `POST /api/savings/calculate`(만들기 화면 디바운스 자리, 스펙 API 목록 밖).
- 적립 단건: `POST /api/savings/goals/:id/deposits`.
- 나눠 넣기: `POST /api/savings/deposits/split`.
- 챌린지 아낀 돈 보태기: `POST /api/savings/goals/:id/challenge-deposits`.

```
POST /api/savings/calculate
POST /api/savings/goals/:id/deposits
POST /api/savings/deposits/split
POST /api/savings/goals/:id/challenge-deposits
```

#### Error

| 코드 | 경우 |
|---|---|
| 409 `DEPOSIT_SOURCE_USED` | 챌린지 아낀 돈 하나에 한 번만 쓸 수 있다. 같은 목표 재시도는 새로 쓰지 않고 지금 상세를 준다. 다른 목표 · 다른 사용자는 409 |

### 저울 · 비상시 · 실물 단위

- 저울: `POST /api/savings/simulate`(저장하지 않음).
- 비상시 비교: `POST /api/savings/goals/:id/emergency-compare`.
- 실물 단위 만들기 · 지우기: 목표당 3개.

```
POST /api/savings/simulate
POST /api/savings/goals/:id/emergency-compare
POST /api/savings/goals/:id/units
DELETE /api/savings/goals/:id/units/:unitId
```

#### Error — 비상시 비교

| 코드 | 경우 |
|---|---|
| `EMERGENCY_AMOUNT_TOO_SMALL` · `EMERGENCY_AMOUNT_INVALID` · `EMERGENCY_AMOUNT_NOT_WHOLE` | 도메인 사유 코드(`EMERGENCY_*`). 범위 밖 · 소수 원금 · 원 단위 아님 |

### 요약 · 홈 · 목표 시계 · 공동

- `GET /api/savings/overview` — 목록 요약 띠(FR-20, 더하기만 — `FE-REQ-060` 2단계).
- `GET /api/savings/home-card` — 홈 요약 카드 숫자.
- `GET /api/savings/goal-clock?amount=` — 가계부 응답용 조회.
- `POST /api/savings/goals/:id/members` — 공동 목표(아직 없음).
- `GET /api/savings/goals/:id/delay?amount=` 는 목록 칸이 아니라 위 `goal-clock` 으로 대신한다.

```
GET /api/savings/overview
GET /api/savings/home-card
GET /api/savings/goal-clock?amount=
POST /api/savings/goals/:id/members
```

#### Error — goal-clock

| 코드 | 경우 |
|---|---|
| 400 `CLOCK_AMOUNT_INVALID` | 금액 상한 10억을 넘을 때 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 옛 경로 | 옛 `/api/goals*` · `POST /api/goals/:id/savings` 는 다시 만들지 않고 은퇴(BFF 410)(FR-1). 스위치 `BFF-REQ-045` |
| 데이터 이전 | 관리자 SQL 로 가져오기(`salt-platform/db/savings-import.sql`). 소비처 셋(셸 화면 · 홈 카드 · 온보딩 프로브)을 같은 슬라이스에서 옮겨 쓰기 경로가 둘인 기간 0 |
| 나눠 넣기 | 한 요청 여러 목표, 합계 = 나눈 합, 같은 목표 두 번 거부, 2개 이상. 목표 행 잠금(id 순)(FR-4) |
| 저울 | 진행 중 목표만. 바꾸지 않은 목표도 행으로. 합계 전후. 300ms(FR-7) |

### 2. 응답 → 화면 매핑

| 칸 | 값 |
|---|---|
| 템플릿(FR-2) | 7종 + 기준선(금액 · 출처 · 기준 연도). 원문 대조 전 숫자는 `verified:false` 로 내려 화면이 "미확인" 표시. 지금은 금액을 내리지 않는다(`baseline: null` + `baselineReason: unverified_source`) |
| 양방향 계산(FR-3) | 금액+기한 → 월 적립액(원 단위 올림) / 금액+월 적립액 → 도달 월. 세후 단리 15.4%(content 파라미터 선택, 사본 전은 상수) · 기준일. 경계: 기한 이번 달 · 지남 · 금액 0 · 이미 달성 · 100년 |
| 도달 구간(FR-5) | 다 찬 달 3개월 이상: 월 적립 10 · 90% 분위 → 늦은 · 빠른 끝(빈 달 0 · 이번 달 제외 · 가져온 잔액 제외). 미만 `plan_only` + 이유. 늦은 끝이 없으면 하위 10% 0 → `slow_side_open`, 아니면 `not_reachable`. 만들기 · 적립 때만 `projection_issued` 행 + `savings.ProjectionIssued`. 조회는 늘 지금 기준 재계산 |
| 적중 이력(FR-6) | 예측 집계 뷰를 요청 때 읽어 `track`(판정 수 · 맞은 수 · 사람 수 · 명목) 또는 `trackReason`(`history_short` · `unavailable`) |
| 이번 달 이정표(FR-8) | 넣은 돈 · 계획 · 차이 · 상태 키(`no_plan` · `under_plan` · `plan_met`). 서버 문장 0(키만 — 칭찬 · 재촉 · 명령형 0) |
| 프레임(FR-9) | 진척 50% 기준 `frame:"saved"\|"remaining"` |
| 오늘 돈(FR-10) | `todayMoney`(as-of 기준 달 · 값어치 · 같은 값어치 · 변화율 · 이유) — 공식 물가지수(forecast 수집 사본) 기준 |
| 놓친 달(FR-11) | 건너뛴 달 수 · 계획 도달 이동 달. 만든 달은 넣었을 때만 센다 |
| 비상시 비교(FR-12) | 꺼내기(계획 도달 이동 달 · 모은 돈 이하) vs 원리금 균등 대출(사용자 입력 금리). 총액(원금 + 정확 이자)을 n 달에 원 단위로 나눈다(처음 k개월 +1원, 총액 < 달 수면 대출 칸만 null). 반올림은 총액에서 한 번. 상품 · 링크 0. 가정 키 `loan_paid_outside_goal`. `loan` nullable + `loanReason` |
| 제도 파라미터(FR-13) | `content.PolicyParamChanged` 구독 사본으로 계산(청약 인정액 · 기여금). 상품 안내 0 |
| 공동 목표(FR-14) | 두 사람 초대 · 합의 비율 vs 실제 기여 비율 · 이모지 반응(앱 문구 없음) |
| 홈 카드(FR-15) | `HomeSummaryCard` 숫자(목표 수 · 진행 중 · 모은 돈 · 진척 최대 진행 중 목표). 포맷은 BFF 카드 계약 |
| 재미 상태(FR-16) | 장면 단계(템플릿 5종 · 10칸 내림, 서버 계산) · 실물 환산(사용자 단위 × 단가, 목표당 3 · 내림) · 도장(1 + 직접 넣은 적립) · 엽서(걸린 일수 · 적립 횟수, 달성 시). 템플릿 단위 · 엽서 사진은 뒤 |
| 목록 요약 띠(FR-20) | `GET overview`: 모은 돈 합(다 찬 목표 포함 — 홈 카드와 같은 정의) · 이번 달(KST) 넣은 돈 합 · 목표 수 · 진행 중 수 · 가장 이른 도달(진행 중만 · 구간 이른 끝 → 계획 달로 비교 · 같으면 먼저 만든 목표, 구간 · 계획 달 그대로). 합은 서버(화면 합산 0) |

### 3. 조회 동작

| 항목 | 내용 |
|---|---|
| 구독(FR-17) | `household.ExpenseRecorded` → 목표 지연 일수 재계산(가계부 응답용 조회 API 제공) · `household.MonthClosed` → 월 저축 속도 갱신. 지금은 조회(`goal-clock`)만 닫혔고 구독은 가계부 S1b · `FC-REQ-024` |
| goal-clock | 가장 가까운 목표 · 계획 월 적립 또는 기한 기준 재계산 월 적립 · 지연 일 = 금액 × 30.4375 ÷ 월 적립(반올림 1회) |
| 발행(FR-18) | `GoalCreated` · `GoalReached`(목표마다 한 번) · `ProjectionIssued`. 이벤트 계약 `contracts/events/savings.*`. 구독자 없음(S2 · `FC-REQ-024`) |

### 4. Empty / Error

| 대상 | 동작 |
|---|---|
| 구간 계산 실패 | 그 칸만 `degraded` + 계획대로면 X월(발행하지 않음) |
| 놓친 달 실패 | 그 칸만 `degraded`. 상세 `degraded` 는 응답 최상위 |
| 예측 뷰 읽기 실패 | 세이브포인트 안에서 읽어 그 칸만 실패 — 쓰기(적립) 트랜잭션도 산다. 홈 카드 · 목표 시계는 예측을 읽지 않는다 |
| 적중 이력 없음 | `reason:"history_short"`(FR-6) |

### 5. 성능 (FR-19)

| 항목 | 기준 |
|---|---|
| 목록 쿼리 | 3회 이하(테스트가 jOOQ 리스너로 센다). 요약 띠 `overview` 는 2회 |
| 저울 | 300ms |
| 지연 일수 조회 | 50ms |

### 6. 계약 영향

- DB `DB-REQ-037` · BFF `BFF-REQ-047` · 예측 `FC-REQ-024` · 프론트 `FE-REQ-056` · 휴대폰 F019 `/m`(`ADR-012`)

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현(S1a — 슬라이스 `requirements/specs/done/MONEY-S1a-savings-calculator-slice.md`): FR-1 `e83f7f80` · `1ec3b0c6` · `3e5e0d42`. FR-2 부분 `ListTemplates`. FR-3 done `SavingsMath` · `Calculate`. FR-4 done `RecordDeposits`. FR-5 done `ProjectionEngine` · `ProjectionIssuer`(`2207c02b`). FR-6 done 2026-11-18(O4) `Track` · `JooqForecastReads`. FR-10 done 2026-11-18(O4) `TodayMoney`. FR-8 done `Milestone`. FR-9 done `Frame`. FR-15 done `HomeCard`. FR-18 부분(`531fdf35`, reason 에 `not_reachable`). FR-19 done `SavingsEndToEndTest`. 나머지 FR-7 · 10~14 · 16 · 17 은 S1b · 뒤
  - 구현(S1b — 슬라이스 `requirements/specs/done/MONEY-S1b-savings-fun-slice.md`): FR-7 done `Simulation` · `SimulateBalance` · `UpdateMonthlyPlans`(확정은 잠금 UUID 순 · 바뀐 목표마다 구간 재발행 · 모형은 표본마다 Δ(판단 1) · 기한 목표는 막지 않고 `afterMeetsDeadline` · `planMeetsDeadline` 사실). FR-11 done `MissedMonths`(멈춘 기간은 이력이 없어 못 뺀다 — 멈춤 경로가 아직 없다). FR-12 done `EmergencyComparison` · `CompareEmergency`. FR-16 부분 `Fun.kt` · `AddItemUnit` · `DeleteItemUnit`. FR-19 목록 쿼리 3회 유지(단위를 붙이며 4회가 됐다가 `overviewByGoal` 로 되돌림 · 홈 카드는 단위를 읽지 않는다(2회 + 목표))
  - 구현(FR-20, done 2026-11-19): `GoalsOverview` · `GoalsOverviewSpec` · `SavingsEndToEndTest`. 쿼리 2회
  - 확인(수용 기준): 계산 경계 테스트(기한 지남 · 0 · 달성 · 이자 포함/제외) — `SavingsMathSpec` 10 · S1b 경계 `SavingsFunSpec` 12(장면 · 도장 · 엽서 · 단위 · 놓친 달 · 비상시 · 저울 · 기한). 구간 응답에 적중 이력 또는 `reason` 항상 존재 — `trackReason`. 금지어 검증기 통과(칭찬 · 재촉 · 명령형 0) — 서버는 문장 0(상태 키만), 화면 문구 금지어 grep 0(`FE-REQ-056`). 옛 경로는 은퇴 + 가져오기 대조(행 수 · 적립 합)
  - 정정(2026-11-03): FR-1 은 "골든 JSON 녹화 → Kotlin 구현 → 그림자 비교 → 스위치"였다 → 옛 경로 은퇴 + 가져오기. 옛 Express 코드 삭제는 1주 관찰 뒤였다
  - 정정(2026-11-03): FR-11 은 "구간 이동 일수"였다 → 구간이 달 단위라 달. FR-5 는 "발행 기록을 화면이 읽는다"였다 → 조회는 늘 지금 기준 재계산(응답 `projection.issuedAt` 제거)
  - 정정(2026-11-04): `delay`(가계부 S1)는 목록 칸이 아니라 따로 `GET /api/savings/goal-clock?amount=`(가계부 S1a `a16356f6`)
  - 이전 값(FR-12, 2026-11-03 여러 차례): 상환 원 단위 올림 · 이자 = 올린 상환 × n − 원금이었다(`4fda31db` 이자 = 정확값 · `lastPayment` 가 차액, 작은 금액은 `EMERGENCY_AMOUNT_TOO_SMALL`) → `af797be0` 총액(원금 + 정확 이자)을 n 달에 원 단위로 나눔 · 처음 k개월 +1원 · 총액 < 달 수면 대출 칸만 null → `4a70e515` 소수 원금 거절 · 반올림은 총액 하나에 한 번
  - 이전 값(수용 기준 1): 기존 goals 경로 골든 JSON 그림자 비교 차이 0 → 스위치 였다 — 위 FR-1 정정으로 갈음
  - 배경: 옛 `GET/POST /api/goals*` 를 은퇴시키고 `POST simulate` 등 새 경로를 만들었다. FR-9 `frame` 은 `frame:"saved"|"remaining"`. FR-13 제도 파라미터는 `content` 서비스 구독 사본. FR-16 실물 단위 `POST/DELETE /goals/:id/units`. 공동 목표 `members` 는 아직 없음
  - 배경: FEATURE-012 FR 대응 — FR-2↔FR-1 · FR-3↔FR-2 · FR-4↔FR-3 · FR-5↔FR-4 · FR-6↔FR-5 · FR-7↔FR-6 · FR-8↔FR-7 · FR-9↔FR-8 · FR-10↔FR-9 · FR-11↔FR-10 · FR-12↔FR-11 · FR-13↔FR-12 · FR-14↔FR-13 · FR-19 · FR-15↔FR-14 · FR-16↔FR-15~18 · FR-17↔F013 FR-8 · FR-19↔NFR · FR-20↔`FE-REQ-060` FR-2
  - 이전 값(계약 영향): 휴대폰 소비처는 `RN-REQ-033` 이었다 → F019 `/m` · `ADR-012`(RN 앱 폐기)
- **2026-11-19**: FR-20 신규 · done — 저축 목록 요약 띠 `GET /api/savings/overview`(`GoalsOverview` 유스케이스 — 목록과 같은 읽기에서 실물 단위 · 적중 이력 빼고 쿼리 2회). 화면이 합하지 않게 서버가 더한다(`FE-REQ-060` FR-2). 루트 `requirements/specs/in-progress/MONEY-desktop-savings-slice.md`
- **2026-11-18**: FR-6 done · FR-10 done(O4) — 목록 · 상세 `projection.track`(6개월 판정 10 이상일 때 판정 수 · 맞은 수 · 사람 수 · 명목 %, 아니면 `trackReason` history_short · unavailable) · 상세 `todayMoney`(만든 때 알던 물가 달 ↔ 지금 아는 달 · 정한 금액의 지금 값어치 · 같은 값어치 금액 · 변화율 · 6개월 안 · 새 지수 없음 · 못 읽음은 이유). 예측 뷰를 세이브포인트 안에서 읽어 실패해도 그 칸만 — 쓰기(적립) 트랜잭션도 산다. 홈 카드 · 목표 시계는 예측을 읽지 않는다. 목록 쿼리 3 → 4. 루트 `requirements/specs/in-progress/MONEY-O4-personal-projection-scoring-slice.md`
- **2026-11-16**: 새 맥 이전(루트 `requirements/specs/done/OPS-002-new-mac-setup-slice.md`) — `run-platform.sh`: 55672 가 닫혀 있으면 네이티브 RabbitMQ(brew)를 먼저 켠다, 없으면 Compose(55672 로 덮어). 동작 계약 무변경
- **2026-11-12**: 서버 S3c 내 데이터(짝 — 루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): 저축 조립에 `PersonalData` 빈 · `SavingsUserRows`(자식 먼저 · `ProjectionIssued` 아웃박스는 목표로 고름). 이 REQ 몫 기능 변경 0
- **2026-11-12**: F016 단계 D 짝(이 REQ 가 머리 주인인 `ops/salt.sh`): status 에 오늘 등락 한 줄 줄 하나(통과 · 검사 막음 · LLM 실패 — `SRV-REQ-052` FR-8)
- **2026-11-12**: `ops/salt.sh status` 의 "국내 시황 제목 마지막 수집" 줄을 매분 수집 행만으로(게시 뒤 하루 안 · 최근 8일 게시) — F017 단계 6 백필이 받은 시각을 덮어 멈춤이 가려지던 자리(`69f37627`)
- **2026-11-11**: F017 v2 단계 5 — `ops/salt.sh` 상태 신선도에 '단타 확률 시험 마지막' 줄(3일 넘으면 ✗)
- **2026-11-11**: F017 v2 단계 4 등급(`feat/f017-s4-grade`) — 이 REQ 머리 주석 파일 `ops/salt.sh` 에 걸린 몫: 상태 점검 신선도에 '등급 마지막 as_of' 줄(3일 넘으면 ✗ — 서버가 전부 참고로 읽는 경계와 같다). 주인 `FC-REQ-028` FR-6. 루트 슬라이스 `F017-v2-stage4-tier-slice.md`
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: `ops/salt.sh` `status` 에 "기저율 마지막 as_of" 줄(`forecast.base_rate_stat`, 3일 넘으면 ✗). 기존 줄 무변경. 주인 REQ 는 `SRV-REQ-053` · BFF `BFF-REQ-052` · FE `FE-REQ-064` · 예측 `FC-REQ-028`
- **2026-11-11**: `feat/f017-s1c-collection`: `ops/salt.sh` `status` 아래 수집 점검(`OPS-003`) — 쿼리 `ops/collection-status.sql` · 결함 주입 시험. 저축 서비스 기동 · 이름 표 변경 0
- **2026-11-09**: `ops/salt.sh status` 신선도 두 줄 — 국내 지수 일별(4일 넘으면 ✗) · 등락 분해 β as_of(3일 넘으면 ✗, 서버가 7일에 버리기 전). F016 단계 C `SRV-REQ-051` FR-12
- **2026-11-06**: 파일만 걸침(F016 단계 B) — `ops/salt.sh`(머리에 이 REQ) 신선도 쿼리에 국내 시황 제목 · 프로그램 · 업종 세 줄(`OPS-002`, `SRV-REQ-051` FR-12). 저축 무변경. 루트 `requirements/specs/done/F016-B-kr-news-flows-slice.md`
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): `GET /api/savings/goals/exists`(온보딩 `set_plan` 프로브) 삭제 — 소비처 = 은퇴한 Express 온보딩 하나. `HasGoals` · `Goals.existsFor` · 테스트 두 줄 `7f2ba1ed`
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): 파일만 걸침 — `ops/run-platform.sh` 에 계정 둘(LOCAL_DB_NOTIFICATION · COACH)
- **2026-11-05**: 금융 팁 S2d(루트 `requirements/specs/done/MONEY-S2d-tips-my-numbers-slice.md`) — 이 REQ 에 걸린 몫: **계약 무변경 · 새 소비자** — BFF 금융 팁 내 숫자가 `GET /api/savings/goals` 를 읽는다(template · status · saved · monthlyPlan · targetDate 만, 이름 · id 는 넘기지 않음). 저축 코드 변경 0
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: `savings.GoalCreated` · `GoalReached` 의 첫 구독자 content(금융 팁 S2a) — 저축 코드 · 계약 무변경
- **2026-11-04**: 가계부 S1d(`MONEY-S1d-household-challenge`) — FR-17 일부 — 챌린지 아낀 돈 보태기 `POST /api/savings/goals/:id/challenge-deposits`(출처 `saved_by_challenge` · `source_ref` = 아낀 돈 id — 하나에 한 번, 같은 목표 재시도는 새로 쓰지 않고 지금 상세 · 다른 목표 · 다른 사용자 409 `DEPOSIT_SOURCE_USED`). 손 적립 · 나눠 넣기와 같은 길(`RecordDeposits.record` — 잠금 · 달성 · 구간 발행)(`8d0e2723`)
- **2026-11-04**: 가계부 S1a 리뷰 반영 `85512af5` — goal-clock 금액 상한 10억(넘치면 400 `CLOCK_AMOUNT_INVALID` — 전엔 Long 넘침 500)
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — FR-17 일부 — 가계부 응답용 조회 `GET /api/savings/goal-clock?amount=`(가장 가까운 목표 · 계획 월 적립 또는 기한 기준 재계산 월 적립 · 지연 일 = 금액 × 30.4375 ÷ 월 적립, 반올림 1회)(`a16356f6`). 구독(`ExpenseRecorded` 재계산 · `MonthClosed` 속도)은 가계부 S1b
- **2026-11-03**: MONEY-S1b 리뷰(high, 11차 `b10c9a74..38823672`) 10건 — 원인: 안내만 쥐던 가드라 값을 바꾸는 길(칩 · 현재가 · 숨김 · 비우기)마다 손으로 지워야 했다. `5afe2476` core 길이 상한(정수 15 · 소수 8 — 보이는 값 = 보내는 값) · `numberToInputText`(1.2e-7 → "1.27" 경로 닫음, 테스트 75) · `5fd864d1` **`useNumberFields`(값과 안내 한 덩어리, BREAKING: 가드 제거)** · `e8fe98fe` 저축 6폼 · `2bcea756` 투자 3폼(칩 · 현재가 · 저장된 소수 예산) · `97c839f3` degraded 이유 한 곳 · 테스트 필터 순서. 화면에서 리뷰 사례 전부 재현 확인
- **2026-11-03**: MONEY-S1b 리뷰(high, 10차 `5640ae7f..b10c9a74`) 9건 + 사용자 "고칠 거면 제대로" — `bd571eae` core `price` 규칙 · `groupDigits` 한 곳(2^53 넘어도 끝자리 그대로) · 끝 % 공백/전각 · `d21bd5c1` 가드 칸별 안내 · `c786ab91` 저축 칸 이름 · 상한 때 안내 지움 · **`7d22f6a1` 투자 금액 칸 4곳도 같은 규칙(사용자 결정 2026-11-03)** · `38823672` 상세 부분 실패 단위 테스트(application 첫 테스트) · 카운터는 헤더 요청만. 쉼표 위치 1건은 지우기 중 정상적으로 생겨 받는다(주석)
- **2026-11-03**: MONEY-S1b 리뷰(high, 9차 `68f6ac41..5640ae7f`) 10건 — 표 먼저: `641a11db` core `readNumberText`(원 · 소수 · 개수) 허용표 테스트 40(공백 · 위첨자 · 원문자 · 쉼표 소수 · 개월 1.5 · ₩/원 붙여넣기) · `92b0e947` 칸 종류별 안내 · 제출 때 안내 초기화 · 개월 칸 · `b10c9a74` 상세 degraded 는 응답 최상위(goal 칸은 목록과 같은 모양) · 카운터는 요청 스레드만. 투자 칸 1건은 범위 밖(동결)
- **2026-11-03**: MONEY-S1b 리뷰(high, 8차 `e0a0961b..68f6ac41`) 9건 — `cdeb5f7c` 공용 `readAmountInput`(허용 목록 · NFKC) · `useAmountInputGuard` · `labelOr` 를 web-shared 로(hasOwn → hasOwnProperty.call, iOS 15.0~15.3) · `ac23eaaf` 저축 금액 칸 전부 + 안내 · 남은 키 조회 · `5640ae7f` 놓친 달 실패 로그(System.Logger) · 응답 degraded 반영 · 종단 쿼리 카운터가 릴레이 문장 제외(타이밍 3 → 6 플레이키)
- **2026-11-03**: MONEY-S1b 리뷰(high, 7차 `11e1e60c..e0a0961b`) 10건 — **`531fdf35` 이벤트 계약 `savings.ProjectionIssued` reason 에 `not_reachable`**(6차가 더한 값을 계약이 막아 그런 목표의 적립 · 확정 · 만들기가 500 이었다 — 종단 테스트 + 변이 시험) · `fba0e7c9` 놓친 달 실패는 그 칸만 degraded · 배타 검사 check 통일 · KDoc · `68f6ac41` 키 조회 헬퍼 `labelOr` 를 entities 로(전 조회처) · not_reachable 중립 문구 · 전각 소수점 거절 · 거절 안내 · 놓친 달 degraded 문구
- **2026-11-03**: MONEY-S1b 리뷰(high, 6차 `d4f948a4..11e1e60c`) 9건 — `2207c02b` 다 찬 목표 꺼내기 이동 0("1개월 늦어져요" 결함) · 늦은 쪽이 없는 이유를 구간(S1a `ProjectionEngine`)도 0 이면 slow_side_open · 아니면 not_reachable · 놓친 달도 100년 못 닿으면 not_reachable · 배타 검사 require · data class 유지(copy private) · `6395cf82` BFF 이유 주석 · `e0a0961b` 금액 칸 점 든 입력 무시(점 뒤 버리기 = 12.,345 → 12 손실) · `labelOr` 자기 키만. 반올림 1건은 유한 정밀도의 한계라 주석으로(정확한 X.5 를 맞히는 쪽)
- **2026-11-03**: MONEY-S1b 리뷰(high, 5차 `023dc515..d4f948a4`) 10건 — `938bac10` 원 단위 아님 코드 분리(`EMERGENCY_AMOUNT_NOT_WHOLE`) · 꺼내기 100년 못 닿음 `not_reachable`(옛 slow_side_open 오표시) · 60자리 계산 · 30자리 꼬리 정리 · 생성자 private + Withdraw 배타 검사 · 꼬리 0 허용 테스트 · `0e8c0f05` 원 단위 입력(점 뒤 버림 — 점만 지우면 1000.5 가 10,005, 실측) · 대체 문구 헬퍼 · `11e1e60c` 규칙 한 줄(꼬리 정리는 금액 반올림 아님)
- **2026-11-03**: MONEY-S1b 리뷰(high, 4차 `9f74c874..023dc515`) 9건 — `4a70e515` 반올림은 총액에서 한 번(3차 수정이 X.5원 꼬리 오차를 되살려 1원 모자람 — jshell 재현 · 변이 시험으로 경계 테스트 확인) · 소수 원금 `EMERGENCY_AMOUNT_INVALID` · `loanReason` 저장 + init 배타 검사 · 분할 결정 한 곳 · `d4f948a4` 화면 대체 문구 두 곳 `||`. 문서 낡은 문장(FR-12 "상환 원 단위 올림") 정정
- **2026-11-03**: MONEY-S1b 리뷰(high, 3차 `af797be0..9f74c874`) 7건 중 6건 수정 — `44bc6a70` 이자 한 번 반올림 · `loanReason` · 가정 키를 도메인에서 파생 · `Loan` 분기 하나~~(총액 반올림은 유지: 원금 1000.5원 테스트)~~ **→ 4차 `4a70e515` 에서 소수 원금은 입구에서 거절로 바뀜** · `520b4d8f` BFF 대출 없음 응답 테스트 · `6f90828c` 화면 중립 대체 문구 · `023dc515` 규칙 `kotlin-platform.md` §3 예외(원 단위로 내는 계획 금액) 한 줄. ~~1건(총액 반올림 무의미)은 사실이 아님 — 원금이 원 단위가 아닐 수 있다~~ **→ 4차에서 소수 원금을 거절해 그 근거는 없어졌다(총액 반올림은 "총액에서 한 번" 규칙으로 남는다)**
- **2026-11-03**: MONEY-S1b 리뷰(high, `4fda31db..`) 8건 — `af797be0` FR-12 대출을 "총액을 n 달에 나눔"으로 다시(나머지에 따라 거절 · 1개월 두 금액 · 대출 실패가 꺼내기를 지움 · 꼬리 오차 · 변환 방식 섞임). `loan` nullable + `loanReason`
- **2026-11-03**: MONEY-S1b 셸 경유 실측 — `4fda31db` FR-12: 금리 0% 에 이자 8원(리뷰 수정의 부작용) → 이자 정확값 · `lastPayment` · 작은 금액 사유 코드. 도메인 테스트 +3 단언 · 종단 `lastPayment`
- **2026-11-03**: MONEY-S1b — `9a435627` FR-7 · 11 · 12 done · FR-16 부분 · 경로 4(확정 · 비상시 · 단위 둘) · Flyway V2. `34815177` 리뷰(high) 서버 몫 8건: 기한 판정 · 비상시 사유 코드 · 상환 이자 일치 · 만든 달 · 잠근 뒤 읽기 · 단위 쿼리 user_id · 홈 카드 단위 안 읽음 · 집계 세 벌 → 두 벌. FR-11 "일수" → 달 정정. FR-19 3회 유지
- **2026-11-03**: 로컬 DB 에 `20261103120000_drop_legacy_goals` 적용(사용자 허용) — `public.goals` · `saving_transactions` 없음, `savings.goal` 그대로
- **2026-11-03**: `d69c310e` — FR-1 ⑦: 옛 Express goals 모듈 · Prisma 모델 삭제 + 표 drop 마이그레이션(덤프 · 복원 시험). 남은 호출 0 을 직접 확인(코드 grep · BFF 410 로그)해 1주 관찰을 당겼다. **로컬 DB 적용(`prisma migrate deploy`)은 권한에서 막혀 사용자 실행**
- **2026-11-03**: MONEY-S1a — `c60f5bfb` — 웹 만들기 · 적립 요청 타입이 서버 DTO 이름을 따른다. 서버 무변경
- **2026-11-03**: 코드 리뷰 10건 중 9건(①~⑨) `c82be47c`. FR-5 정정: ~~발행 기록을 화면이 읽는다~~ 조회는 늘 지금 기준 재계산 · 응답 `projection.issuedAt` 제거. 경로 하나 추가 `GET /api/savings/goals/exists`
- **2026-11-03**: FR-5 보강 `2c998117` — 구간 계산 실패는 그 칸만 `degraded` + 계획대로면 X월(발행하지 않음). 도메인 테스트 +2
- **2026-11-03**: **in-progress** — S1a(`e83f7f80` Kotlin `savings` 첫 판 · `1ec3b0c6` 온보딩 프로브 · `b1c8ad67` `progressRatio` · `8d05a006` 상시 실행). FR-1 정정(은퇴 + 가져오기) · FR-3 · 4 · 5 · 8 · 9 · 15 · 19 done, FR-2 · 6 · 18 부분. 수용 기준 4/4
- **2026-10-30**: 신규(to-do)
