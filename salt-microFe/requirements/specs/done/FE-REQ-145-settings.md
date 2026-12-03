---
id: FE-REQ-145
split_from: FE-REQ-024
feature: F003
area: fe
kind: API
title: "투자 > 적립 > 월 적립액 설정 API 연동 정의"
priority: high
labels: [API 연동, 투자, fe, api, bff, plan]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 화면의 월 적립액 설정 API 연동을 정의한다.

월 적립액 입력 하나만 저장한다. 나누는 비율과 밴드 표는 보여 주기만 한다.

---

## API Specs

### 설정 조회

- 월 적립액, 배분, 밴드 표, 입력 범위를 준다.

`GET /api/app/plan/settings`

#### Response — 200

```json
{
  "success": true,
  "data": {
    "configured": true,
    "monthlyBaseKrw": 1000000,
    "currentMonthlyBaseKrw": 1000000,
    "pending": null,
    "startedWeek": "2026-11-23",
    "allocation": [{ "asset": "btc", "pct": 50, "weeklyBaseKrw": 125000, "editable": false }],
    "bands": [],
    "limits": { "minKrw": 10000, "maxKrw": 10000000, "unitKrw": 1000 }
  }
}
```

| 필드 | 설명 |
|---|---|
| `monthlyBaseKrw` | 마지막에 넣은 값 |
| `currentMonthlyBaseKrw` | 이번 주에 쓰는 값 |
| `pending` | `{ monthlyBaseKrw, effectiveWeek }`. 다음에 반영될 값 |
| `allocation`, `bands` | 읽기 전용(`editable: false`) |
| `limits` | 하한, 상한, 단위. 예시 값이며 서버 설정이 정한다 |

### 설정 저장

- 월 적립액을 저장한다. 첫 저장은 이번 주부터, 수정은 다음 주부터 반영한다.

`PATCH /api/app/plan/settings`

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `monthlyBaseKrw` | number | 필수 | 월 적립액(원) |

#### Response — 200

설정 조회와 같은 모양.

#### Error

| 코드 | 경우 |
|---|---|
| `PLAN_BASE_AMOUNT_INVALID` | 하한, 상한, 단위를 벗어남 |
| `PLAN_BAND_READ_ONLY` | 밴드나 배분 키를 보냄 |

---

## API Integration

### 1. 요청 조건

| 위치 | 내용 |
|---|---|
| 호출 | 브라우저에서 부른다. 인증은 HttpOnly 쿠키이고 화면 코드는 토큰을 읽지 않는다 |
| 대상 | BFF 만 부른다 |
| 캐시 | BFF 응답은 `Cache-Control: no-store` |
| 조회 시점 | 이번 주 계획 조회가 성공한 뒤 |
| 저장 재시도 | 없다 |
| 저장 전 표시 | 저장이 끝나기 전에는 값을 바꾸지 않는다 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `currentMonthlyBaseKrw` | `지금 {금액}원` |
| `pending` | `{금액}원은 {주} 주부터 반영돼요` |
| `allocation` | `{자산} {비율}% · 주간 기본 {금액}원` |
| 저장 성공(처음) | `저장했어요. 이번 주 계획이 나왔어요` |
| 저장 성공(수정) | `저장했어요. 다음 주 계획부터 반영돼요` |

### 3. 조회 동작

- 저장에 성공하면 설정은 응답 값으로 바꾸고, 이번 주 계획과 이번 달 합계를 다시 받는다.

### 4. Empty / Error

| 코드 | 문구 |
|---|---|
| `PLAN_BASE_AMOUNT_INVALID` | 입력 아래 `{min}원부터 {max}원까지, {unit}원 단위로 적어 주세요` |
| `PLAN_BAND_READ_ONLY` | `밴드 표는 바꿀 수 없어요` |
| 그 밖 | `저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FE-REQ-024-band-accumulation-api-integration 에서 나눔
