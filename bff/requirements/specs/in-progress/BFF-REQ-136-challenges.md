---
id: BFF-REQ-136
split_from: BFF-REQ-048
feature: F013
area: bff
kind: API
title: "가계부 > 챌린지 · 모은 돈 보태기 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-046-household-expense-api.md
---

## Summary

챌린지를 시작하고 한 날을 표시하고, 아낀 돈을 저축 목표에 보태는 API를 정의한다.

---

## API Specs

### GET /api/app/household/challenges

- 챌린지 목록을 읽는다.

**Response — 200**

`items[]`, `presets`, `limit`, `openCount`, `canStart`, `periodDaysMax`, `today`, `startMax`, `goals`(`id`, `title`, `template` 또는 `null`).

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### POST /api/app/household/challenges

- 시작한다. 끝내기는 `POST /:id/end`.

**Response — 201**

챌린지 객체.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### PUT /api/app/household/challenges/:id/days/:date

- 한 날을 표시한다. 취소는 `DELETE`.

**Response — 200**

챌린지 객체.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### POST /api/app/household/challenges/:id/savings

- 아낀 돈을 적는다. 지우기는 `DELETE /challenge-savings/:id`.

**Response — 201**

챌린지 객체.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `INVALID_JSON` | 깨진 본문. 본문 조각이 든 메시지는 버린다 |
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로. `field` · `min` · `max` 등 정해진 이름만 옮긴다 |

### POST /api/app/household/challenge-savings/:id/contribute

- 아낀 돈을 저축 목표에 보탠다.

**Request Body**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `goalId` | string | 예 | 저축 목표 |

**Response — 200**

챌린지 객체.

**Error**

| 코드 | 경우 |
|---|---|
| 400 `GOAL_ID_REQUIRED` | 목표를 고르지 않음. 서버를 부르지 않는다 |
| 4xx | 서버의 거절 그대로 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다.
- 보태기는 차례로 부른다. 가계부에서 금액과 날짜를 읽고, 저축에 넣고, 가계부에 보탰다고 표시한다. 화면이 보낸 금액은 쓰지 않는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 저축이 거절 | 가계부를 부르지 않는다 |
| 목록 중 저축 조회 실패 | `goals: null`. 목록은 보여 준다 |

### 3. 조회 동작

- 같은 기록은 저축에 한 번만 들어간다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 저장 실패 | 4xx 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 챌린지 | 목록과 보태기 |

### 6. 검증

- 서버 금액만 저축에 보낸다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4(챌린지) 이 파일
- **2026-11-04**: S1d 구현
