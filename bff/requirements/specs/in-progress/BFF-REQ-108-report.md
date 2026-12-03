---
id: BFF-REQ-108
split_from: BFF-REQ-024
feature: F004
area: bff
kind: API
title: "투자 > 코치 > 코치 리포트 · 재생성 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 리포트와 재생성 상태를 읽고 다시 만드는 API를 정의한다.

추천 하나와 위험, 후보, 익절 계획, 행동 기록을 보여 준다.

---

## API Specs

### GET /api/app/coach/report

- 코치 리포트를 읽는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | `ok` \| `unavailable` | 결과 |
| `generatedAt` · `staleHours` · `regime` | — | 만든 시각, 지난 시간, 국면 |
| `recommendation` | object \| null | `renderable: true`면 `action`, `symbol`, `assetType`, `score`, `scoreNote`, `reasons`, `topFactors`, `signalTrackRecord`, `failureCases`, `explanation` |
| `recommendation.blockedReason` | string | `renderable: false`일 때 `reasons_missing` · `signal_track_record_missing` · `insufficient_sample` · `failure_cases_missing` |
| `risks[]` · `candidates[]` | array | 위험과 후보 |
| `exitPlans[]` | array | `stopLoss`, `firstTakeProfit`(`price`, `priceGap`), `trendHold.conditionCode`, `basis` |
| `behaviorFacts[]` | array | `factCode`, `params`, `amountKrw`. 완성 문장 없음 |
| `excluded[]` | array | `assetType`, `reasonCode`, `progress` |
| `disclaimer` · `degradedFields` | — | 고지와 빠진 항목 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

### GET /api/app/coach/generation-status

- 재생성 상태를 읽는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `lastGeneratedAt` · `lastRequest` · `inProgress` | — | 마지막 생성 |
| `cooldownSeconds` · `retryAfterSeconds` | number | 대기 시간. 0이면 바로 가능 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

### POST /api/ai-coach/generate

- 다시 만든다.

**Response — 202**

서버가 바로 접수한다.

**Error**

| 코드 | 경우 |
|---|---|
| 429 | 쿨다운. `retryAfterSeconds` |

---

## API Integration

### 1. 요청 조건

- 리포트 800ms, 상태 300ms에 한 번 다시 시도. 재생성은 1초이고 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| `renderable: false` | 200 그대로 |
| BFF 판정 | 하지 않는다 |

### 3. 조회 동작

- 쿨다운은 서버가 센다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 리포트 5xx, 시간 초과 | 200 `unavailable` |
| 4xx | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 코치 리포트 화면 | 추천과 계획 |

### 6. 검증

- 점수는 확률이 아니라는 `scoreNote`를 함께 준다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-7~11 · FR-15 이 파일
- **2026-11-11**: 등급 `tier` · `tierBasis`, 즉석 해설 삭제
- **2026-11-10**: 판단은 늘 보여 주고 `caveats[]`를 붙인다(`FEATURE-017` v2 · `ADR-010` v2)
- **2026-10-29**: `assetType` 추가(주문 전 체크)
- **2026-09-28**: 성적표 `insufficient_sample` 등 통과(FR-40)
- **2026-09-21**: 종목 판단과 코치 리포트 분리(`ADR-002`)
- **2026-09-09**: 초판. 관련: `BFF-REQ-023` · `SRV-REQ-025` · `FE-REQ-028`
