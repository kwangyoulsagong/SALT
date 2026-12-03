---
id: BFF-REQ-004
title: "Investment Coach BFF > 익절 · 손절 플랜 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 계약 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

익절·손절 계획을 보유 종목별 카드로 받는 API를 정의한다.

종목마다 현재가, 평균 매수가, 수익률, 단계별 가격, 가격선 근거(`volatility` · `fixed`)를 보여 준다. 주문 필드는 없다.

---

## API Specs

### GET /api/app/profit-plan

- 보유 종목별 익절·손절 카드를 읽는다. 로그인이 필요하다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 아니요 | 대문자로 바꿔 서버에 보낸다 |

**Response — 200**

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "cards": [
      {
        "symbol": "BTC",
        "status": "ok",
        "currentPrice": 142300000,
        "averageBuyPrice": 130000000,
        "profitRate": 9.46,
        "stages": [],
        "basis": "volatility",
        "warnings": [],
        "generatedAt": "2026-12-01T00:00:00.000Z"
      }
    ]
  }
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | string | 서버 값 |
| `cards[]` | array | 서버 `plans[]` |
| `cards[].profitRate` | number | 서버 `unrealizedProfitRate` |
| `cards[].basis` | `volatility` \| `fixed` \| null | 가격선 근거. 모르는 값은 `null` |
| `symbol` · `status` · `currentPrice` · `averageBuyPrice` · `stages` · `warnings` · `generatedAt` | — | 서버 값 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

---

## API Integration

### 1. 요청 조건

- 서버 `GET /profit-plan?symbol=`을 부른다. 토큰을 그대로 전달한다.

### 2. 응답 → 화면 매핑

| 서버 | 화면 |
|---|---|
| `plans[]` | `cards[]` |
| `unrealizedProfitRate` | `profitRate` |

### 3. 조회 동작

- 다시 시도하지 않는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| `plans`가 없음 | `cards: []` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 코치 화면 | 익절 카드 |

### 6. 검증

- 응답에 주문 실행 관련 필드가 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 원문에 FR 번호 없음. 이 파일
- **2026-09-29**: `basis` 추가(`BFF-REQ-039` FR-4)
- **2026-05-25**: 초판
