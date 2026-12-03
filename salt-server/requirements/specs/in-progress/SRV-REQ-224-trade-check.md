---
id: SRV-REQ-224
split_from: SRV-REQ-053
feature: F017
area: server
kind: FUNC
title: "코치 > 사기 전 · 팔기 전 점검 API 정의"
priority: high
labels: [API 정의, 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

사기 전과 팔기 전에 지금 상태의 과거 결과를 알려주는 API를 정의한다.

서버가 실제 숫자로 한 문장을 만들고, 표본이 적으면 비율을 말하지 않는다.

---

## API Specs

### GET /api/coach/check

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 종목 |
| `side` | `buy` \| `sell` | O | 방향 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `summary` | 조건, 기간, 시장 단위를 담은 한 문장 |
| `status` | `ok`, `below_min`, `no_condition` |
| `sample`, `sampleDays`, `upRange` | 표본과 범위 |
| `differsFromUsual` | 평소와 다를 때만 |
| 사기 전 | `condition`, `horizon`, `upRate`, `mean`, `q10`, `invalidationGap`, `chase`, `preMove` |
| 팔기 전 | `realizedPct`, `hold{ sample, q10, q50, q90 }` |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 로그인하지 않았다 |

---

## API Integration

### 1. 요청 조건

- 팔기 전 `summary` 에는 매입가와 손익을 쓰지 않는다. 확정 손익은 `realizedPct` 에만 둔다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 유효 표본 100 미만 | `below_min`, 비율 0. `비슷한 상황이 아직 n번뿐이에요` |
| 맞는 조건 없음 | `no_condition`. 평소 값을 보인다 |

### 3. 조회 동작

- 문턱 비교만 한다. 시세가 기준 봉보다 뒤일 때만 다음 봉 문턱을 쓰고, 아니면 마감 문턱을 쓴다.
- 점검마다 원장 한 줄을 남긴다.

### 4. 검증

- 명령형 응답 항목이 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 이 파일
