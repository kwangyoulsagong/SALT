---
id: FE-REQ-146
split_from: FE-REQ-024
feature: F003
area: fe
kind: API
title: "투자 > 적립 > 이번 달 합계 API 연동 정의"
priority: high
labels: [API 연동, 투자, fe, api, bff, plan]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 화면의 이번 달 적립 합계 API 연동을 정의한다.

월 적립액을 정한 사용자에게 이번 달에 넣은 금액, 계획 대비 비율, 남은 날을 보여 준다.

---

## API Specs

### 이번 달 합계

- 한 달의 실행 금액과 계획 금액을 준다.

`GET /api/app/plan/monthly-summary`

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `month` | `YYYY-MM` | 선택 | 빼면 이번 달(한국 시간) |

#### Response — 200

```json
{ "success": true, "data": { "month": "2026-12", "executedKrw": 250000, "plannedKrw": 1000000, "monthlyBaseKrw": 1000000, "progressPct": 25, "executedWeeks": 1, "totalWeeks": 4, "daysLeft": 28 } }
```

| 필드 | 설명 |
|---|---|
| 금액, 주 수, 남은 날 | 서버 값 |
| `progressPct` | 계획이 0이면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| `400` `VALIDATION_ERROR` | `month` 모양이 틀림 |

---

## API Integration

### 1. 요청 조건

| 위치 | 내용 |
|---|---|
| 호출 | 브라우저에서 부른다. 인증은 HttpOnly 쿠키이고 화면 코드는 토큰을 읽지 않는다 |
| 대상 | BFF 만 부른다 |
| 캐시 | BFF 응답은 `Cache-Control: no-store` |
| 시점 | `configured: true` 일 때만. `month` 를 보내지 않는다 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `executedKrw` | `{금액}원` |
| `progressPct` 있음 | `계획 {금액}원 중 {비율}% · {n}일 남음` |
| `progressPct: null` | `{n}일 남음` |

### 3. Empty / Error

| 상태 | 화면 |
|---|---|
| 실패 | `이번 달 적립 합계를 불러오지 못했어요`. 이번 주 금액은 그대로 둔다 |

### 4. 배치

| 위치 | 내용 |
|---|---|
| `/plan` 아래 2열의 왼쪽 패널 | `이번 달 적립` 과 김프 안내 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FE-REQ-024-band-accumulation-api-integration 에서 나눔
