---
id: BFF-REQ-024
feature: F004
area: bff
kind: API
title: "투자 > 코치 > 종목 판단 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 판단(단기, 장기)을 읽는 API를 정의한다.

우측 코치 패널과 상세 분석 페이지가 같은 응답을 쓴다. 판단, 과거 성적, 실패 사례, 구간, 꼬리표를 한 번에 받는다.

---

## API Specs

### GET /api/app/ai-coach/detail

- 종목 판단을 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | - | 기본 `BTC` |
| `mode` | `scalp` \| `long_term` | - | 없으면 서버 기본값 |

**Response — 200**

```json
{ "success": true, "data": { "symbol": "BTC", "mode": "long_term",
  "modes": { "scalp": null, "longTerm": { "assetClass": "crypto", "judgment": { "action": "wait", "label": "관망" }, "failureCases": [], "caveats": [], "tier": "reference" } },
  "degradedFields": [], "staleSince": null, "exchangeFlag": null, "disclaimer": "..." } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `modes.scalp` · `modes.longTerm` | object \| null | 모드별 판단 |
| `judgment` | object | `action`(`review_short_opportunity` · `review_accumulation` · `wait` · `avoid`), `label`, `score`, `scoreNote`, `validity.code`, `riskLevel`, `headline`, `reasons`, `risks` |
| `observations[]` | array | `change24h` · `sentiment` · `rsi`의 값과 기준 |
| `trackRecord` | object | `sample`, `winRate`, `avgReturn`, `worstObservedReturn`, `lowSample`, `alwaysUpRate`, `excessWinRate`, `sampleOrigin`, `claim` |
| `failureCases[]` | array | 빗나간 사례 |
| `caveats[]` | array | `insufficient_history` · `exchange_warning` · `stale_inputs` · `live_sample_short` · `inputs_missing` · `track_record_unavailable` · `backtest_missing` · `unknown` |
| `tier` · `tierBasis` | string · object | `reference` · `verified` · `caution` |
| `zone` | object | `held_rule` · `observation`(`notPrediction: true`) · `unavailable` |
| `gaugeTrackRecords[]` | array | 게이지별 과거 성적 |
| `evidence` | object | 가격, 심리, 기술, 큰손, 뉴스 3개 |
| `preflightDefaults` | object | `symbol`, `entryPrice`, `mode`. 목표가는 없다 |
| `staleSince` | string \| null | 직전 응답을 쓴 시각 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 502 `coach_unavailable` | 응답 모양이 깨짐 |
| 504 | 서버 시간 초과이고 직전 응답이 없음 |

---

## API Integration

### 1. 요청 조건

- 판단 300ms, 뉴스 300ms를 병렬로 부르고 각각 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 뉴스 실패 | 판단은 응답하고 `degradedFields: ["news"]` |
| `confidence` | 응답에 없다 |

### 3. 조회 동작

- 화면을 떠나면 서버 요청도 끊는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 판단 실패, 10분 안의 직전 응답 있음 | 직전 응답과 `staleSince` |
| 직전 응답 없음 | 오류 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 코치 패널, 상세 분석 | 판단 |

### 6. 검증

- 관심 종목 응답에는 판단 값이 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30~36 · FR-1~6 · FR-12~14 이 파일 · FR-7~11 · FR-15 BFF-REQ-024-02 · FR-16 · FR-37 BFF-REQ-024-03 · FR-17 · FR-38~40 BFF-REQ-024-04
- **2026-11-11**: 등급 `tier` · `tierBasis`, 즉석 해설 삭제
- **2026-11-10**: 판단은 늘 보여 주고 `caveats[]`를 붙인다(`FEATURE-017` v2 · `ADR-010` v2)
- **2026-10-29**: `assetType` 추가(주문 전 체크)
- **2026-09-28**: 성적표 `insufficient_sample` 등 통과(FR-40)
- **2026-09-21**: 종목 판단과 코치 리포트 분리(`ADR-002`)
- **2026-09-09**: 초판. 관련: `BFF-REQ-023` · `SRV-REQ-025` · `FE-REQ-028`
