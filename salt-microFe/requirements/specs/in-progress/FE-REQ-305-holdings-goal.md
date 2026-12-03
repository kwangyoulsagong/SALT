---
id: FE-REQ-305
split_from: FE-REQ-012
feature: F000
area: fe
kind: API
title: "공통 > 보유 요약 · 목표 만들기 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

홈의 보유 요약 조회와 저축 목표 만들기 호출을 정의한다.

홈의 투자 영역과 새 저축 목표 화면에서 쓴다.

---

## API Specs

### 보유 요약

`GET /api/app/portfolio/summary`

#### Response — 200

```json
{ "items": [ { "symbol": "BTC", "name": "비트코인", "logoUrl": null, "assetType": "crypto", "currentValue": 0, "profitRate": 0 } ], "totalKrw": 0, "fxRateUsed": null, "fxBasisCode": null, "namesDegraded": false }
```

| 필드 | 설명 |
|---|---|
| `name` | 이름을 못 찾으면 종목 코드 |
| `namesDegraded` | 이름을 못 붙인 항목이 있음. 금액은 그대로다 |

---

### 목표 만들기

`POST /api/app/savings/goals`

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `title` | string | O | 목표 이름 |
| `template` | string | O | 목표 종류 |
| `targetAmount` | number | O | 목표 금액 |
| `targetDate` | string | X | 목표일 |
| `monthlyPlan` | number | X | 월 저축액 |
| `includeInterest` | boolean | O | 이자 포함 여부 |
| `annualRate` | number | X | 연이율 |

#### Response — 200

- 서버가 계산한 목표 상세.

---

## API Integration

### 1. 조회 동작

| 항목 | 동작 |
|---|---|
| 보유 요약 | 실패하면 보유 목록 불러오기 실패 문구를 보여 준다 |
| 목표 만들기 | 실패는 상태 코드와 `code`로 구분한다 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-32, FR-36, FR-66
- **2026-09-23**: 목표 조회를 BFF로 옮기고 지출 분석 호출을 삭제
