---
id: BFF-REQ-067
split_from: BFF-REQ-020
feature: F003
area: bff
kind: API
title: "투자 > 밴드 적립 > 설정 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

밴드 적립 설정 조회와 저장 API를 정의한다.

월 적립액 하나만 바꿀 수 있고, 자산 비율과 구간 기준은 읽기만 한다. 바꾼 값은 다음 주부터 적용된다.

---

## API Specs

### GET /api/app/plan/settings

- 설정을 돌려준다.

#### Response — 200

| 필드 | 설명 |
|---|---|
| `configured` | 설정 여부 |
| `monthlyBaseKrw` | 마지막에 넣은 값 |
| `currentMonthlyBaseKrw` | 이번 주에 쓰는 값 |
| `pending` | `{ monthlyBaseKrw, effectiveWeek }` 또는 `null` |
| `startedWeek` | 시작한 주 |
| `allocation[]` | `asset` · `pct` · `weeklyBaseKrw` · `editable: false` |
| `bands[]` | `asset` · `indicator` · `rules[]` · `currentBandKey` · `editable: false` · `reasonCode: "hit_rate_on_default_band"` |
| `limits` | `minKrw` · `maxKrw` · `unitKrw` |

### PATCH /api/app/plan/settings

- 월 적립액을 저장한다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `monthlyBaseKrw` | integer | 예 | 월 적립액 |

#### Response — 200

- 조회와 같은 모양.

#### Error

| 코드 | 경우 |
|---|---|
| 400 `VALIDATION_ERROR` | 본문이 객체가 아니다 |
| `PLAN_BASE_AMOUNT_INVALID` | 월 적립액이 범위 밖이다. `field` · `min` · `max` · `unit` 포함 |
| `PLAN_BAND_READ_ONLY` | 구간 기준을 바꾸려 했다 |

---

## API Integration

### 1. 요청 조건

- 로그인해야 한다.
- 개인 금액이 있어 `Cache-Control: no-store`로 응답한다.
- 서버 `/plan/settings`를 부른다. 읽기 1.5초, 저장 3초.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 설정 전 | 200, `configured: false` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-13 · 15~17 이 파일
- **2026-11-19**: FR 대조 정리, in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현
- **2026-09-21**: 설정 계약 변경(D9), 이번 달 합계 신설(B20), 온보딩 저장 경로(B12)
