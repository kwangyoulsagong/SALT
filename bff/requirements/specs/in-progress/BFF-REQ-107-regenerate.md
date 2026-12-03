---
id: BFF-REQ-107
split_from: BFF-REQ-023
feature: F004
area: bff
kind: FUNC
title: "AI 코치 > 다시 만들기 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, AI 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 리포트를 다시 만드는 API와 생성 상태 API를 정의한다.

생성 요청은 바로 접수 응답을 돌려주고, 다시 누를 수 있는 시간은 서버가 정한다.

---

## API Specs

### POST /api/ai-coach/generate

- 리포트 생성을 요청한다.
- 응답 202. 서버 본문을 그대로 전달한다.

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없다 |
| 429 | 대기 시간 중. `Retry-After` 헤더와 `retryAfterSeconds` 포함 |

### GET /api/app/coach/generation-status

#### Response — 200

| 필드 | 설명 |
|---|---|
| `lastGeneratedAt` | 마지막 생성 시각 또는 `null` |
| `lastRequest` | `requestedAt`, `source`, `status` 또는 `null` |
| `inProgress` | 생성 중인지 |
| `cooldownSeconds` | 대기 시간 길이 |
| `retryAfterSeconds` | 0이면 지금 누를 수 있다 |

---

## API Integration

### 1. 요청 조건

| 호출 | 대기 시간 | 다시 시도 |
|---|---|---|
| 생성 요청 | 1초 | 안 함 |
| 생성 상태 | 300ms | 1회 |

- BFF는 대기 시간을 세거나 저장하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7, FR-10~14 BFF-REQ-023 · FR-60~63 BFF-REQ-107 · FR-90~99 BFF-REQ-059 · FR-100 해설 은퇴(BFF-REQ-052) · FR-101 BFF-REQ-002 · FR-20~24 BFF-REQ-005 · FR-30~32 BFF-REQ-004 · FR-40~41 BFF-REQ-003 · FR-50~52 BFF-REQ-061 · FR-70~72 해설 은퇴 · FR-80~84 BFF-REQ-023 · FR-102~104 BFF-REQ-023(관심 종목은 BFF-REQ-098). FR-42 폐기
- **2026-11-12**: `GET /api/coach/forecast`(주간 변동 범위) 삭제
- **2026-11-10**: 종목 판단은 막지 않고 `caveats[]`로 알림(`ADR-010`). 저장 추천 카드와 전망의 게이트는 유지
- **2026-10-29**: 본문을 코드와 대조
- **2026-09-23**: 코치 리포트, 생성 상태, 429 `retryAfterSeconds` 전달 구현
- **2026-09-21**: 코치 리포트를 `/api/app/coach/report`로 분리, `invoiceLink` 삭제(`ADR-002`)
