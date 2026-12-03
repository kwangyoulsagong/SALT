---
id: SRV-REQ-005
title: "코치 > 신호 성적표 조회 API 정의"
priority: medium
labels: [API 정의, 코치]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

로그인한 사용자의 저장 추천이 과거에 얼마나 맞았는지 주는 API를 정의한다.

추천 기록을 30일 뒤 채점한 결과로 표본 수, 적중률, 평균 수익률, 가장 나빴던 한 건과 최근 사례 최대 20건을 준다.

---

## API Specs

### GET /api/signal-performance

- 인증 사용자의 기록만 읽는다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string(1~20) | X | 종목. 대문자로 바꿔 찾는다 |
| `signalKey` | string(1~80) | X | `coach.<action>` 또는 `<action>` |
| `groupBy` | `signalType` | X | 있으면 판단 성적표(`/api/coach/scoreboard`와 같은 응답) |

#### Response — 200

```json
{
  "success": true,
  "message": "success",
  "data": {
    "status": "insufficient_data",
    "signalType": "coach",
    "sampleCount": 3,
    "sample": 3,
    "winRate": 0.66,
    "avgReturn": 0.012,
    "worstObservedReturn": -0.04,
    "lowSample": true,
    "horizonHours": 720,
    "alwaysUpRate": 0.5,
    "excessWinRate": null,
    "claim": {},
    "samples": [],
    "generatedAt": "2026-12-03T00:00:00.000Z"
  }
}
```

| 필드 | 설명 |
|---|---|
| `status` | 표본 20 이상이면 `active`, 아니면 `insufficient_data` |
| `signalType` | 묶음 키. 전체면 `coach` |
| `sampleCount`, `sample` | 채점된 표본 수 |
| `winRate`, `avgReturn`, `worstObservedReturn` | 표본이 0이면 `null` |
| `lowSample` | 표본 20 미만 |
| `alwaysUpRate`, `excessWinRate` | 기준 비율과 초과 적중률. 보유, 리밸런싱, 섞인 묶음의 초과분은 `null` |
| `claim` | 기간, 표본, 기준, 빗나간 수 한 벌 |
| `samples[]` | `symbol`, `action`, `judgedAt`, `entryPrice`, `exitPrice`, `returnRate`, `outcome` |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 인증 실패 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 하위 호환 | 파라미터 없이 부르면 성적 응답을 준다 |
| 판단 성적표 | `groupBy=signalType`일 때만 |

### 2. 조회 동작

- 저장 추천 기록(`coach_recommendation_snapshots`)의 30일 뒤 채점 결과만 센다.

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 표본 20 미만 | `status: insufficient_data`. 없는 적중률을 채워 넣지 않는다 |

### 4. 검증

- `samples`는 최대 20건이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 이 파일(번호 없는 요구사항 5건)
  - 관련: `SRV-REQ-024`, `SRV-REQ-025`
- **2026-10-29**: 전수 조사
