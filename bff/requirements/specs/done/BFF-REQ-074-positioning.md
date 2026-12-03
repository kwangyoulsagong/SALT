---
id: BFF-REQ-074
split_from: BFF-REQ-037
feature: F008
area: bff
kind: API
title: "투자 > 종목 > 쏠림 신호 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
---

## Summary

종목의 펀딩비와 김치 프리미엄 쏠림 신호를 읽는 API를 정의한다.

현재 펀딩 상태(롱 쏠림, 숏 쏠림, 중립)와 김치 프리미엄, 그 상태일 때 과거에 가격이 어떻게 움직였는지 보여 준다. 소유자만 볼 수 있다.

---

## API Specs

### GET /api/app/coach/positioning

- 쏠림 신호를 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 종목 |

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "symbol": "BTC", "label": "...", "disclaimer": "...", "asOf": null, "blockedReason": null,
  "funding": { "state": "neutral", "rate": 0.0001, "percentile1y": 0.52, "sample": 1095, "openInterest": null },
  "kimchi": null, "reactions": [] } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `funding.state` | string | `long_crowded` \| `short_crowded` \| `neutral` |
| `funding.percentile1y` | number | 0~1 |
| `kimchi.confirmedState` | string \| null | `premium` \| `discount` |
| `reactions[].kind` | string | `funding_long_crowded` \| `funding_short_crowded` \| `kimchi_cross_up` \| `kimchi_cross_down` |
| `reactions[].horizons` | array | 주요 사건과 같은 모양 |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | 종목 형식이 아님 |
| 404 | 소유자가 아님 |

---

## API Integration

### 1. 요청 조건

- 서버 `GET /coach/positioning`을 0.8초까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 상태 코드를 모르거나 백분위가 0~1 밖 | 그 상태를 `null`로 하고 반응도 뺀다 |

### 3. 조회 동작

- 화면을 떠나면 서버 요청도 끊는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 4xx | 그대로 |
| 5xx, 시간 초과, 모양이 틀림 | 200 `unavailable` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 종목 상세 | 화면에는 지금 그리지 않는다. 계산과 기록은 서버에 남는다 |

### 6. 검증

- 소유자가 아니면 404다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9 이 파일
- **2026-11-17**: 웹 화면에서 이 영역을 뺌(F017 v4 순서 6)
- **2026-09-27**: 신규(FR-9)
