---
id: BFF-REQ-133
split_from: BFF-REQ-048
feature: F013
area: bff
kind: API
title: "가계부 > 월 화면 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-046-household-expense-api.md
---

## Summary

가계부 월 화면 한 장의 API를 정의한다.

합계, 분류별 지출, 봉투, 하루에 쓸 수 있는 돈, 월말 예상 범위, 지난달 적중, 지출 목록, 달력, 예정, 할부, 리볼빙, 마감을 한 번에 받는다.

---

## API Specs

### GET /api/app/household/month/:ym

- 한 달 화면을 읽는다.

**Path Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `ym` | string | 예 | `2026-12` |

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `month` · `current` | string · boolean | 달 |
| `totals` | object | `total`, `exact`, `approx`, `count` |
| `byCategory[]` · `categories[]` | array | 분류별 지출과 분류 목록 |
| `budget` · `envelopes[]` · `unbudgeted` · `remaining` | — | 예산과 봉투 |
| `dailyAvailable` · `daysLeft` | number \| null | 하루에 쓸 수 있는 돈 |
| `landing` · `landingReason` | object·string \| null | 월말 예상 `low`~`high` |
| `track` | object \| null | 지난 예상의 적중 |
| `coverage` · `coverageReason` | — | 예상 범위 적중 현황 |
| `expenses[]` | array | 지출 목록. 감정, 노동시간, 평소 금액 |
| `recurring` · `installments` · `revolving` | object | 예정, 할부, 리볼빙 띠 |
| `close` | object \| null | 마감 답변 |

- 무지출 달력(`calendar`), 노동시간(`workHours`), 고정비 후보(`fixedCosts`)도 함께 온다.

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
| 가계부 화면 | 월 화면 |

### 6. 검증

- 없음

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 이 파일
- **2026-11-18**: `coverage` 추가
