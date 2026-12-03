---
id: BFF-REQ-009
feature: F000
area: bff
kind: UPSTREAM
title: "공통 > 서버 호출 > 쓰기와 오류 API 연동"
priority: high
labels: [API 연동, 공통, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

BFF가 서버를 부를 때의 재시도와 오류 전달을 정의한다.

쓰기 요청은 다시 시도하지 않고, 서버의 거절 코드는 그대로 화면에 전달한다.

---

## API Specs

| 용도 | 서버 | 대기 시간 | 다시 시도 |
|---|---|---|---|
| 초대 확인 | `GET /api/auth/invite/check` | 10초 | 안 함 |
| 초대 수락 | `POST /api/auth/invite/accept` | 10초 | 안 함 |
| 로그인, 토큰 갱신 | `POST /api/auth/login` · `/refresh` | 10초 | 안 함 |
| 종목 뉴스 | `GET /api/market-intelligence/:symbol/news` | 10초 | 안 함 |
| 관심 종목 | `GET` · `POST` · `DELETE /api/investment/watchlist` | 10초 | 안 함 |
| 종목 검색 | `GET /api/investment/search` | 400ms | 1회 |

---

## API Integration

### 1. 요청 조건

- 대시보드, 피드, 미션, 포인트, 업적, 회원 가입, 비밀번호 변경, 계정 삭제(옛 경로) 호출은 두지 않는다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 403 `INVITE_*`, 409 `TRACKED_ASSET_LIMIT`, 410, 422 | 상태와 코드 그대로 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 BFF-REQ-009 · FR-10~12 BFF-REQ-009-02 · FR-30~33 BFF-REQ-009-03 · FR-40~42 BFF-REQ-009-02 · FR-50~53 BFF-REQ-008-05 · FR-54 BFF-REQ-009-04 · FR-20~22 BFF-REQ-008-07
- **2026-11-21**: 화면이 숨으면 웹이 WebSocket을 닫음. BFF 계약 변경 없음
- **2026-11-05**: 웹 세션 쿠키 → `Authorization` (FR-54)
- **2026-11-02**: 시세 워커를 상시 실행 (`OPS-002`)
- **2026-10-30**: 검색 호출 구현, 서버 시세 작업은 유지하기로 정정
- **2026-10-29**: 차트 기간은 BFF가 422로 거절
- **2026-09-21**: 검색, 북마크, 추적 상한 호출 추가
