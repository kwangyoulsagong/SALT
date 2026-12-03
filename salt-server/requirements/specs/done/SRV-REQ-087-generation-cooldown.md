---
id: SRV-REQ-087
split_from: SRV-REQ-027
feature: F004
area: srv
kind: PERF
title: "코치 > 추천 생성 · 재생성 쿨다운 성능 정의"
priority: critical
labels: [성능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 추천 생성과 수동 재생성 쿨다운의 성능 기준을 정의한다.

생성 요청은 바로 202 를 돌려주고 뒤에서 만들며, 수동 재생성은 5분에 한 번만 받는다.

---

## Requirements

| API | 예산 | 측정 p95 |
|---|---|---|
| `POST /api/ai-coach/generate` | 비동기. 생성 6s (p95) | |
| `GET /api/coach/generation-status` | 20ms | 서버 1.0ms, BFF 1.6ms |

---

### 생성

| 항목 | 기준 |
|---|---|
| 응답 | 202 를 먼저 돌려주고 생성은 뒤에서 한다. 동기로 기다리게 하지 않는다 |
| 문장 | 저장 추천 생성은 LLM 을 부르지 않는다 |

---

### 쿨다운

| 항목 | 기준 |
|---|---|
| 길이 | 300초. 설정 `COACH_REGENERATE_COOLDOWN_SECONDS` |
| 판정 | `coach_generation_logs (user_id, requested_at DESC)` 인덱스 한 번 |
| 거절 | 429 와 `retryAfterSeconds` |
| 기록 | 실패한 요청과 거절한 요청도 로그에 남긴다 |
| 보존 | 90일. 생성이 끝날 때마다 오래된 로그를 지운다. 지우기가 실패해도 생성은 계속한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10, FR-20~24, FR-43 (SRV-REQ-027 에서 나눔)
- **2026-11-19**: 로그 보존 90일 구현
