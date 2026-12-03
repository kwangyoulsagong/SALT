---
id: BFF-REQ-072
split_from: BFF-REQ-036
feature: F000
area: bff
kind: CHORE
title: "공통 > BFF > 닫은 경로 응답 기능 정의"
priority: medium
labels: [기능 정의, bff]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

닫은 API 경로의 응답을 정의한다.

쓰지 않는 경로는 404가 아니라 410으로 답한다.

---

## Feature Description

### 잠시 닫은 경로

| 항목 | 동작 |
|---|---|
| 대상 | `/api/app/feed` · `/api/missions` · `/api/users/points` · `/api/users/achievements` · `/api/dashboard` · `/api/users/dashboard` |
| 응답 | 410, `code: "ENDPOINT_DORMANT"`, `revivable: true` |
| 호출 기록 | 경로마다 한 번 |

- 다시 열 수 있게 코드는 남겨 둔다.

### 새 경로로 바뀐 경로

| 닫은 경로 | `replacement` |
|---|---|
| `/api/goals` | `/api/app/savings` |
| `/api/app/onboarding/status` | `/api/app/onboarding` |
| `/api/app/ai-coach/scenario` | `/api/app/ai-coach/panel` |
| `/api/app/ai-coach/explanation` | `/api/app/ai-coach/panel` |

- 410, `code: "ENDPOINT_RETIRED"`, `revivable: false`로 답한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 · 5 이 파일 (관련 `BFF-REQ-007` · `BFF-REQ-008` FR-11)
- **2026-09-22**: 신설 · 구현
