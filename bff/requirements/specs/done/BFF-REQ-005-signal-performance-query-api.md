---
id: BFF-REQ-005
title: 신호 성과 > 조회 API 정의 · 연동
priority: medium
labels: [API 정의, API 연동, 투자]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

신호 성과 API의 정의와 연동을 정의한다.

과거 추천을 30일 뒤에 채점한 결과를 성과 카드의 지표(`metrics`)와 사례(`samples`)로 돌려준다.

---

## API Specs

### GET /api/app/signal-performance

- 추천 성적을 돌려준다. 로그인이 필요하다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 아니오 | 대문자로 바꿔 전달 |
| `signalKey` | string | 아니오 | 모드 또는 신호 키 |

#### Response — 200

```json
{
  "success": true,
  "data": {
    "status": "insufficient_data",
    "signalType": "coach",
    "metrics": {
      "sampleCount": 12,
      "winRate": 0.5,
      "avgReturn": 0.012,
      "worstObservedReturn": -0.084,
      "lowSample": true,
      "horizonHours": 720,
      "alwaysUpRate": 0.47,
      "excessWinRate": 0.03
    },
    "samples": [],
    "generatedAt": "2026-12-03T01:00:00.000Z"
  }
}
```

| 필드 | 설명 |
|---|---|
| `status` | `active` · `insufficient_data`(표본 20 미만) |
| `signalType` | 그룹 키. 없으면 `null` |
| `metrics.worstObservedReturn` | 가장 나빴던 표본 하나의 수익률. 다른 이름으로 겹쳐 싣지 않는다 (`BFF-REQ-024`) |
| `metrics.lowSample` | 서버가 `true`일 때만 `true` |
| `metrics.horizonHours` · `alwaysUpRate` · `excessWinRate` | 없으면 `null` |
| `samples[]` | `symbol` · `action` · `judgedAt` · `entryPrice` · `exitPrice` · `returnRate` · `outcome`, 최대 20개 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `symbol` 20자, `signalKey` 80자 초과 |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- 받은 토큰으로 서버 `GET /signal-performance`를 부른다. 값이 있는 파라미터만 붙인다.

### 2. 응답 → 화면 매핑

| 서버 | 화면 |
|---|---|
| `sampleCount` · `winRate` · `avgReturn` · `worstObservedReturn` 등 | `metrics` 안으로 묶는다 |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 표본 없음 | `status`와 `null` 지표, `samples`는 빈 배열 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 조회 이 파일
- **2026-10-29**: `maxDrawdown`을 `worstObservedReturn`으로 바꿈
- **2026-05-25**: 최초 작성
