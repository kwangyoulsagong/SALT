---
id: BFF-REQ-111
split_from: BFF-REQ-025
feature: F004
area: bff
kind: UPSTREAM
title: "투자 > 코치 > 리포트 · 재생성 · 설정 서버 호출 API 연동"
priority: critical
labels: [API 연동, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 리포트, 재생성, 설정, 피드백, 계획과 성적 조회를 위한 서버 호출을 정의한다.

---

## API Specs

### 서버 호출

- BFF가 부르는 서버 경로다.

**Request Body**

| 서버 | 최대 대기 | 다시 시도 |
|---|---|---|
| `GET /coach/detail` | 800ms | 한 번 |
| `GET /coach/generation-status` | 300ms | 한 번 |
| `POST /ai-coach/generate` | 1초(202) | 안 함 |
| `GET /ai-coach?preview=true` | 기본 10초 | 한 번 |
| `GET · PATCH /ai-coach/profile` | 기본 10초 | 안 함 |
| `POST /ai-coach/feedback` | 기본 10초 | 안 함 |
| `GET /profit-plan` · `/signal-performance` · `/behavior-coach` | 기본 10초 | 안 함 |
| `POST /trade-preflight` | 기본 10초 | 안 함 |

**Response — 200**

서버 값을 옮긴다.

---

## API Integration

### 1. 요청 조건

- 토큰을 전달한다. 저장 요청은 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 재생성 429 | `Retry-After`와 함께 그대로 |
| 리포트 5xx, 시간 초과 | 200 `unavailable` |

### 3. 조회 동작

- 쿨다운은 서버가 센다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 4xx | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 코치 화면 | 리포트, 설정, 피드백 |

### 6. 검증

- 재생성이 1초를 넘으면 서버 약속 위반이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3~5 이 파일
- **2026-09-23**: 재생성 1초, 리포트 800ms
