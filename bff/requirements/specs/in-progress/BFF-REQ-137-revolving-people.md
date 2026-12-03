---
id: BFF-REQ-137
split_from: BFF-REQ-048
feature: F013
area: bff
kind: API
title: "가계부 > 리볼빙 · 사람 장부 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-046-household-expense-api.md
---

## Summary

리볼빙 적기와 사람별 경조사 장부 API를 정의한다.

---

## API Specs

### GET /api/app/household/revolving

- 리볼빙 목록을 읽는다. 적기 `POST`, 고치기 `PUT /:id`, 끝내기 `POST /:id/end`.

**Response — 200**

`open[]`, `ended[]`, `limit`, `canAdd`, `ratioMin`, `ratioMax`, `rateMax`, `monthMin`, `monthMax`, `horizonMonths`, `assumption`.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### GET /api/app/household/people

- 사람 장부를 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `year` · `person` | — | - | 거르기 |

**Response — 200**

`year`, `person`, `people[]`, `entries[]`, `envelope`, `gave`, `received`, `occasions`, `today`, `yearMin`, `yearMax`.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### POST /api/app/household/people/entries

- 기록을 적는다. 고치기 `PUT /:id`, 지우기 `DELETE /:id`.

**Response — 201**

기록 객체.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### PUT /api/app/household/people/envelope/:year

- 해마다 경조 봉투를 정한다. 지우기 `DELETE`.

**Response — 200**

봉투 객체.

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
| 가계부 화면 | 리볼빙과 사람 장부 |

### 6. 검증

- 없음

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4(리볼빙 · 사람 장부) 이 파일
- **2026-11-05**: S1h 구현(리볼빙 4개, 사람 장부 6개 경로)
