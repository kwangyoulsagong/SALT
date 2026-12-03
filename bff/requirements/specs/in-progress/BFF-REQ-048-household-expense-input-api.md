---
id: BFF-REQ-048
feature: F013
area: bff
kind: API
title: "가계부 > 지출 입력 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-046-household-expense-api.md
---

## Summary

지출을 적고, 결제 문자를 읽어 후보를 만드는 API를 정의한다.

저장하면 이번 달 합계, 봉투 잔액, 목표 시계 한 줄(예: 목표가 3일 늦어짐)을 함께 받는다.

---

## API Specs

### POST /api/app/household/expenses

- 지출을 적는다. 여러 건은 `POST /expenses/batch`.

**Response — 201**

```json
{ "expenses": [], "savedTotal": 12000, "envelope": null, "monthTotal": 540000, "savedWorkMinutes": null, "goalClock": { "state": "pending" } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `savedTotal` · `monthTotal` | number | 원 |
| `envelope` | object \| null | `key`, `budget`, `spent`, `remaining` |
| `goalClock` | object | `ok`(`goalId`, `title`, `template`, `delayDays`) \| `none`(`reason`) \| `pending` |

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### DELETE /api/app/household/expenses/:id

- 지출을 지운다.

**Response — 200**

`{ id }`

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### POST /api/app/household/parse

- 붙여넣은 결제 문자에서 후보를 만든다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `candidates[]` | array | `amount`, `merchant`, `spentOn`, `installmentMonths`, `paymentMethod`, `category`, `categorySource` |
| `skipped[]` | string[] | 읽지 못한 줄 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### GET /api/app/household/goal-clock

- `pending`이었을 때 다시 묻는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `amount` | number | 예 | 지출 금액 |

**Response — 200**

목표 시계 객체.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### GET /api/app/household/suggestions

- 입력 추천을 읽는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `merchants[]` · `categories[]` · `emotions[]` | array | 최근 가맹점, 분류, 감정 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 읽기는 2초, 저장은 5초이고 저장은 다시 시도하지 않는다. 서버 가계부 서비스(`/household`)로 보낸다.

### 2. 응답 → 화면 매핑

- 숫자와 판정은 서버 값 그대로다. `success` 감싸기 없이 서버 `data`를 돌려준다.

### 3. 조회 동작

- 월, 분류 키, id는 경로에 넣기 전에 인코딩한다. 문자 원문, 감정, 급여는 로그와 오류 보고에 남기지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 서버 4xx | 그대로. 화면이 입력값을 보존한다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 가계부 화면 | 지출 입력 |

### 6. 검증

- 목표 시계가 0.3초를 넘으면 `pending`이다. 금액은 서버 합계를 쓰고 BFF는 더하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · FR-2 · FR-5 이 파일 · FR-3 BFF-REQ-133 · FR-4 BFF-REQ-134~06
- **2026-11-20**: 홈 미리보기용 월 조회 대기 시간 인자
- **2026-11-19**: 서버 4xx의 `field` · `min` · `max` · `unit` · `asset` · `currentWeek` 전달
- **2026-11-18**: 월 화면 `coverage`
- **2026-11-04**: S1a~S1h 구현(`b162ac6f` · `c3b799fd` · `53d91b5c` · `22b71577` · `0ce2a356` · `d6085b85` · `05c5d19c` · `c7843c5a`)
- **2026-10-30**: 신규. 관련: `SRV-REQ-046` · FEATURE-013 · `BFF-REQ-046`
