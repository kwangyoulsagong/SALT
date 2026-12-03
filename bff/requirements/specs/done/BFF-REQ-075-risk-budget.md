---
id: BFF-REQ-075
split_from: BFF-REQ-038
feature: F009
area: bff
kind: API
title: "투자 > 거래 > 위험 한도 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

월 손실 한도와 거래당 손실 한도를 읽고 저장하는 API를 정의한다.

이번 달 손실 사용률, 한 종목 비중, 회전율, 비트코인 환산, 흔들림 게이지를 함께 받는다.

---

## API Specs

### GET /api/app/coach/risk-budget

- 한도 설정과 현재 상태를 읽는다.

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "settings": { "monthlyLossBudget": { "amount": 5, "unit": "percent" } },
  "totalValueKrw": 12000000, "gauges": { "drawdown": { "status": "ok", "usedRate": 0.3 } }, "market": null, "scenarios": null, "monthStart": "2026-12-01", "asOf": null } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `settings` | object | `monthlyLossBudget` · `perTradeMaxLoss`(`amount`, `unit` `krw`·`percent`), `targetVolatility`, `maxSingleAssetWeight`, `investableCapitalKrw` |
| `gauges.drawdown` · `concentration` · `turnover` · `btcBeta` · `portfolioVolatility` | object | 게이지 다섯. `status`는 `ok` \| `exceeded` \| `budget_not_set` \| `insufficient_data` |
| `gauges.portfolioVolatility.contributions` · `tail` | array · object \| null | 자산별 흔들림 몫, 나빴던 날 평균 |
| `market` · `scenarios` | object \| null | 시장 국면(`BFF-REQ-039`), 시나리오 손실 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

### PUT /api/app/coach/risk-budget

- 한도를 저장한다.

**Request Body**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `monthlyLossBudget` · `perTradeMaxLoss` | object | - | 한도 |
| `targetVolatility` · `maxSingleAssetWeight` · `investableCapital` | number | - | 설정 |

**Response — 200**

GET과 같은 모양.

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 종목 · id · 형식이 틀림 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로(보유 수량 부족 등) |

---

## API Integration

### 1. 요청 조건

- 읽기는 0.8초까지 기다리고 한 번 다시 시도한다. 저장은 3초이고 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 모르는 상태 | `insufficient_data` |
| 값이 없는데 `ok` | `insufficient_data` |
| `contributions`나 `tail`의 값이 하나라도 빔 | `null` |
| 깨진 항목 | 그 줄이나 영역만 뺀다 |

### 3. 조회 동작

- 화면을 떠나면 읽기 요청을 끊는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 읽기 5xx, 시간 초과, 모양이 틀림 | 200 `unavailable` |
| 저장 실패 | 오류 그대로. 저장된 것처럼 보이지 않게 한다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 위험 한도 화면 | 설정과 게이지 |

### 6. 검증

- 요청에서 정해진 이름만 서버로 보낸다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2 · FR-14 이 파일
- **2026-10-29**: 흔들림 몫과 나빴던 날 평균 통과(FR-14)
- **2026-09-24**: 신설
