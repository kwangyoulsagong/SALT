---
id: SRV-REQ-083
split_from: SRV-REQ-021
feature: F003
area: srv
kind: API
title: 적립 > 밸류에이션 밴드 > 적립 설정 API 정의
priority: high
labels: [API 정의, 적립]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

월 적립액 설정의 조회와 저장 API를 정의한다.

사용자가 고칠 수 있는 값은 월 적립액 하나이고, 배분과 밴드는 읽기 전용으로 함께 보여 준다. 첫 저장은 이번 주부터, 수정은 다음 주부터 적용한다.

---

## API Specs

### GET /api/plan/settings

- 설정을 읽는다. 설정 전이어도 200 `configured: false` 다.

```
GET /api/plan/settings
```

#### Response — 200 (`data`)

```json
{
  "configured": true,
  "monthlyBaseKrw": 1300000,
  "currentMonthlyBaseKrw": 1300000,
  "pending": null,
  "startedWeek": "2026-11-16",
  "allocation": [{ "asset": "btc", "pct": 50, "weeklyBaseKrw": 150000, "editable": false }],
  "bands": [{ "asset": "btc", "indicator": "mvrv_z", "rules": [{ "key": "neutral", "below": 5, "multiplier": 1 }], "currentBandKey": "neutral", "editable": false, "reasonCode": "hit_rate_on_default_band" }],
  "limits": { "minKrw": 10000, "maxKrw": 100000000, "unitKrw": 1000 }
}
```

| 필드 | 설명 |
|---|---|
| `monthlyBaseKrw` | 마지막에 넣은 값 |
| `currentMonthlyBaseKrw` | 이번 주에 쓰는 값 |
| `pending` | 다음 주부터 쓸 값 `{ monthlyBaseKrw, effectiveWeek }` |
| `allocation[]` · `bands[]` | 읽기 전용. 문구는 화면이 만든다 |

---

### PATCH /api/plan/settings

- 월 적립액을 저장한다. 온보딩의 저장도 이 API다.

```
PATCH /api/plan/settings
```

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `monthlyBaseKrw` | integer | 필수 | 1,000원 단위, 10,000 ~ 100,000,000 |

#### Response — 200

- 조회와 같은 모양이다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 모르는 키, 형식이 틀림 |
| 422 `PLAN_BASE_AMOUNT_INVALID` | 단위나 범위 위반. `{ field, min, max, unit }` |
| 422 `PLAN_BAND_READ_ONLY` | `bandConfig`, `bands`, `thresholds`, `multipliers`, `multiplier`, `allocation` 키. `{ field, reasonCode }` |
| 429 | 사람마다 분당 30번 초과 |

---

## API Integration

### 1. 저장 동작

| 경우 | 결과 |
|---|---|
| 첫 저장 | 이번 주부터. 이번 주 계획을 바로 만든다 |
| 수정 | 다음 주부터. 이미 만든 계획은 바꾸지 않는다 |
| 같은 값 | 쓰지 않는다 |
| 반영 전에 다시 수정 | 대기 값만 바꾼다 |
| 반영 전에 지금 값으로 되돌림 | 대기를 거둔다 |

### 2. 검증

| 항목 | 기준 |
|---|---|
| p95(2026-11-19) | 조회 0.7ms, 저장 7.1ms |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~10·14·28 일부 이 파일 · 체크(FR-26) SRV-REQ-082 · 설정(FR-11·20~25) SRV-REQ-083 · 월 합계(FR-27~29) SRV-REQ-084 · FR-15 문서화는 각 파일. 선행 `SRV-REQ-020` · `DB-REQ-013`~`016`, 짝 `BFF-REQ-019`~`021`
- **2026-11-26**: 구현이 portfolio 서비스(Kotlin)로 옮겨감(S4a). 계약은 같다
- **2026-11-19**: 경로 5개로 구현, 오지 않은 달 400 추가(FR-29). 지표와 성적 조회 경로(FR-13), 김프와 연속 경로는 주간 계획 응답에 합침
- **2026-09-21**: 월 적립액만 고치기, 월 합계, 수동 체크(`ADR-002`)
- **2026-09-09**: 처음 작성
