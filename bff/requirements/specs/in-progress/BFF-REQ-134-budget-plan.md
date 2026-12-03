---
id: BFF-REQ-134
split_from: BFF-REQ-048
feature: F013
area: bff
kind: API
title: "가계부 > 예산 · 템플릿 · 예정 · 마감 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-046-household-expense-api.md
---

## Summary

예산, 반복 지출 템플릿, 예정 확인, 월 마감 API를 정의한다.

---

## API Specs

### GET /api/app/household/budget

- 예산을 읽는다.

**Response — 200**

`method`, `income`, `savingsShare`, `salaryShare`, `envelopes[]`, `total`, `updatedAt` 또는 `null`.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### PUT /api/app/household/budget

- 예산을 저장한다.

**Response — 200**

저장한 예산.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### GET /api/app/household/templates

- 템플릿 목록을 읽는다. 만들기는 `POST`, 고치기는 `PUT /:id`, 끝내기는 `DELETE /:id`.

**Response — 200**

`templates[]`와 `limit`.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### POST /api/app/household/occurrences/:id/confirm

- 예정을 지출로 확인한다. 건너뛰기는 `/skip`.

**Response — 201**

`occurrenceId`와 `record`(지출 입력 응답).

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### POST /api/app/household/month/:ym/close

- 월을 마감한다.

**Response — 200**

`month`, `closedAt`, `answers { satisfied, tryNext, knownNext }`.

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
| 가계부 화면 | 예산과 마감 |

### 6. 검증

- 없음

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4(템플릿 · 예산 · 예정 · 마감) 이 파일
- **2026-11-04**: S1b 구현
