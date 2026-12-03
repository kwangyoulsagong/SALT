---
id: SRV-REQ-225
split_from: SRV-REQ-053
feature: F017
area: server
kind: FUNC
title: "코치 > 시나리오 API 정의"
priority: high
labels: [API 정의, 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

기간 넷의 시나리오를 주는 API를 정의한다.

로그인하면 누구나 지난 실제 결과를 보고, 시험을 넘은 모델 확률은 소유자만 본다.

---

## API Specs

### GET /api/coach/scenario

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 1~20자 영문과 숫자 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| 기간 | `1h`, `4h`, `1d`, `5d` |
| `model` | 모델 기간. 소유자만. `range{lowPct, midPct, highPct}`, `track{origin, calls, hits, alwaysUpHits, window, misses}` |
| `baseRate` | `condition`, `sample`, `sampleDays`, `upCount100`, `upRange`, `q10`, `q50`, `q90`, `usualUp100`, `differsFromUsual` |
| 기간 | `source`(`model`, `base_rate`), `tier`, `fallbackFrom` |
| 무효선 | 지금 가격 × (1 + `q10`) |

---

## API Integration

### 1. 요청 조건

- 소유자가 아니면 모델 기간은 지난 결과로 준다.
- 숫자는 비용을 빼기 전 값이다.

### 2. 응답 → 화면 매핑

| 순서 | 대신 보이는 것 |
|---|---|
| 1 | 지금 조건(유효 표본 100 이상) |
| 2 | 그 시장의 평소 |
| 3 | 한 단계 긴 기간. `fallbackFrom` |

- 기간이 빈 응답은 없다.

### 3. 조회 동작

- `1h`, `4h` 는 장중 기저율이다. 5분봉과 15분 신선도를 쓰고, 표본이 모자라면 하루 값을 쓴다.

### 4. Empty / Error

| 모델 기간이 막히는 순서 |
|---|
| 기간 없음, 시험 3일 넘음, 시험 미통과, 예측 없음(`outside_universe`), 만료나 판 불일치(`stale`) |

- 막혀도 `track` 은 준다. 뷰를 못 읽으면 `not_tested` 이고 500 이 아니다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5(FR-10 으로 개정), FR-10 이 파일
