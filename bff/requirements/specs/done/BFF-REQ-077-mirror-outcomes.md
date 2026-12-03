---
id: BFF-REQ-077
split_from: BFF-REQ-038
feature: F009
area: bff
kind: API
title: "투자 > 거래 > 매매 습관 · 결과 태그 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

내 매매 습관과 청산한 거래의 결과를 읽고 태그를 확정하는 API를 정의한다.

계획 지킴 비율, 이익 실현과 손실 실현 비교, 태그별 비용, 연속 기록, 시간대별 승률, 확률 예측 점수를 보여 준다.

---

## API Specs

### GET /api/app/coach/mirror

- 코인 매매 습관을 읽는다. 국내는 `GET /api/app/coach/mirror/kr-stock`.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `historyStatus` | string | `ok` \| `truncated` |
| `adherence` · `disposition` · `benchmark` | object \| null | 지킴, 처분 효과, 보유 비교 |
| `tagCosts[]` | array | 태그별 건수, 순손익, 평균 수익, `noEdge` |
| `turnover` | object | 회전율과 수수료, 기준값 |
| `brier` · `streak` · `timing` · `lossAsymmetry` | object \| null | 확률 점수, 연속 기록, 시간대, 손익 비대칭(`BFF-REQ-039`) |
| `outcomeCount` · `minSample` · `asOf` | — | 표본 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

### GET /api/app/coach/outcomes

- 청산한 거래 결과를 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `limit` | integer | - | 1~100 |
| `assetType` | `crypto` \| `kr_stock` | - | 자산 종류 |

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `outcomes[]` | array | `id`, `symbol`, `name`, `logoUrl`, `openedAt`, `closedAt`, `holdingDays`, `netPnlKrw`, `netReturn`, `rMultiple`, `heldReturn30d`, `adherenceLabel`, `autoTags`, `userTags`, `tagsConfirmedAt` |

**Error**

| 코드 | 경우 |
|---|---|
| 400 | `limit`이나 `assetType` 형식 |

### PUT /api/app/coach/outcomes/:id/tags

- 태그를 확정한다.

**Path Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | uuid | 예 | 결과 id |

**Request Body**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `tags` | string[] | 예 | 최대 8개, 각 1~20자 |

**Response — 200**

고친 결과.

**Error**

| 코드 | 경우 |
|---|---|
| 400 | id나 태그 형식 |

---

## API Integration

### 1. 요청 조건

- 습관은 1.5초와 한 번 재시도(국내 습관은 8초, 재시도 없음). 결과 읽기는 1.5초. 태그 저장은 3초, 재시도 없음.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| `adherenceLabel` | `honored` \| `stop_not_honored` \| `stop_slipped` \| `size_exceeded` |
| 지표 `status` | `ok` \| `insufficient_sample` \| `insufficient_data` |
| 시간대와 요일 | `dawn`~`evening`, `mon`~`sun` 순서로 펴고 빈 곳은 0건 |
| `streak` · `timing`을 서버가 안 줌 | `null` |

### 3. 조회 동작

- 화면을 떠나면 읽기 요청을 끊는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 읽기 5xx, 모양이 틀림 | 200 `unavailable` |
| 4xx | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 매매 습관 화면 | 지표와 결과 목록 |

### 6. 검증

- 깨진 항목은 그 줄만 뺀다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-7 · FR-8 · FR-11 · FR-13 이 파일
- **2026-10-08**: 거래 기록에 `assetType` 추가
- **2026-09-27**: 신설(FR-7 · 8 · 11 · 13)
