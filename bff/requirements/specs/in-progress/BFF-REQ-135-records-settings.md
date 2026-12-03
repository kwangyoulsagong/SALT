---
id: BFF-REQ-135
split_from: BFF-REQ-048
feature: F013
area: bff
kind: API
title: "가계부 > 감정 · 근무시간 · 분류 · 이야기 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-046-household-expense-api.md
---

## Summary

지출 감정, 근무시간 설정, 안 쓴 날, 고정비 숨기기, 내 분류, 이야기 카드 API를 정의한다.

---

## API Specs

### PUT /api/app/household/expenses/:id/feeling

- 감정을 붙인다. 떼기는 `DELETE`, 다음 날 답은 `POST …/feeling/next`.

**Response — 200**

감정 객체.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### GET /api/app/household/settings/work-hours

- 근무시간 설정을 읽는다. 저장은 `PUT`.

**Response — 200**

`on`, `basis`, `amount`, `monthlyHours`, `defaultMonthlyHours`, `hourly`.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### PUT /api/app/household/no-spend/:date

- 안 쓴 날로 표시한다. 취소는 `DELETE`.

**Response — 200**

`{ date }`.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### POST /api/app/household/fixed-costs/hide

- 고정비 후보를 숨긴다. 되돌리기는 `/show`. 한글 가맹점 키는 본문으로 보낸다.

**Response — 200**

`{ key }`.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### GET /api/app/household/categories

- 분류를 읽는다. 만들기는 `POST`, 고치기는 `PUT /:key`, 보관은 `DELETE /:key`.

**Response — 200**

`categories[]`와 `limit`.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### GET /api/app/household/story/:period

- 이야기 카드를 읽는다.

**Response — 200**

`period`, `scope`, `ready`, `readyOn`, `lines[]`, `categories[]`.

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
| 가계부 화면 | 지출 상세와 설정 |

### 6. 검증

- 없음

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4(감정 · 근무 · 안 쓴 날 · 고정비 · 분류 · 이야기) 이 파일
- **2026-11-04**: S1c · S1e · S1f · S1g 구현
