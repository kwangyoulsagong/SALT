---
id: BFF-REQ-026
feature: F004
area: bff
kind: PERF
title: "투자 > 코치 > 조회 성능 정의"
priority: critical
labels: [성능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 화면 API의 응답 시간과 조회 규칙을 정의한다.

---

## Requirements

### 응답 시간(p95)

| API | 목표 |
|---|---|
| `GET /api/app/ai-coach/preview` | 450ms |
| `GET /api/app/ai-coach/detail` | 200ms |
| `GET /api/app/coach/report` | 450ms |
| `GET /api/app/coach/scoreboard` | 350ms |
| `GET /api/app/coach/generation-status` | 50ms |
| `GET /api/app/profit-plan` | 200ms |
| `GET /api/app/signal-performance` | 350ms |
| `POST /api/app/trade-preflight` | 150ms |
| `GET /api/app/behavior-coach` | 250ms |
| `POST /api/app/ai-coach/feedback` | 100ms |
| `POST /api/ai-coach/generate` | 200ms(202) |
| BFF가 더하는 시간 | 20ms 이하 |

---

### 조회 규칙

- 종목 판단은 판단과 뉴스를 병렬로 부른다. 두 모드가 한 응답이라 모드 전환은 호출을 만들지 않는다.
- 화면이 연결을 끊으면 서버 요청도 끊는다.
- 코치 리포트는 서버를 한 번만 부른다. BFF가 원천을 따로 부르지 않는다.
- 새 캐시를 두지 않는다. 예외는 종목 판단의 10분 직전 응답이다(`BFF-REQ-024`).
- 서버가 정한 표본, 후보, 실패 사례 상한을 BFF가 자르지 않는다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 AI 코치 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10~13 · FR-20 · FR-21 · FR-30~32 · FR-50~53 이 파일 · FR-1~6 · FR-40~45 · FR-54 BFF-REQ-112
- **2026-11-13**: 종목 패널 실측 157종목 p95 144ms
- **2026-09-21**: 종목 판단 200ms, 코치 리포트 450ms
- **2026-09-09**: 초판. 관련: `BFF-REQ-023`~`025` · `SRV-REQ-027`
