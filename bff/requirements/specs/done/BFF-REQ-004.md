---
id: BFF-REQ-004
title: Investment Coach BFF > 익절/손절 플랜 API 정의 · 연동
priority: medium
labels: [API 연동, API 정의, 계약 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

서버 profit plan을 보유 종목별 카드로 바꾸는 `/api/app/profit-plan`을 정의한다.

주문 실행 필드는 없다.

## API Specs

### 익절 · 손절 카드

```
GET /api/app/profit-plan?symbol=
```

| 필드 | 설명 |
|---|---|
| `status` | 서버 값 |
| `cards[]` | 서버 `plans[]`: `symbol` · `status` · `currentPrice` · `averageBuyPrice` · `profitRate`(`unrealizedProfitRate`) · `stages` · `basis`(`volatility` \| `fixed` \| `null`) · `warnings` · `generatedAt` |

## API Integration

### 1. 요청 조건

- 토큰 전달. `symbol`은 대문자로 정규화해 서버 `/profit-plan`에 보낸다.

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전 구현 위치: `bff/src/rest/routes/profit-plan.routes.ts`, `bff/src/rest/controllers/profit-plan.controller.ts`, `bff/src/services/app-profit-plan.service.ts`
