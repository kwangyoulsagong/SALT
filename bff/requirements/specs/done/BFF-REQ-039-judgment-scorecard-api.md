---
id: BFF-REQ-039
feature: F010
area: bff
kind: API
title: "투자 > 판정 > 성적표 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-29
revised: 2026-12-03
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §9-4 · §10 슬라이스 3
---

## Summary

판정 성적표를 읽는 API를 정의한다.

판정 종류별 표본 수, 적중률, 평균 수익, 가장 나빴던 수익, 항상 오른다 기준과의 차이, 수익률 분포, 맞은 사례와 빗나간 사례를 보여 준다.

---

## API Specs

### GET /api/app/coach/scoreboard

- 성적표를 읽는다.

**Response — 200**

```json
{ "success": true, "data": { "status": "ok", "disclaimer": "...", "generatedAt": null,
  "groups": [{ "signalType": "kr_stock.scalp.wait", "assetClass": "kr_stock", "mode": "scalp", "sampleOrigin": "backtest",
    "sample": 120, "winRate": 0.52, "lowSample": false, "hits": [], "misses": [], "returnDistribution": null }] } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | string | `ok` \| `insufficient_data` \| `unavailable` |
| `assetClass` · `mode` | string | `crypto`·`kr_stock`, `scalp`·`long_term` |
| `sampleOrigin` | `live` \| `backtest` | 표본 출처 |
| `winRate` · `avgReturn` · `worstObservedReturn` | number \| null | 성적 |
| `horizonHours` · `alwaysUpRate` · `excessWinRate` | number \| null | 기준 비교 |
| `claim` | object \| null | `BFF-REQ-042` |
| `hits` · `misses` | array | `date`, `symbol`, `name`, `logoUrl`, `event`, `outcome`, `returnRate` |
| `returnDistribution` | object \| null | `horizonDays`, `buckets[6]`, `p25`, `median`, `p75` |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 그대로 |

---

## API Integration

### 1. 요청 조건

- 1.5초까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| `lowSample`이 없음 | 부족으로 본다 |
| 분포 구간이 빠지거나 음수 | `returnDistribution: null` |
| 깨진 묶음이나 사례 | 빼고, 남는 것이 없으면 `insufficient_data` |

### 3. 조회 동작

- 확률이나 기대 수익 값은 만들지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 고지 문구나 묶음 목록이 없음, 5xx | 200 `unavailable` |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 판정 성적표 화면 | 묶음과 사례 |

### 6. 검증

- BFF는 계산하지도 판정하지도 않는다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 판단 채점표 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 · FR-8 이 파일 · FR-1~4 · FR-6 · FR-7 BFF-REQ-079
- **2026-11-10**: F018 주석 정정(`ADR-011`)
- **2026-10-30**: 수익률 분포 전달(FR-8)
- **2026-10-08**: 국내 주식 묶음과 `assetClass`
- **2026-10-07**: `stale_inputs` 통과(FR-7)
- **2026-09-30**: 거래소 투자유의 표시(FR-6)
- **2026-09-29**: 초판(`78652d5` · `afd29af`). 관련: `SRV-REQ-024` · `SRV-REQ-025` · `FE-REQ-040`
