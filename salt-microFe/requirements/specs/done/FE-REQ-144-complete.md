---
id: FE-REQ-144
split_from: FE-REQ-024
feature: F003
area: fe
kind: API
title: "투자 > 적립 > 적립 완료 API 연동 정의"
priority: high
labels: [API 연동, 투자, fe, api, bff, plan]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 화면의 이번 주 적립 완료 API 연동을 정의한다.

`이번 주 적립 완료` 를 누르면 자산마다 실제로 넣은 금액을 보낸다. 주문은 나가지 않는다.

---

## API Specs

### 이번 주 적립 완료

- 이번 주에 넣은 금액을 적는다. 다시 보내면 고쳐진다.

`POST /api/app/plan/weekly/complete`

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `weekOf` | string(`YYYY-MM-DD`) | 필수 | 이번 주 월요일 |
| `executions[].asset` | `btc` \| `kospi` | 필수 | 같은 자산을 두 번 넣지 않는다 |
| `executions[].amountKrw` | 정수 | 선택 | 빼면 계획 금액으로 적는다 |

#### Response — 200

```json
{ "success": true, "data": { "weekOf": "2026-11-30", "streakWeeks": 4, "cumulativeKrw": 1000000 } }
```

#### Error

| 코드 | 경우 |
|---|---|
| `400` `VALIDATION_ERROR` | 본문 모양이 틀림 |
| `PLAN_EXECUTION_INVALID` | 적을 수 있는 금액 범위를 넘음 |
| `PLAN_WEEK_NOT_CURRENT` | 이번 주가 아님 |
| `PLAN_NOT_CONFIGURED` | 월 적립액 설정 전 |

---

## API Integration

### 1. 요청 조건

| 위치 | 내용 |
|---|---|
| 호출 | 브라우저에서 부른다. 인증은 HttpOnly 쿠키이고 화면 코드는 토큰을 읽지 않는다 |
| 대상 | BFF 만 부른다 |
| 캐시 | BFF 응답은 `Cache-Control: no-store` |
| 재시도 | 없다 |
| 겹쳐 누름 | 보내는 동안 두 번째 제출을 무시한다 |
| 금액 | 입력한 정수를 그대로 보낸다 |

### 2. 응답 → 화면 매핑

| 상태 | 화면 |
|---|---|
| 보내는 중 | 보낸 금액을 `적립함 · {금액}원` 으로 먼저 보인다 |
| 성공 | `이번 주 적립을 기록했어요` |
| 실패 | 먼저 보인 값을 되돌린다 |

### 3. 조회 동작

- 끝나면 이번 주 계획, 설정, 이번 달 합계를 다시 받는다.
- 연속 주와 누적 금액은 다시 받은 서버 값이다.

### 4. Empty / Error

| 코드 | 문구 |
|---|---|
| `PLAN_EXECUTION_INVALID` | `적을 수 있는 금액 범위를 넘었어요. 금액을 줄여 다시 적어 주세요.` |
| `PLAN_WEEK_NOT_CURRENT` | `주가 바뀌었어요. 새 주 계획을 다시 불러왔어요.` |
| `PLAN_NOT_CONFIGURED` | `월 적립액을 먼저 정해 주세요.` |
| 그 밖 | `기록하지 못했어요. 잠시 뒤 다시 눌러 주세요.` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| `/plan` `이번 주 적립` 패널 아래쪽 | `이번 주 적립 기록` 입력과 버튼 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FE-REQ-024-band-accumulation-api-integration 에서 나눔
