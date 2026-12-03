---
id: BFF-REQ-104
split_from: BFF-REQ-009
feature: F000
area: bff
kind: UPSTREAM
title: "공통 > 시세 > 가격 캐시와 워커 API 연동"
priority: high
labels: [API 연동, 공통, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

BFF 가격 캐시를 쓰고 갱신하는 동작을 정의한다.

코인은 캐시가 서버 값보다 새로우면 캐시를 쓰고, 국내 주식은 서버 값만 쓴다. 워커가 5초마다 캐시를 서버에 보낸다.

---

## API Specs

| 호출 | 주기 |
|---|---|
| `GET /api/investment/internal/symbols`, `/internal/market/symbols` | 10초마다 구독 종목 갱신 |
| `POST /api/investment/internal/update-prices` | 5초마다 |
| `POST /api/portfolio/internal/update-prices` | 5초마다 |

---

## API Integration

### 1. 응답 → 화면 매핑 (관심 종목)

| 상태 | 결과 |
|---|---|
| 코인: 서버 가격이 없거나 캐시가 더 새로움 | 캐시 값 |
| 국내 주식 | 서버 값 |
| 가격이 없거나 60초보다 오래됨 | `priceStale: true` |

- 캐시에 없는 종목 때문에 서버를 다시 부르지 않는다.

### 2. 조회 동작

- 화면이 구독한 종목은 서버 목록 조회가 실패해도 구독한다.
- 두 저장 호출 중 하나가 실패해도 다른 하나는 반영한다.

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
