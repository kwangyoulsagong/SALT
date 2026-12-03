---
id: SRV-REQ-172
split_from: SRV-REQ-029
feature: F006
area: srv
kind: API
title: "투자 > 거래 기록 > 미리보기 · 수정 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

거래 미리보기와 거래 수정 API 를 정의한다.

저장 전에 전후 수량, 평단, 취득 금액을 보여 주고, 보유가 음수가 되는 변경은 400 으로 거절한다.

---

## API Specs

### POST /api/portfolio/transactions/preview

- 저장하지 않고 계산만 한다. 새 거래와 기존 거래 수정 두 모양을 받는다.

#### Request Body — 새 거래

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | `crypto` \| `kr_stock` | 아니오 | 기본 `crypto` |
| `symbol` | string | 예 | |
| `transactionType` | `buy` \| `sell` | 예 | |
| `quantity`, `price` | number > 0 | 예 | |
| `fee` | number ≥ 0 | 아니오 | 기본 0 |
| `transactionDate` | ISO 8601 | 아니오 | 없으면 지금 |

#### Request Body — 수정

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `transactionId` | string | 예 | |
| `quantity`, `price`, `fee`, `transactionDate` | | 아니오 | 바꿀 값 |

- 모르는 필드와 `note` 는 400 이다.

#### Response — 200

```json
{ "symbol": "BTC", "assetType": "crypto",
  "before": { "quantity": 0.1, "averageBuyPrice": 90000000, "totalInvested": 9000000 },
  "after": { "quantity": 0.15, "averageBuyPrice": 92000000, "totalInvested": 13800000 } }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 입력 형식 오류 |
| 400 `PORTFOLIO_INSUFFICIENT_QUANTITY` | 어느 시점이든 보유보다 많이 판다 |
| 404 | 없거나 남의 거래 |

---

### PATCH /api/portfolio/transactions/:id

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `quantity`, `price` | number > 0 | 아니오 | |
| `fee` | number ≥ 0 | 아니오 | |
| `note` | string | 아니오 | 500자까지 |
| `transactionDate` | ISO 8601 | 아니오 | |

- 종목, 자산군, 매수 · 매도는 바꿀 수 없다. 보내면 400 이다.

#### Response — 200

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 모르는 필드 |
| 400 `PORTFOLIO_INSUFFICIENT_QUANTITY` | 고친 뒤 보유가 음수 |
| 404 | 없거나 남의 거래 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 저장 | 생성, 수정, 삭제도 같은 과매도 확인을 한다 (SRV-REQ-168) |
| 지우고 다시 | 종목이나 매수 · 매도를 고치려면 지우고 새로 만든다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀. 응답 모양은 지금 코드 기준
  - FR: FR-42 (SRV-REQ-029 에서 나눔)
- **2026-11-18**: 구현. 과매도는 400, 남의 거래는 404
