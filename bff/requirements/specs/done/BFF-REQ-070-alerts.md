---
id: BFF-REQ-070
split_from: BFF-REQ-029
feature: F006
area: bff
kind: UPSTREAM
title: "투자 > 알림 > 서버 호출 API 연동"
priority: critical
labels: [API 정의, API 연동, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

알림 목록, 읽음 처리, 알림 설정을 위한 서버 호출을 정의한다.

---

## API Specs

### GET /notifications 외 알림 API

- BFF가 부르는 서버 경로다.

**Request Body**

| 서버 | 용도 |
|---|---|
| `GET /notifications` · `/unread-count` | 목록과 안 읽은 수 |
| `PATCH /notifications/:id/read` · `/read-all` | 읽음 처리 |
| `GET /notifications/prefs` · `PUT /prefs/:domain` | 알림 설정 |

**Response — 200**

- 목록은 `items`, `page`, `size`, `total`이다.

---

## API Integration

### 1. 요청 조건

- 토큰을 전달한다. 읽음 처리와 설정 저장은 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| `total` | 다음 쪽 번호(`nextPage`) 계산 |

### 3. 조회 동작

- 다시 시도하지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 4xx | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 알림 화면 | 목록 |

### 6. 검증

- 알림을 만드는 경로는 열지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-50 · FR-51 · FR-55 이 파일
- **2026-11-18**: 알림 화면 연결(FR-50 · FR-51 · FR-55)
