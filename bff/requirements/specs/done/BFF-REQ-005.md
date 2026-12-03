---
id: BFF-REQ-005
title: Investment Coach BFF > 신호 성과 API 정의 · 연동
priority: medium
labels: [API 연동, API 정의, 계약 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

서버 signal performance를 성과 카드용 `metrics` · `samples`로 바꾸는 `/api/app/signal-performance`를 정의한다.

## API Specs

### 신호 성과

```
GET /api/app/signal-performance?symbol=&signalKey=
```

| 필드 | 설명 |
|---|---|
| `status` · `signalType` · `generatedAt` | 서버 값 |
| `metrics` | `sampleCount` · `winRate` · `avgReturn` · `worstObservedReturn`(`BFF-REQ-024` FR-39, 별칭 금지) · `lowSample` · `horizonHours` · `alwaysUpRate` · `excessWinRate` |
| `samples[]` | 서버 값 |

## API Integration

### 1. 요청 조건

- 토큰 전달. query는 `URLSearchParams`로 만들어 `/signal-performance`에 보낸다(`symbol`은 대문자).

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 샘플 없음 | `status`와 `null` metric |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전 구현 위치: `bff/src/rest/routes/signal-performance.routes.ts`, `bff/src/rest/controllers/signal-performance.controller.ts`, `bff/src/services/app-signal-performance.service.ts`
- **2026-10-29**: 전수 조사 — `maxDrawdown` → `worstObservedReturn`(C04)
