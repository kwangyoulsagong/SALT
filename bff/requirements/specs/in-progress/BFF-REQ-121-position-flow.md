---
id: BFF-REQ-121
split_from: BFF-REQ-028
feature: F006
area: bff
kind: API
title: "투자 > 포지션 > 평가금 흐름 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 포지션]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

기간별 평가금 흐름 API를 정의한다.

날짜별 평가금과 가장 크게 떨어진 폭, 기간 수익률을 돌려준다.

---

## API Specs

### GET /api/app/portfolio/position/flow

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `range` | string | 아니오 | `1w` · `1m` · `3m` · `1y`. 기본 `1m` |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `range` | 요청 기간 |
| `points[]` | `date`(KST), `valueKrw` |
| `maxDrawdown` | `pct`, `peakDate`, `troughDate`. 점이 2개 미만이면 `null` |
| `periodReturnPct` | 없으면 `null` |
| `missingSymbols` | 값을 못 구한 종목 |
| `degraded`, `degradedReasons` | 서버 값 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_RANGE` | 네 값이 아니다 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 서버 값을 그대로 전달한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 · 31 BFF-REQ-028 · FR-49 · 29 BFF-REQ-118 · FR-32 BFF-REQ-119 · FR-40~42 BFF-REQ-120 · 028-06 · FR-43 · 44 BFF-REQ-122 · FR-26 · 45 · 48 BFF-REQ-101 · FR-20~25 · 27 · 28 · 30 홈은 BFF-REQ-046으로 대체 · FR-46 · 47 설정 한 화면은 만들지 않음
- **2026-11-19**: 대화 보관 한도(`keep`), `INVALID_CURSOR`, 패널 배치 구현, 경로를 `/api/app/coach/panel-layout`으로 정정, 답 링크 `plan` 추가
- **2026-11-18**: 대화, 카드, 브리핑, 포지션, 거래 기록, 알림 구현. 포지션 경로를 `/api/app/portfolio/position`으로 정정
- **2026-11-06**: 옛 3단계 온보딩 계약 은퇴(`BFF-REQ-046`)
- **2026-09-21**: 홈 3블록, 포지션, 알림, 설정 계약 추가(`ADR-002`)
