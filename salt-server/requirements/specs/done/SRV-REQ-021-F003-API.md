---
id: SRV-REQ-021
feature: F003
area: srv
kind: API
title: 적립 > 밸류에이션 밴드 > 주간 계획 API 정의
priority: high
labels: [API 정의, 적립]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

이번 주 적립 계획 조회 API를 정의한다.

비트코인과 코스피의 이번 주 금액, 근거, 과거 성적, 실패 사례, 김치 프리미엄, 연속 실행 주를 한 응답으로 내려준다. 설정 전이거나 카드를 그릴 수 없어도 200이다.

---

## API Specs

### GET /api/plan/weekly

- 로그인한 사용자의 이번 주 계획을 읽는다. 파라미터는 없다.

```
GET /api/plan/weekly
```

#### Response — 200 (`data`)

```json
{
  "weekOf": "2026-11-30",
  "configured": true,
  "totalKrw": 300000,
  "items": [
    {
      "asset": "btc", "indicator": "mvrv_z",
      "weeklyBaseKrw": 150000, "multiplier": 1.0, "amountKrw": 150000,
      "status": "planned", "executedKrw": null, "fixed": true, "fallback": false,
      "reasonCode": "gate_not_passed",
      "basis": { "planWeek": "2026-11-30", "value": 1.2, "bandKey": "neutral", "staleDays": 3 },
      "trackRecord": { "gatePassed": false, "closedWeeks": 520 },
      "failureCases": { "count": 3, "items": [] },
      "renderable": true, "blockedReason": null
    }
  ],
  "kimchiPremium": { "premiumPct": 1.25, "costKrwOnPlan": 1852, "level": "normal", "asOf": "2026-11-30T00:00:00.000Z" },
  "streak": { "weeks": 3, "cumulativeKrw": 900000, "skippedLast12": 1, "plannedLast12": 4 },
  "degraded": false,
  "degradedReasons": []
}
```

| 필드 | 설명 |
|---|---|
| `weekOf` | 이번 주 KST 월요일 |
| `configured` | 월 적립액을 정했는지 |
| `totalKrw` | 이번 주 합계. 설정 전 `null` |
| `items[].asset` | `btc`, `kospi` |
| `items[].weeklyBaseKrw` · `amountKrw` | 주간 기본액과 이번 주 금액(1,000원 단위). 설정 전 `null` |
| `items[].multiplier` | 0~3 |
| `items[].status` · `executedKrw` | `planned`, `executed`, `skipped` 와 실행 금액 |
| `items[].fixed` | 이번 주 금액이 저장돼 굳었는지. `false` 면 예측 뒤 바뀔 수 있다 |
| `items[].fallback` | 예측 행이 없어 1.0배 |
| `items[].reasonCode` | `band_applied`, `gate_not_passed`, `band_pending`, `band_unavailable` |
| `items[].basis` | `planWeek`, `value`, `percentile`, `estimated`, `basisObserved`, `secondaryValue`, `bandKey`, `bandMultiplier`, `bands[{key, below, multiplier}]`, `staleDays`, `computedAt` |
| `items[].trackRecord` | `preregKey`, `gatePassed`, `gateBlockedReason`, `closedWeeks`, `excess`, `ciLow`, `ciHigh`, `yearsTotal`, `yearsPositive`, `windowFrom`, `windowTo` |
| `items[].failureCases` | `count`, `items[{decidedAt, kind, band, multiplier, return52w}]` |
| `items[].renderable` · `blockedReason` | 밴드 카드를 그릴지와 사유 |
| `kimchiPremium` | 없으면 `null`. `level` 은 `high`, `low`, `normal` |
| `streak` | 연속 주, 누적 실행액, 지난 12주의 미실행과 계획 주 수 |
| `degradedReasons` | `band_pending`, `band_unavailable`, `kimchi_unavailable` |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 로그인 필요 |

---

## API Integration

### 1. 응답 → 화면 매핑

| 규칙 | 내용 |
|---|---|
| 문구 | 서버는 코드와 수치만 준다. 문구는 화면이 만든다 |
| 비율 | 소수. `0.115` 는 +11.5%p |
| 카드를 못 그림 | `renderable: false` 여도 금액은 보여 준다 |
| `blockedReason` | `band_missing`, `indicator_missing`, `track_record_missing`, `failure_cases_missing` |
| 배수 0 | `amountKrw: 0`. 팔라는 지시는 만들지 않는다 |

### 2. 계산

| 항목 | 값 |
|---|---|
| 주간 기본액 | 자산 몫 × 12 ÷ 52, 1,000원 반올림 |
| 배분 | 기본 비트코인 50%, 코스피 50% |
| 배수 | 예측 값. 관문 실패면 1.0 |
| 김치 프리미엄 수준 | 3.0% 이상 `high`, -2.0% 이하 `low` |
| 김치 프리미엄 숨김 | 값이 8일보다 오래되면 `null`. 금액은 그대로 |

### 3. 조회 동작

- 시작 주부터 빠진 지난 주는 읽을 때 `skipped` 로 채운다.
- 이번 주 행은 이번 주 예측이 있을 때만 만든다.

### 4. 검증

| 항목 | 기준 |
|---|---|
| p95(2026-11-19) | 2.9ms |
| 응답 예시 | API 문서에 실제 금액을 넣지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~10·14·28 일부 이 파일 · 체크(FR-26) SRV-REQ-021-02 · 설정(FR-11·20~25) SRV-REQ-021-03 · 월 합계(FR-27~29) SRV-REQ-021-04 · FR-15 문서화는 각 파일. 선행 `SRV-REQ-020` · `DB-REQ-013`~`016`, 짝 `BFF-REQ-019`~`021`
- **2026-11-26**: 구현이 portfolio 서비스(Kotlin)로 옮겨감(S4a). 계약은 같다
- **2026-11-19**: 경로 5개로 구현, 오지 않은 달 400 추가(FR-29). 지표와 성적 조회 경로(FR-13), 김프와 연속 경로는 주간 계획 응답에 합침
- **2026-09-21**: 월 적립액만 고치기, 월 합계, 수동 체크(`ADR-002`)
- **2026-09-09**: 처음 작성
