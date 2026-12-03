---
id: BFF-REQ-078
split_from: BFF-REQ-038
feature: F009
area: bff
kind: API
title: "투자 > 거래 > 월간 돌아보기 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

한 달 거래를 돌아보는 API를 정의한다.

거래 수, 계획 지킴, 가장 큰 실수 태그, 보유만 했을 때와의 차이, 원칙에서 벗어난 날 수, 이번 달에 고칠 한 가지를 보여 준다.

---

## API Specs

### GET /api/app/coach/review/monthly

- 월간 돌아보기를 읽는다. 국내는 `GET /api/app/coach/review/monthly/kr-stock`.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `month` | `YYYY-MM` | - | 없으면 서버가 지난달(KST)을 고른다 |

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "assetType": "crypto", "month": "2026-11", "reviewStatus": "ok", "review": {}, "availableMonths": ["2026-11"] } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `reviewStatus` | string | `ok` \| `month_not_closed` \| `no_ledger` \| `truncated` |
| `review.activity` | object | `tradeCount`, `buyCount`, `sellCount`, `closedCount` |
| `review.topMistake` · `oneThing` | object · string \| null | 가장 큰 실수, 고칠 한 가지 |
| `review.ipsDeviation` | object | `scope` `all_assets` \| `asset_type` |
| `review.brier` | object \| null | 확률 점수 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | `month` 형식 |

---

## API Integration

### 1. 요청 조건

- 1.5초까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| `ipsDeviation.scope`를 모름 | `asset_type` |

### 3. 조회 동작

- 화면을 떠나면 서버 요청도 끊는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 5xx, 시간 초과, 모양이 틀림 | 200 `unavailable` |
| 4xx | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 월간 돌아보기 화면 | 코인과 국내 각각 |

### 6. 검증

- 형식이 틀린 `month`는 서버를 부르지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10 이 파일
- **2026-10-26**: 국내 판 추가
- **2026-09-27**: 신설(FR-10)
