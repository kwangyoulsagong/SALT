---
id: SRV-REQ-084
split_from: SRV-REQ-021
feature: F003
area: srv
kind: API
title: 적립 > 밸류에이션 밴드 > 월 합계 API 정의
priority: high
labels: [API 정의, 적립]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

한 달 적립 합계 조회 API를 정의한다.

그 달에 속한 월요일 주들의 실행액, 계획액, 진행률, 남은 일수를 서버가 계산해 준다. 계획이 없어도 200이다.

---

## API Specs

### GET /api/plan/monthly-summary

- 월 합계를 읽는다.

```
GET /api/plan/monthly-summary
```

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `month` | `YYYY-MM` | 선택 | 생략하면 이번 달(KST) |

#### Response — 200 (`data`)

```json
{ "month": "2026-12", "executedKrw": 300000, "plannedKrw": 600000, "progressPct": 50.0, "executedWeeks": 1, "totalWeeks": 4, "daysLeft": 29, "monthlyBaseKrw": 1300000 }
```

| 필드 | 설명 |
|---|---|
| `executedKrw` | 실행한 행의 합 |
| `plannedKrw` | 계획액 합(배수 반영) |
| `progressPct` | 소수 1자리. 계획이 0이면 `null` |
| `executedWeeks` · `totalWeeks` | 실행한 주, 시작 주 뒤의 그 달 월요일 수 |
| `daysLeft` | KST 말일까지. 지난 달은 0 |
| `monthlyBaseKrw` | 설정값. 없으면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `month` 형식이 틀림 |
| 400 `PLAN_MONTH_IN_FUTURE` | 오지 않은 달. `{ field, currentMonth }` |

---

## API Integration

### 1. 계산

- 주의 귀속 달은 그 주 월요일의 달이다.
- KST 기준이다. 예: `11-30T15:00Z` 는 12월이다.

### 2. 검증

| 항목 | 기준 |
|---|---|
| p95(2026-11-19) | 1.0ms |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~10·14·28 일부 이 파일 · 체크(FR-26) SRV-REQ-082 · 설정(FR-11·20~25) SRV-REQ-083 · 월 합계(FR-27~29) SRV-REQ-084 · FR-15 문서화는 각 파일. 선행 `SRV-REQ-020` · `DB-REQ-013`~`016`, 짝 `BFF-REQ-019`~`021`
- **2026-11-26**: 구현이 portfolio 서비스(Kotlin)로 옮겨감(S4a). 계약은 같다
- **2026-11-19**: 경로 5개로 구현, 오지 않은 달 400 추가(FR-29). 지표와 성적 조회 경로(FR-13), 김프와 연속 경로는 주간 계획 응답에 합침
- **2026-09-21**: 월 적립액만 고치기, 월 합계, 수동 체크(`ADR-002`)
- **2026-09-09**: 처음 작성
