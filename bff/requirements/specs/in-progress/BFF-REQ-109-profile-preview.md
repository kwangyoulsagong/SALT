---
id: BFF-REQ-109
split_from: BFF-REQ-024
feature: F004
area: bff
kind: API
title: "투자 > 코치 > 설정 · 피드백 · 미리보기 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 성향 설정, 추천 피드백, 홈 미리보기 API를 정의한다.

---

## API Specs

### GET /api/app/ai-coach/profile

- 성향을 읽는다. 저장은 `PATCH`.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `riskTolerance` · `maxSingleAssetWeight` · `rebalanceBand` · `panicSellWindowHours` | — | 성향 |
| `defaultMode` · `notificationLevel` · `supportedModes` | — | 기본 모드와 알림 |
| `hidePurchasePrice` | boolean | 없으면 `false` |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

### POST /api/app/ai-coach/feedback

- 추천에 피드백을 남긴다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `id` · `symbol` · `recordedAt` | — | 저장 결과 |
| `status` | `recorded` | 저장됨 |

**Error**

| 코드 | 경우 |
|---|---|
| 4xx | 그대로 |

### GET /api/app/ai-coach/preview

- 홈 요약을 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | - | 기본 `BTC` |

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `headline` · `badge` | string \| null | 판단이 없으면 `null`. `관망`을 지어내지 않는다 |
| `decisions.scalp` · `longTerm` | object \| null | 모드별 판단 |
| `reasons` · `risks` · `missingData` · `dataFreshness` | — | 근거 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

---

## API Integration

### 1. 요청 조건

- 토큰을 전달한다. 미리보기만 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 거래소 투자유의 종목 | `headline`, `badge`, 판단, 근거를 비운다 |

### 3. 조회 동작

- 저장은 다시 시도하지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 4xx | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 코치 설정, 홈 | 설정과 요약 |

### 6. 검증

- 서버 값을 그대로 옮긴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-16 · FR-37(즉석 해설은 없어짐, 해설은 `BFF-REQ-052`) 이 파일
- **2026-11-11**: 등급 `tier` · `tierBasis`, 즉석 해설 삭제
- **2026-11-10**: 판단은 늘 보여 주고 `caveats[]`를 붙인다(`FEATURE-017` v2 · `ADR-010` v2)
- **2026-10-29**: `assetType` 추가(주문 전 체크)
- **2026-09-28**: 성적표 `insufficient_sample` 등 통과(FR-40)
- **2026-09-21**: 종목 판단과 코치 리포트 분리(`ADR-002`)
- **2026-09-09**: 초판. 관련: `BFF-REQ-023` · `SRV-REQ-025` · `FE-REQ-028`
