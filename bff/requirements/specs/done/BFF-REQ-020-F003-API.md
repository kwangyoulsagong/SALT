---
id: BFF-REQ-020
feature: F003
area: bff
kind: API
title: "투자 > 밴드 적립 > 이번 주 계획 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

밴드 적립 이번 주 계획 API를 정의한다.

비트코인(`btc`)과 코스피(`kospi`)의 이번 주 금액, 배수, 근거, 과거 성적, 틀렸던 때와 김치 프리미엄, 연속 기록을 한 번에 내려준다.

---

## API Specs

### GET /api/app/plan/weekly

- 이번 주 계획을 돌려준다.

#### Response — 200

```json
{
  "success": true,
  "data": {
    "weekOf": "2026-11-30",
    "configured": true,
    "totalKrw": 150000,
    "items": [
      {
        "asset": "btc", "logoUrl": null, "indicator": "mvrv_z",
        "weeklyBaseKrw": 100000, "multiplier": 1.5, "amountKrw": 150000,
        "status": "planned", "executedKrw": null, "fixed": true, "fallback": false,
        "reasonCode": "band_applied",
        "basis": null, "trackRecord": null, "failureCases": null,
        "renderable": true, "blockedReason": null
      }
    ],
    "kimchiPremium": null,
    "streak": { "weeks": 3, "cumulativeKrw": 450000, "skippedLast12": 1, "plannedLast12": 4 },
    "degraded": false,
    "degradedReasons": []
  }
}
```

| 필드 | 설명 |
|---|---|
| `weekOf` | 주 시작일(한국 시간 월요일) |
| `totalKrw` | 합계. 설정 전이면 `null` |
| `items[].indicator` | `mvrv_z` · `per_percentile` |
| `items[].multiplier` · `amountKrw` | 배수, 1,000원 단위 금액 |
| `items[].status` | `planned` · `executed` · `skipped` · `null` |
| `items[].fixed` | `false`면 예측이 나온 뒤 바뀔 수 있다 |
| `items[].reasonCode` | `band_applied` · `gate_not_passed` · `band_pending` · `band_unavailable` |
| `items[].basis` | `planWeek` · `value` · `percentile` · `estimated` · `basisObserved` · `secondaryValue` · `bandKey` · `bandMultiplier` · `bands[]{key, below, multiplier}` · `staleDays` · `computedAt` |
| `items[].trackRecord` | `preregKey` · `gatePassed` · `gateBlockedReason` · `closedWeeks` · `excess` · `ciLow` · `ciHigh` · `yearsTotal` · `yearsPositive` · `windowFrom` · `windowTo` |
| `items[].failureCases` | `count`, `items[]{decidedAt, kind, band, multiplier, return52w}` |
| `items[].renderable` · `blockedReason` | 밴드 카드를 그릴 수 있는지와 이유 |
| `kimchiPremium` | `premiumPct` · `costKrwOnPlan` · `level`(`low` · `normal` · `high`) · `asOf`. 없으면 `null` |
| `degraded` · `degradedReasons` | `gate_missing` · `item_dropped`와 서버 이유 |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없다 |
| 504 `UPSTREAM_TIMEOUT` | 서버 1.5초 초과 |

---

## API Integration

### 1. 요청 조건

- 로그인해야 한다.
- 개인 금액이 있어 `Cache-Control: no-store`로 응답한다.
- 서버 `GET /plan/weekly`를 부른다.

### 2. 응답 → 화면 매핑

- 화면과 BFF가 같은 타입 정의를 쓰고 시험이 글자 단위로 비교한다.

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 설정 전 | 200, `configured: false`, 금액 `null` |
| 표시할 수 없음 | 200, `renderable: false` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~11 · 14 이 파일 · FR-12 · 19 BFF-REQ-020-02 · FR-13 · 15~17 BFF-REQ-020-03 · FR-18 BFF-REQ-020-04
- **2026-11-19**: FR 대조 정리, in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현
- **2026-09-21**: 설정 계약 변경(D9), 이번 달 합계 신설(B20), 온보딩 저장 경로(B12)
