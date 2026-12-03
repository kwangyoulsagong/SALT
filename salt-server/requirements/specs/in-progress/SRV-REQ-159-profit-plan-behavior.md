---
id: SRV-REQ-159
split_from: SRV-REQ-025
feature: F004
area: srv
kind: API
title: 코치 > 익절 계획과 행동 경고 API
priority: critical
labels: [API 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

보유 종목의 익절 계획과 거래 행동 경고 API 를 정의한다.

가격 차이는 금액으로 주고, 행동 기록은 코드와 값으로 준다.

---

## API Specs

모든 경로는 로그인이 필요하고 응답은 `{ success, message, data }` 형식이다.

### GET /api/profit-plan

`symbol`(선택).

| 필드 | 설명 |
|---|---|
| `status` | `active`, `empty` |
| `plans[]` | `symbol`, `status`, `currentPrice`, `averageBuyPrice`, `totalQuantity`, `currentValue`, `unrealizedProfit`, `unrealizedProfitRate`, `stages`, `basis`, `warnings`, `generatedAt` |
| `plans[].stages[].gapFromCurrent` | 현재가와의 가격 차이 |
| `plans[].basis` | `volatility`, `fixed` |

### GET /api/behavior-coach

경고마다 기존 필드에 더해 `factCode`(`over_trading`, `panic_sell`, `chasing_high`, 없으면 `null`)와 `params` 를 준다.

---

## API Integration

### 1. 표시

| 항목 | 동작 |
|---|---|
| 문장 | 화면은 `factCode` 와 `params` 로 문장을 만든다 |
| 경고 | 익절 계획 경고는 계획 상태에서 나온다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-16, FR-17, FR-30, FR-31, FR-60
- **2026-09-28**: 익절 가격선 근거 추가(`SRV-REQ-024` FR-180)
- **2026-09-23**: 가격 차이와 `factCode`, `params` 추가
