---
id: BFF-REQ-008-07
feature: F000
area: bff
kind: API
title: "공통 > 차트 > 기간 값 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코인 차트의 기간 값을 정의한다.

`minute`, `day`, `week`만 받고, 모르는 값은 서버를 부르지 않고 거절한다.

---

## API Specs

### GET /api/investment/crypto/:symbol/chart

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `period` | string | 아니오 | `minute` · `day` · `week` |

- 응답은 서버 차트 그대로다.

#### Error

| 코드 | 경우 |
|---|---|
| 422 `MARKET_CHART_PERIOD_UNSUPPORTED` | `miniute`, `month` 같은 모르는 값 |

---

## API Integration

### 1. 요청 조건

- BFF는 오타를 고쳐 주지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9 · 10 BFF-REQ-008 · FR-4 · 5 · 15~17 BFF-REQ-008-02 · FR-6 · 19 · 20 BFF-REQ-008-03 · FR-7 · 8 BFF-REQ-008-04 · FR-18 BFF-REQ-008-05 · FR-1~3 BFF-REQ-008-06 · FR-12 BFF-REQ-008-07. FR-11은 BFF-REQ-036-02, FR-21(목표 진행률)은 저축 API로 바뀜
- **2026-11-12**: 종목 뉴스의 서버 경로를 측정 태그가 붙는 경로로 바꿈
- **2026-11-06**: `GET /api/app/onboarding/status` 은퇴 (`BFF-REQ-046` FR-6)
- **2026-10-30**: 검색, 409 `TRACKED_ASSET_LIMIT`, 차트 `week` 추가
- **2026-10-28**: 알림 계약 구현
- **2026-09-22**: 닫은 경로 410
- **2026-09-21**: 검색, 북마크, 추적 상한 추가. 알림 1종 (`ADR-002`)
- **2026-09-18**: 관심 종목, 뉴스, 보유 요약, 초대 구현
