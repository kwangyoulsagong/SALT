---
id: SRV-REQ-082
split_from: SRV-REQ-021
feature: F003
area: srv
kind: API
title: 적립 > 밸류에이션 밴드 > 주간 적립 체크 API 정의
priority: high
labels: [API 정의, 적립]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

이번 주 적립을 직접 체크하는 API를 정의한다.

금액을 생략하면 계획액으로 기록하고, 다시 보내면 금액을 고친다. 자산 하나만 보낼 수 있고 원장 거래와 자동으로 맞추지 않는다.

---

## API Specs

### POST /api/plan/weekly/complete

- 이번 주 실행을 기록한다.

```
POST /api/plan/weekly/complete
```

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `weekOf` | string | 필수 | 이번 주 월요일 `YYYY-MM-DD` |
| `executions` | array | 필수 | 1~2개. 자산이 겹치면 안 된다 |
| `executions[].asset` | `btc` \| `kospi` | 필수 | 자산 |
| `executions[].amountKrw` | integer | 선택 | 생략하면 계획액 |

#### Response — 200 (`data`)

```json
{ "weekOf": "2026-11-30", "streakWeeks": 4, "cumulativeKrw": 1200000 }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 형식이 틀림, 모르는 키, 자산 중복 |
| 422 `PLAN_EXECUTION_INVALID` | 음수이거나 주간 기본액의 10배 초과. `{ asset, min, max }` |
| 422 `PLAN_WEEK_NOT_CURRENT` | 이번 주가 아님. `{ currentWeek }` |
| 422 `PLAN_NOT_CONFIGURED` | 설정 전 |
| 429 | 사람마다 분당 30번 초과 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 같은 요청 반복 | 같은 주와 자산은 한 행만 갱신한다 |
| 예측 전 | 이번 주 행이 없으면 1.0배로 만들고 기록한다 |
| 평가 | 점수, 등급, 평가 문구를 주지 않는다 |

### 2. 검증

| 항목 | 기준 |
|---|---|
| p95(2026-11-19) | 5.0ms |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~10·14·28 일부 이 파일 · 체크(FR-26) SRV-REQ-082 · 설정(FR-11·20~25) SRV-REQ-083 · 월 합계(FR-27~29) SRV-REQ-084 · FR-15 문서화는 각 파일. 선행 `SRV-REQ-020` · `DB-REQ-013`~`016`, 짝 `BFF-REQ-019`~`021`
- **2026-11-26**: 구현이 portfolio 서비스(Kotlin)로 옮겨감(S4a). 계약은 같다
- **2026-11-19**: 경로 5개로 구현, 오지 않은 달 400 추가(FR-29). 지표와 성적 조회 경로(FR-13), 김프와 연속 경로는 주간 계획 응답에 합침
- **2026-09-21**: 월 적립액만 고치기, 월 합계, 수동 체크(`ADR-002`)
- **2026-09-09**: 처음 작성
