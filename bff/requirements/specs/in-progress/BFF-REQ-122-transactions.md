---
id: BFF-REQ-122
split_from: BFF-REQ-028
feature: F006
area: bff
kind: API
title: "투자 > 포지션 > 거래 기록 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 포지션]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

이미 한 거래를 적고 고치고 지우는 API를 정의한다.

주문을 보내지 않는다. 평단과 수량은 서버가 계산한다.

---

## API Specs

### GET /api/app/portfolio/transactions

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `page` | integer | 아니오 | 1 이상, 기본 1 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `data.items[]` | `id`, `symbol`, `assetType`, `name`, `logoUrl`, `side`, `quantity`, `price`, `totalAmount`, `fee`, `transactionDate`. 최신순 |
| `data.page`, `totalPages`, `total`, `namesDegraded` | 쪽 정보 |

### POST /api/app/portfolio/transactions

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | string | 예 | `crypto` · `kr_stock` |
| `symbol` | string | 예 | 영문과 숫자 1~20자 |
| `side` | string | 예 | `buy` · `sell` |
| `quantity` · `price` | number | 예 | 0보다 큼 |
| `transactionDate` | ISO 시각 | 아니오 | 없으면 지금 |

- 응답 201, `data`에 거래 한 건.

### PATCH /api/app/portfolio/transactions/:id

- `quantity`, `price`, `transactionDate`만 받는다. 응답 200, `data`에 거래 한 건.

### POST /api/app/portfolio/transactions/preview

- 새 거래의 본문, 또는 `transactionId`와 고칠 값을 보낸다.

#### Response — 200

```json
{ "success": true, "data": { "symbol": "BTC", "assetType": "crypto", "before": { "quantity": 0, "averageBuyPrice": 0, "totalInvested": 0 }, "after": { "quantity": 0.1, "averageBuyPrice": 95000000, "totalInvested": 9500000 } } }
```

### DELETE /api/app/portfolio/transactions/:id

- 응답 200 `{ "success": true, "data": { "id": "..." } }`.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `VALIDATION_ERROR` | 값의 모양이 틀림, 수정에 종목이나 매수 · 매도를 보냄 |
| `PORTFOLIO_INSUFFICIENT_QUANTITY` | 가진 수량보다 많이 팜. 서버 상태와 코드 그대로 |
| 404 | 거래가 없다 |

---

## API Integration

### 1. 요청 조건

| 호출 | 대기 시간 | 다시 시도 |
|---|---|---|
| 추가, 수정, 삭제 | 5초 | 안 함 |
| 미리보기 | 1.5초 | 안 함 |

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| `crypto` · `kr_stock`이 아닌 거래 | 목록에서 뺀다 |
| 이름을 못 붙임 | 심볼이나 코드를 쓴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 · 31 BFF-REQ-028 · FR-49 · 29 BFF-REQ-118 · FR-32 BFF-REQ-119 · FR-40~42 BFF-REQ-120 · 028-06 · FR-43 · 44 BFF-REQ-122 · FR-26 · 45 · 48 BFF-REQ-101 · FR-20~25 · 27 · 28 · 30 홈은 BFF-REQ-046으로 대체 · FR-46 · 47 설정 한 화면은 만들지 않음
- **2026-11-19**: 대화 보관 한도(`keep`), `INVALID_CURSOR`, 패널 배치 구현, 경로를 `/api/app/coach/panel-layout`으로 정정, 답 링크 `plan` 추가
- **2026-11-18**: 대화, 카드, 브리핑, 포지션, 거래 기록, 알림 구현. 포지션 경로를 `/api/app/portfolio/position`으로 정정
- **2026-11-06**: 옛 3단계 온보딩 계약 은퇴(`BFF-REQ-046`)
- **2026-09-21**: 홈 3블록, 포지션, 알림, 설정 계약 추가(`ADR-002`)
