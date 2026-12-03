---
id: FE-REQ-337
split_from: FE-REQ-028
feature: F004
area: fe
kind: API
title: "투자 > 종목 > 주문 전 계산 API 연동 정의"
priority: critical
labels: [API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

주문 전 계산의 API 연동을 정의한다.

입력이 정해지면 손실, 목표 손익, 비중을 서버가 계산해 보여 준다.

---

## API Specs

### 주문 전 계산

- 계산만 한다. 주문하지 않는다.

`POST /api/app/trade-preflight`

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | Y | 종목 |
| `entryPrice` | number | Y | 진입가 |
| `stopLossRate` | number | N | 음수 소수. −1.5%는 `-0.015` |
| `takeProfitPrices` | number[] | Y | 직접 넣은 목표가만. 없으면 `[]` |
| `amount` | number | Y | 금액(원) |
| `mode` | `scalp` \| `long_term` | Y | 모드 |

Response — 200

| 필드 | 설명 |
|---|---|
| `assetType` | `crypto` \| `kr_stock` |
| `orderExecution` | 늘 `false` |
| `calculation` | 손절가, 손익비, 최대 손실 금액 · 비율, 목표 손익, 진입 후 비중. 기준이 없으면 `null` |
| `portfolioImpact` | 평가금 합, 이 종목 금액, 진입 후 값 |
| `checklist` | `key`, `passed`, `label`, `severity` |
| `warnings` | `missing_stop_price`, `weak_risk_reward`, `concentration_risk`, `stale_price` |
| `dataFreshness` | `priceUpdatedAt`, `stale` |

- 응답에 주문을 막는 필드가 없다.

---

## API Integration

### 1. 요청 조건

| 항목 | 값 |
|---|---|
| 시점 | 입력이 300ms 동안 바뀌지 않으면 |
| 다시 시도 | 0회 |
| 취소 | 입력이 바뀌면 이전 요청을 취소 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| 비율 | 소수를 %로 (0.28 → 28%) |
| `null` | 0으로 쓰지 않는다 |

### 3. 조회 동작

| 항목 | 값 |
|---|---|
| 같은 입력 | 30초 동안 다시 부르지 않는다 |
| 새 결과 전 | 이전 결과를 둔다 |

### 4. Empty / Error

| 상황 | 동작 |
|---|---|
| 입력 부족 | 부르지 않는다 |
| 검증 실패(4xx) | 다시 시도하지 않는다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 종목 상세 | 주문 전 체크 |

### 6. 검증

- 금액과 비율을 화면에서 계산하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40~43 · FR-87
