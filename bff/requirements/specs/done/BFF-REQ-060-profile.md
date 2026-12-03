---
id: BFF-REQ-060
split_from: BFF-REQ-001
title: AI 코치 > 설정 API 정의 · 연동
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

AI 코치 설정 조회와 수정 API의 정의와 연동을 정의한다.

위험 성향, 한 종목 비중 상한, 기본 모드, 알림 수준, 매입가 숨김을 읽고 고친다.

---

## API Specs

### GET /api/app/ai-coach/profile

- 내 코치 설정을 돌려준다.

#### Response — 200

```json
{
  "success": true,
  "data": {
    "riskTolerance": "medium",
    "maxSingleAssetWeight": 0.6,
    "rebalanceBand": 0.1,
    "panicSellWindowHours": 24,
    "defaultMode": "scalp",
    "notificationLevel": "medium",
    "hidePurchasePrice": false,
    "supportedModes": ["scalp", "long_term"]
  }
}
```

### PATCH /api/app/ai-coach/profile

- 보낸 항목만 고친다. 본문은 서버에 그대로 전달한다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `riskTolerance` | string | 아니오 | `low` · `medium` · `high` |
| `maxSingleAssetWeight` | number | 아니오 | 0.05~1 |
| `rebalanceBand` | number | 아니오 | 0.01~0.5 |
| `panicSellWindowHours` | integer | 아니오 | 1~168 |
| `defaultMode` | string | 아니오 | `scalp` · `long_term` |
| `notificationLevel` | string | 아니오 | `low` · `medium` · `high` |
| `hidePurchasePrice` | boolean | 아니오 | 매입가 숨김 |

#### Response — 200

- 조회 응답에서 `supportedModes`를 뺀 값.

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 범위를 벗어난 값 |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- 받은 토큰으로 서버 `/ai-coach/profile`을 부른다.

### 2. 응답 → 화면 매핑

| 서버 | 화면 |
|---|---|
| `hidePurchasePrice`가 없음 | `false` |
| `supportedModes`가 없음 | `["scalp", "long_term"]` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 설정 이 파일
- **2026-09-23**: `unsupportedPersistedFields` 제거
- **2026-05-25**: 최초 작성 (`BFF-REQ-001`)
