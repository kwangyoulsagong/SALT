---
id: BFF-REQ-103
split_from: BFF-REQ-009
feature: F000
area: bff
kind: UPSTREAM
title: "공통 > 서버 호출 > 응답 의존 값 API 연동"
priority: high
labels: [API 연동, 공통, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

화면이 의존하는 서버 응답과 서버 구조 변경 때의 규칙을 정의한다.

BFF는 서버 경로만 알고, 서버 내부 구조가 바뀌어도 BFF 코드는 바뀌지 않는다.

---

## API Specs

| 서버 응답 | 쓰는 화면 |
|---|---|
| `GET /api/investment/market/overview` 전체 | 실시간 시세 표. 바꾸지 않는다 |
| `GET /api/market-intelligence/:symbol/dashboard` | 심리 온도계와 큰손 게이지. 그대로 전달 |
| `GET /api/portfolio/summary` | 홈 주식 영역 |

---

## API Integration

### 1. 요청 조건

- 서버 경로가 바뀌면 계약 변경이다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 필드 없음 | 기본값을 만들지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 BFF-REQ-009 · FR-10~12 BFF-REQ-103 · FR-30~33 BFF-REQ-104 · FR-40~42 BFF-REQ-103 · FR-50~53 BFF-REQ-100 · FR-54 BFF-REQ-105 · FR-20~22 BFF-REQ-102
- **2026-11-21**: 화면이 숨으면 웹이 WebSocket을 닫음. BFF 계약 변경 없음
- **2026-11-05**: 웹 세션 쿠키 → `Authorization` (FR-54)
- **2026-11-02**: 시세 워커를 상시 실행 (`OPS-002`)
- **2026-10-30**: 검색 호출 구현, 서버 시세 작업은 유지하기로 정정
- **2026-10-29**: 차트 기간은 BFF가 422로 거절
- **2026-09-21**: 검색, 북마크, 추적 상한 호출 추가
