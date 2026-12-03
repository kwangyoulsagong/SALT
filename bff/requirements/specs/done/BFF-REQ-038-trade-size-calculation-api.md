---
id: BFF-REQ-038
feature: F009
area: bff
kind: API
title: "투자 > 거래 > 크기 계산 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

거래 크기를 입력할 때 계산 결과를 읽는 API를 정의한다.

수량, 가격, 손절가를 넣으면 최대 손실, 월 손실 한도 남은 비율, 참고 최대 수량, 국내 주식의 하한가와 갭 손실을 보여 준다. 주문은 실행하지 않는다.

---

## API Specs

### POST /api/app/coach/size-check

- 거래 크기를 계산한다. 저장하지 않는다.

**Request Body**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 대문자로 바꾼다 |
| `side` | `buy` \| `sell` | - | 방향 |
| `quantity` · `price` · `stopPrice` | number | - | 수량, 가격, 손절가 |
| `winRate` · `payoffRatio` | number | - | 직접 넣은 추정치 |
| `hasPlan` | boolean | - | 계획 있음 여부 |

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "symbol": "BTC", "side": "buy", "sizingStatus": "ok",
  "maxLossKrw": 120000, "perTradeBudgetRate": 0.6, "referenceMaxQuantity": { "value": 0.012, "limitedBy": "per_trade_budget" },
  "gapScenarios": null, "orderExecution": false, "behavior": null } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `sizingStatus` | string | `ok` \| `stop_not_below_entry` \| `sell_side` |
| `maxLossKrw` · `lossPerUnitKrw` · `perTradeBudgetRate` · `monthlyBudgetRemainingRate` · `monthlyBudgetRemainingKrw` | number \| null | 계산값 |
| `referenceMaxQuantity.limitedBy` | string | `per_trade_budget` \| `single_asset_weight` |
| `volTargetWeight` · `currentWeight` · `projectedWeight` | number \| null | 비중 |
| `consecutiveLoss` · `kelly` | object \| null | 연속 손실, 켈리 비율 |
| `unavailable` | object | 계산 못 한 항목과 이유 |
| `gapScenarios` | object \| null | 국내 주식만. 하한가 손실, 과거 갭 손실, `stop_may_not_fill` |
| `assumptions` | object | `feeRatePerSide`, `sellTaxRate`(코인은 `null`), `targetVolatility`, `maxSingleAssetWeight` |
| `behavior` | object \| null | 내 매매 습관 경고와 진입 전 체크리스트 |
| `orderExecution` | `false` | 주문 기능 없음 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 종목 · id · 형식이 틀림 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로(보유 수량 부족 등) |

---

## API Integration

### 1. 요청 조건

- 0.8초까지 기다린다. 다시 시도하지 않는다. 다음 입력이 새 요청이 된다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 숫자가 아닌 값 | `null`. 0으로 채우지 않는다 |
| 문자열 소수 | 숫자로 읽는다 |
| 하한가 금액이 깨짐 | `gapScenarios` 전체를 `null` |
| `orderExecution`이 `false`가 아님 | 옮기지 않는다 |

### 3. 조회 동작

- 화면을 떠나면 서버 요청도 끊는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 4xx | 그대로 |
| 5xx, 시간 초과, 모양이 틀림 | 200 `{ status: "unavailable" }` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 거래 입력 | 크기 계산 결과 |

### 6. 검증

- 응답에 주문 필드가 없다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 행동 거울 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · FR-9 이 파일 · FR-2 · FR-14 BFF-REQ-075 · FR-3 · FR-4 · FR-12 BFF-REQ-076 · FR-7 · FR-8 · FR-11 · FR-13 BFF-REQ-077 · FR-10 BFF-REQ-078 · FR-5 · FR-6 이 파일들
- **2026-11-10**: F018 주석 정정(`ADR-011`)
- **2026-10-29**: 흔들림 몫과 나빴던 날 평균 통과(FR-14)
- **2026-10-26**: 국내 주식 판 월간 돌아보기, 매매 습관 추가(`BFF-REQ-040`)
- **2026-10-08**: 거래 기록에 `assetType` 추가
- **2026-09-27**: 매매 습관, 결과 태그, 월간 돌아보기, 프리모템 추가(FR-7~13)
- **2026-09-24**: 신설. 관련: `SRV-REQ-038` · `FE-REQ-039`
