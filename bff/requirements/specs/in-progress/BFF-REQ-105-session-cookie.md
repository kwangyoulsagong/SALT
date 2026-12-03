---
id: BFF-REQ-105
split_from: BFF-REQ-009
feature: F000
area: bff
kind: UPSTREAM
title: "공통 > 인증 > 웹 세션 쿠키 전달 API 연동"
priority: high
labels: [API 연동, 공통, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

웹 세션 쿠키를 서버 인증 헤더로 바꾸는 동작을 정의한다.

`Authorization` 헤더가 없는 같은 origin 요청에서만 쿠키를 헤더로 바꾼다.

---

## API Specs

| 보내는 곳 | 헤더 |
|---|---|
| 서버 모든 호출 | `Authorization: Bearer {토큰}`. 쿠키는 넘기지 않는다 |

---

## API Integration

### 1. 요청 조건

| 상태 | 결과 |
|---|---|
| 헤더가 있음 | 쿠키를 보지 않는다 |
| `Sec-Fetch-Site`가 `same-origin` · `none` | 쿠키를 쓴다 |
| `same-site` · `cross-site` | 쓰지 않는다 |
| `Sec-Fetch-Site` 없음 | `Origin`이 없거나 `WEB_ORIGINS` 안이면 쓴다 |
| WebSocket | `Origin`이 `WEB_ORIGINS` 안일 때만 |

- 게스트 쿠키 순서는 BFF-REQ-055를 따른다.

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
