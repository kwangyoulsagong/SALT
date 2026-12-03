---
id: BFF-REQ-023
feature: F004
area: bff
kind: FUNC
title: "AI 코치 > 코치 리포트 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, AI 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 리포트 API를 정의한다.

서버가 조립한 추천, 위험, 익절 기준, 행동 기록을 한 번에 받아 내려준다. 추천을 보일지는 서버가 정하고 BFF는 바꾸지 않는다.

---

## API Specs

### GET /api/app/coach/report

- 코치 리포트를 돌려준다.

#### Response — 200

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "generatedAt": "2026-12-03T01:00:00.000Z",
    "staleHours": 2,
    "regime": null,
    "recommendation": { "renderable": false, "blockedReason": "insufficient_sample", "trackSample": 4 },
    "risks": [],
    "candidates": [],
    "exitPlans": [],
    "behaviorFacts": [],
    "excluded": [],
    "disclaimer": "...",
    "degradedFields": []
  }
}
```

| 필드 | 설명 |
|---|---|
| `status` | `ok` · `unavailable`. `unavailable`이면 다른 필드가 없다 |
| `staleHours` | 서버 값. BFF가 다시 계산하지 않는다 |
| `recommendation` | 추천 카드. 추천이 없으면 `null` |
| `recommendation.renderable` | `true`면 `action`, `symbol`, `assetType`, `score`, `scoreNote`, `reasons`, `topFactors`, `signalTrackRecord`, `failureCases`, `explanation`이 온다 |
| `recommendation.blockedReason` | `reasons_missing` · `signal_track_record_missing` · `insufficient_sample` · `failure_cases_missing` |
| `exitPlans[]` | `stopLoss.priceGap`, `firstTakeProfit.priceGap`, `trendHold.conditionCode`, `basis`(`volatility` · `fixed`) |
| `behaviorFacts[]` | `factCode`, `params`, `amountKrw`. 완성 문장은 없다 |
| `degradedFields` | 서버 값의 모양이 틀려 비운 필드 이름 |

#### Error

| 코드 | 경우 |
|---|---|
| 401 등 서버의 4xx | 그대로 전달 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 서버 `GET /api/coach/detail` 한 번만 부른다.
- 800ms까지 기다리고 한 번 다시 시도한다.
- 화면을 떠나면 서버 호출도 끊는다. 응답을 캐시하지 않는다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| `renderable: false` | 200. 종목, 행동, 점수를 내리지 않고 이유와 표본 수(`trackSample`)만 남긴다 |
| `renderable: true`인데 성적, 실패 사례, 이유, `scoreNote` 중 하나가 없음 | `recommendation: null`, `degradedFields`에 `recommendation` |
| `risks` · `candidates` · `exitPlans` · `behaviorFacts`가 배열이 아님 | 빈 배열, `degradedFields`에 이름 |

- BFF는 점수를 계산하거나 추천을 만들거나 주문을 보내지 않는다.

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 서버 5xx, 시간 초과, 연결 실패 | 200 `{ "status": "unavailable" }` |
| `disclaimer`나 `excluded`가 없음 | 200 `{ "status": "unavailable" }` |

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 코치 리포트 테스트 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7, FR-10~14 BFF-REQ-023 · FR-60~63 BFF-REQ-107 · FR-90~99 BFF-REQ-059 · FR-100 해설 은퇴(BFF-REQ-052) · FR-101 BFF-REQ-002 · FR-20~24 BFF-REQ-005 · FR-30~32 BFF-REQ-004 · FR-40~41 BFF-REQ-003 · FR-50~52 BFF-REQ-061 · FR-70~72 해설 은퇴 · FR-80~84 BFF-REQ-023 · FR-102~104 BFF-REQ-023(관심 종목은 BFF-REQ-098). FR-42 폐기
- **2026-11-12**: `GET /api/coach/forecast`(주간 변동 범위) 삭제
- **2026-11-10**: 종목 판단은 막지 않고 `caveats[]`로 알림(`ADR-010`). 저장 추천 카드와 전망의 게이트는 유지
- **2026-10-29**: 본문을 코드와 대조
- **2026-09-23**: 코치 리포트, 생성 상태, 429 `retryAfterSeconds` 전달 구현
- **2026-09-21**: 코치 리포트를 `/api/app/coach/report`로 분리, `invoiceLink` 삭제(`ADR-002`)
