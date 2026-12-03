---
id: BFF-REQ-069
split_from: BFF-REQ-029
feature: F006
area: bff
kind: UPSTREAM
title: "투자 > 포지션 · 거래 > 서버 호출 API 연동"
priority: critical
labels: [API 정의, API 연동, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

포지션 요약, 평가 금액 흐름, 거래 목록과 쓰기를 위한 서버 호출을 정의한다.

---

## API Specs

### GET /portfolio/position 외 포지션 API

- BFF가 부르는 서버 경로다.

**Request Body**

| 서버 | 최대 대기 |
|---|---|
| `GET /portfolio/position` · `/position/flow?range=` | 기본 10초 |
| `GET /portfolio/transactions` | 기본 10초 |
| `POST /portfolio/transactions/preview` | 1.5초 |
| `POST` · `PATCH` · `DELETE /portfolio/transactions` | 5초 |

**Response — 200**

- 첫 화면 요약과 4축 레이더를 한 번에 받는다.

---

## API Integration

### 1. 요청 조건

- 토큰을 전달한다. 저장, 삭제, 미리보기는 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 기간 | `1w` · `1m` · `3m` · `1y`만. 그 밖은 400 `INVALID_RANGE` |
| 미리보기의 평단, 수량, 총액 | 서버 값 그대로 |

### 3. 조회 동작

- 서버 홈 화면을 조립하는 경로는 만들지 않는다. 홈은 요약 카드가 맡는다(`BFF-REQ-046`).

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 영역별 실패 | 상태로 표시 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 포지션 화면 | 요약, 레이더, 거래 |

### 6. 검증

- 평단을 BFF가 계산하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-52~54 · FR-57 이 파일
- **2026-11-18**: 거래 쓰기 연결(FR-52~57)
