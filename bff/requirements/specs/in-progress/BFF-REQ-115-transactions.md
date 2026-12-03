---
id: BFF-REQ-115
split_from: BFF-REQ-027
feature: F006
area: bff
kind: FUNC
title: "투자 > 거래 > 거래 기록 수정 기능 정의"
priority: critical
labels: [기능 정의, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

거래 목록, 미리보기, 추가, 수정, 삭제의 동작을 정의한다. 주문이 아니라 원장 기록이다.

---

## Feature Description

### 요청

| 항목 | 동작 |
|---|---|
| 목록 | `GET /api/app/portfolio/transactions?page=`. 한 쪽 50개 |
| 추가 | `POST`. `symbol`, `assetType`, `side`, `quantity`, `price`, `transactionDate`. 201 |
| 수정 | `PATCH /:id`. `quantity` · `price` · `transactionDate`만. 종목이나 매수·매도를 보내면 400 |
| 삭제 | `DELETE /:id`. `{ id }` |
| 미리보기 | `POST /preview`. 바뀌기 전과 후의 수량, 평단, 투자 금액 |

---

### 결과

| 상황 | 결과 |
|---|---|
| 미리보기 값 | 서버 값 그대로. BFF가 평단을 계산하지 않는다 |
| 서버 4xx | 코드 그대로(`PORTFOLIO_INSUFFICIENT_QUANTITY` 400 등) |
| 저장 | 다시 시도하지 않는다. 5초 |
| 미리보기 | 1.5초 |
| 종목 이름 조회 실패 | 심볼과 `namesDegraded` |
| 모르는 자산군 행 | 싣지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-80~85 이 파일
- **2026-11-18**: 구현(FR-80~85)
