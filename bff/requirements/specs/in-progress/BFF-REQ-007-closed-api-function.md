---
id: BFF-REQ-007
feature: F000
area: bff
kind: FUNC
title: "공통 > 닫은 API 기능 정의"
priority: high
labels: [기능 정의, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

쓰지 않거나 새 API로 바뀐 경로를 부를 때의 동작을 정의한다.

예: `/api/goals`를 부르면 410과 대체 경로 `/api/app/savings`를 받는다.

---

## Feature Description

### 동면 경로

| 항목 | 동작 |
|---|---|
| 대상 | `/api/app/feed` · `/api/missions` · `/api/users/points` · `/api/users/achievements` · `/api/dashboard` · `/api/users/dashboard` |
| 응답 | 410 `ENDPOINT_DORMANT`, `revivable: true`, `message: "This endpoint is dormant"` |
| 기록 | 경로마다 한 번만 경고를 남긴다 |

- 코드는 남겨 두고 경로 목록은 한 곳에 둔다.

---

### 바뀐 경로

| 옛 경로 | 대체 |
|---|---|
| `/api/goals` | `/api/app/savings` |
| `/api/app/onboarding/status` | `/api/app/onboarding` |
| `/api/app/ai-coach/scenario` · `/explanation` | `/api/app/ai-coach/panel` |

- 410 `ENDPOINT_RETIRED`, `revivable: false`, `replacement`에 대체 경로가 온다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 검색 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~5 · FR-10~15 · FR-62 · FR-90 · FR-91 이 파일 · FR-20~24 BFF-REQ-091 · FR-30~34 · FR-80~82 BFF-REQ-092 · FR-40~43 · FR-73 · FR-74 BFF-REQ-093 · FR-70~72 · FR-75 BFF-REQ-094 · FR-50~52 BFF-REQ-095 · FR-60~64 BFF-REQ-096 · FR-6 · FR-83~86 미구현
- **2026-11-13**: 코치 두 경로를 바뀐 경로에 추가
- **2026-11-06**: 온보딩 상태 경로 추가
- **2026-11-03**: `/api/goals` 추가
- **2026-10-27**: 홈 조립에서 닫은 API 제거
- **2026-09-22**: 동면 410 구현. 관련: `BFF-REQ-036` · `SRV-REQ-009` · `ADR-002`
