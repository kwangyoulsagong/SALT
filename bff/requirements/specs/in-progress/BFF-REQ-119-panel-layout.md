---
id: BFF-REQ-119
split_from: BFF-REQ-028
feature: F006
area: bff
kind: API
title: "AI 코치 > 패널 배치 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, AI 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

PC 코치 화면의 패널 배치를 읽고 저장하는 API를 정의한다.

배치는 트리 하나로 저장하고 크기를 제한한다.

---

## API Specs

### GET /api/app/coach/panel-layout

#### Response — 200

```json
{ "success": true, "data": { "tree": null, "updatedAt": null, "degraded": false } }
```

| 필드 | 설명 |
|---|---|
| `tree` | 저장한 배치 또는 `null` |
| `degraded` | 서버에서 읽지 못함. 화면은 기본 배치를 쓰고 다시 저장하지 않는다 |

### PUT /api/app/coach/panel-layout

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `tree` | object | 예 | 16KB 이하 |

- 응답 204.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `PANEL_LAYOUT_INVALID` | `tree`가 객체가 아니다 |
| 413 `PANEL_LAYOUT_TOO_LARGE` | 16KB 초과 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. PC 배치(`surface=pc`)만 다룬다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 · 31 BFF-REQ-028 · FR-49 · 29 BFF-REQ-118 · FR-32 BFF-REQ-119 · FR-40~42 BFF-REQ-120 · 028-06 · FR-43 · 44 BFF-REQ-122 · FR-26 · 45 · 48 BFF-REQ-101 · FR-20~25 · 27 · 28 · 30 홈은 BFF-REQ-046으로 대체 · FR-46 · 47 설정 한 화면은 만들지 않음
- **2026-11-19**: 대화 보관 한도(`keep`), `INVALID_CURSOR`, 패널 배치 구현, 경로를 `/api/app/coach/panel-layout`으로 정정, 답 링크 `plan` 추가
- **2026-11-18**: 대화, 카드, 브리핑, 포지션, 거래 기록, 알림 구현. 포지션 경로를 `/api/app/portfolio/position`으로 정정
- **2026-11-06**: 옛 3단계 온보딩 계약 은퇴(`BFF-REQ-046`)
- **2026-09-21**: 홈 3블록, 포지션, 알림, 설정 계약 추가(`ADR-002`)
