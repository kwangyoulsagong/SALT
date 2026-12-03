---
id: BFF-REQ-068
split_from: BFF-REQ-020
feature: F003
area: bff
kind: API
title: "투자 > 밴드 적립 > 이번 달 합계 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

밴드 적립 이번 달 합계 API를 정의한다.

이번 달에 적립한 금액, 계획 금액, 진행률, 주 수, 남은 날을 내려준다.

---

## API Specs

### GET /api/app/plan/monthly-summary

- 한 달 합계를 돌려준다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `month` | string | 아니오 | `YYYY-MM` |

#### Response — 200

```json
{ "success": true, "data": { "month": "2026-12", "executedKrw": 150000, "plannedKrw": 600000, "monthlyBaseKrw": 600000, "progressPct": 25, "executedWeeks": 1, "totalWeeks": 4, "daysLeft": 28 } }
```

| 필드 | 설명 |
|---|---|
| `progressPct` | 계획이 0이면 `null` |
| `monthlyBaseKrw` | 설정 전이면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `VALIDATION_ERROR` | `month` 형식이 틀렸다 |

---

## API Integration

### 1. 요청 조건

- 로그인해야 한다.
- 개인 금액이 있어 `Cache-Control: no-store`로 응답한다.
- 서버 `GET /plan/monthly-summary`를 1.5초 안에 부른다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-18 이 파일
- **2026-11-19**: FR 대조 정리, in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현
- **2026-09-21**: 설정 계약 변경(D9), 이번 달 합계 신설(B20), 온보딩 저장 경로(B12)
