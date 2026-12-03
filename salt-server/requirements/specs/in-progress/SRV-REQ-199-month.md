---
id: SRV-REQ-199
split_from: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 월 화면과 월 마감 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

한 달 화면 조회와 월 마감 API 를 정의한다.

합, 분류별 지출, 봉투, 월말 착지 구간, 할부, 달력 등 월 화면에 필요한 값을 한 번에 준다. 월 마감은 답을 비워도 닫히고 점수를 매기지 않는다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### GET /api/household/month/{ym}

| 필드 | 설명 |
|---|---|
| `month`, `current` | 달과 이번 달 여부 |
| `totals` | `{ total, exact, approx, count }` |
| `byCategory`, `categories` | 분류별 합과 분류 표(보관 포함) |
| `budget`, `envelopes`, `unbudgeted`, `remaining` | 예산과 봉투. 남은 금액은 음수 가능 |
| `dailyAvailable`, `daysLeft` | 이번 달이고 예산이 있을 때만. 내림 |
| `landing`, `landingReason` | 월말 착지 구간 |
| `track` | 지난달 같은 날짜에 낸 구간과 실제 |
| `coverage`, `coverageReason` | 쌓인 착지 적중. `history_short`, `unavailable`, `not_current_month` |
| `expenses` | 지출 목록 300건까지. 합계는 전부 |
| `recurring` | 예정 행과 예정 합 |
| `installments`, `revolving` | 할부와 리볼빙 띠 |
| `close`, `closable`, `reviewQuestions` | 마감 기록, 지금 닫을 수 있는지, 문항 키 |
| `feelings`, `calendar`, `workHours` | 감정 태그, 무지출 달력, 노동시간 환산 |
| `fixedCosts` | 고정비 후보. 이번 달 화면에만 |

### POST /api/household/month/{ym}/close

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `satisfied`, `tryNext`, `knownNext` | X | 리뷰 세 문항 답. 각 300자 |

응답은 `{ month, closedAt, answers }`.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `MONTH_INVALID` | 형식 오류 |
| 400 `MONTH_IN_FUTURE` | 오지 않은 달 |
| 400 `MONTH_NOT_CLOSABLE` | 지난 달이나 이번 달 마지막 3일이 아님 |
| 400 `CLOSE_ANSWER_TOO_LONG` | 답 길이 초과 |

---

## API Integration

### 1. 월말 착지

| 항목 | 동작 |
|---|---|
| 기준 | 어제까지 쓴 합에 아직 확인하지 않은 예정과 남은 날의 변동 지출 분포를 더한다 |
| 변동 표본 | 반복 템플릿 지출은 뺀다 |
| 남은 날 7일 이하 | 연속한 날 합의 분위값 |
| 남은 날 8일 이상 | 요일 평균 합에 7일 합 표준편차를 남은 기간에 맞춰 늘린 폭(1.2816배)을 더하고 뺀다 |
| 이력 14일 미만 | `history_short` |
| 응답 | `{ method, spentSoFar, scheduled, low, high, reason, daysOfHistory }` |
| 기록 | 발행한 구간을 남기고 `household.LandingIssued` 를 낸다. 예측이 채점한다(`FC-REQ-024`) |

### 2. 할부와 마감

| 항목 | 동작 |
|---|---|
| 할부 | 첫 청구는 산 다음 달. 나머지 원은 첫 달에 더해 회차 합이 원거래와 같다. 앞으로 6개월을 보여 준다 |
| 마감 | 처음 닫을 때 그달 예산 사본을 붙잡고 `household.MonthClosed` 를 한 번 낸다. 다시 내면 답만 고친다 |
| 쿼리 | 월 화면 24회(종단 테스트로 고정) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-8, FR-9, FR-10(할부)
- **2026-11-18**: 착지 적중 집계 추가
- **2026-11-04**: 구현. 백테스트에서 구간이 좁아 긴 남은 기간 계산을 바꿈
