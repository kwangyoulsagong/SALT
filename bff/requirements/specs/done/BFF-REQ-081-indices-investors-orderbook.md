---
id: BFF-REQ-081
split_from: BFF-REQ-040
feature: F011
area: bff
kind: API
title: "투자 > 국내 주식 > 지수 · 투자자 · 호가 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-10-08
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §BFF/API 영향 · §슬라이스 순서 2
---

## Summary

지수 요약, 투자자별 순매수, 10단계 호가 API를 정의한다.

호가를 처음 보는 종목은 서버가 받는 중이면 `pending`을 준다.

---

## API Specs

### GET /api/app/market/kr/indices

- 지수를 읽는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `items[]` | array | `code`, `name`, `value`, `change`, `changeRate`, `advancers`, `unchanged`, `decliners`, `updatedAt`, `stale` |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

### GET /api/app/market/kr/:code/investors

- 투자자 순매수를 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `days` | integer | - | 1~30, 기본 20 |

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `rows[]` | array | `date`, `individual` · `foreign` · `institution`(`quantity` 문자열, `value` 원) |
| `totals` · `collectedAt` | object \| null | 합계와 수집 시각 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | `days`나 코드 형식 |

### GET /api/app/market/kr/:code/orderbook

- 호가를 읽는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `available` · `pending` | boolean | 사용 가능, 받는 중 |
| `asks` · `bids` | array | `price`, `quantity`(문자열). 10단계 |
| `totalAskQuantity` · `totalBidQuantity` | string \| null | 총잔량 |
| `at` · `fetchedAt` · `stale` | — | 시각 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 코드 형식 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다(게스트 가능). 0.8초까지 기다린다. 호가는 서버가 그때 증권사를 부르므로 5초다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 장 상태나 시세 상태를 모름 | 모양이 틀린 것으로 본다 |
| 모르는 배지 | 버린다 |
| 로고, 휴장 이름, 시간외 값이 없는 옛 응답 | `null` |

### 3. 조회 동작

- BFF는 계산하지도 캐시하지도 않는다. 화면을 떠나면 서버 요청도 끊는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 400, 401, 404 | 그대로 |
| 503 `KR_STOCK_DISABLED` | 200 `disabled`. 화면은 탭을 숨긴다 |
| 그 밖의 5xx, 시간 초과, 모양이 틀림 | 200 `unavailable`. 0원 표를 주지 않는다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 국내 주식 화면 | 표와 상세 |

### 6. 검증

- 서버 필드 이름을 그대로 쓴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-27~29 이 파일
- **2026-10-27**: 호가(FR-29)
- **2026-10-26**: 지수와 투자자(FR-27 · FR-28)
