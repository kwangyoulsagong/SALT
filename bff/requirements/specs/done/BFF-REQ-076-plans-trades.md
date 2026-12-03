---
id: BFF-REQ-076
split_from: BFF-REQ-038
feature: F009
area: bff
kind: API
title: "투자 > 거래 > 매매 계획 · 거래 기록 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

매매 계획을 읽고 만들고 고치며, 이미 한 거래를 계획과 함께 적는 API를 정의한다.

거래를 적을 때 손절가, 이유, 프리모템 답, 체크리스트를 함께 넣을 수 있다. 계획 저장만 실패하면 거래는 남는다.

---

## API Specs

### GET /api/app/coach/plans

- 종목의 매매 계획을 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 종목 |

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "plans": [] } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `plans[]` | array | `id`, `symbol`, `side`, `stopPrice`, `targetPrice`, `plannedQuantity`, `thesis`, `invalidation`, `reviewAt`, `probabilityUp`, `checklist`, `plannedAt`, `locked`, `adherence` |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | `symbol` 형식이 아님 |

### POST /api/app/coach/plans

- 계획을 만든다.

**Request Body**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` · `side` | string | 예 | 종목, 방향 |
| `transactionId` · `stopPrice` · `targetPrice` · `plannedQuantity` | — | - | 연결 거래와 가격 |
| `thesis` · `invalidation` · `reviewAt` · `probabilityUp` · `checklist` | — | - | 이유, 프리모템 답, 점검일, 오를 확률, 체크리스트 |

**Response — 201**

만든 계획 한 건.

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 서버 검증 실패 |

### PATCH /api/app/coach/plans/:id

- 계획을 고친다. `symbol` · `side` · `checklist`는 보내지 않는다.

**Path Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | 예 | 계획 id |

**Response — 200**

고친 계획 한 건.

**Error**

| 코드 | 경우 |
|---|---|
| 400 | id 형식이 아님 |
| 409 | 거래와 연결된 계획의 손절가를 바꾸려 함 |

### POST /api/app/coach/trades

- 이미 한 거래를 적고 계획을 함께 남긴다.

**Request Body**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | `crypto` \| `kr_stock` | - | 없으면 `crypto` |
| `symbol` · `side` · `quantity` · `price` | — | 예 | 수량과 가격은 0보다 커야 한다 |
| `fee` | number | - | 0 이상 |
| `transactionDate` | ISO 문자열 | - | 거래 시각 |
| `plan` | object | - | `stopPrice`, `thesis`, `invalidation`, `checklist { shown, checked }` |

**Response — 201**

```json
{ "success": true, "data": { "transaction": { "id": "…", "assetType": "crypto", "symbol": "BTC", "side": "buy" }, "plan": { "status": "none" } } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `plan.status` | string | `ok` \| `unavailable` \| `none` |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 입력 형식 오류 |
| 4xx | 거래 저장 거절 그대로 |

---

## API Integration

### 1. 요청 조건

- 계획 읽기는 0.8초와 한 번 재시도. 저장은 3초이고 다시 시도하지 않는다.
- 거래 저장(서버 `/portfolio/transactions`)과 계획 저장(`/coach/plans`)을 차례로 부른다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 거래 저장 실패 | 오류 그대로 |
| 거래는 됐고 계획만 실패 | 거래를 남기고 `plan.status: "unavailable"` |
| 손절가, 이유, 프리모템 답이 모두 없음 | 거래만 저장. `plan.status: "none"` |
| 체크리스트만 있음 | 계획을 만들지 않는다 |

### 3. 조회 동작

- 계획 수량은 BFF가 보내지 않는다. 거래 수량을 넣으면 `size_exceeded` 판정이 항상 틀린다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 계획 읽기 5xx, 모양이 틀림 | 200 `unavailable` |
| 저장 실패 | 오류 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 거래 기록 폼 | 거래와 계획 |

### 6. 검증

- 주문 기능은 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 · FR-4 · FR-12 이 파일
- **2026-10-26**: 국내 주식 판 월간 돌아보기, 매매 습관 추가(`BFF-REQ-040`)
- **2026-09-24**: 신설
