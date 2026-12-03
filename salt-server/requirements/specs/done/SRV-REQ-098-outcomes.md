---
id: SRV-REQ-098
split_from: SRV-REQ-038
feature: F009
area: server
kind: API
title: 코치 > 매매 판정과 결과 API
priority: high
labels: [API 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

계획 준수 판정, 매도 결과, 자동 태그를 만드는 배치와 조회 API 를 정의한다.

배치가 거래 기록을 되감아 결과를 저장한다. 사용자는 자동 태그를 확인하거나 고칠 수 있다. 행동 알림은 저장하지 않고 요청 때 계산한다.

---

## API Specs

모든 경로는 `/api/coach` 아래이고 로그인이 필요하다. 응답은 `{ success, message, data }` 형식이다. 금액(`*Krw`)은 원 정수, 비율(`*Rate`, `*Weight`)은 소수(0.28 = 28%), 수량은 소수 8자리다.

### GET /api/coach/outcomes

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `limit` | X | 1~100, 기본 20 |
| `assetType` | X | `crypto`(기본), `kr_stock` |

응답 `{ outcomes }`.

| 필드 | 설명 |
|---|---|
| `id`, `planId`, `closingTransactionId`, `symbol` | 식별 |
| `openedAt`, `closedAt`, `holdingDays`, `quantity` | 보유 |
| `netPnlKrw`, `feesKrw`, `netReturn`, `rMultiple` | 손익. `rMultiple` 은 손절가가 있을 때 |
| `heldReturn30d` | 청산 30일 뒤 종가 기준 수익률. 30일 전이면 `null` |
| `adherenceLabel`, `autoTags`, `userTags`, `tagsConfirmedAt`, `computedAt` | 판정과 태그 |
| `name`, `logoUrl` | 국내 목록만 |

### PUT /api/coach/outcomes/{id}/tags

`{ tags }` 8개까지, 각 20자. 덮어쓴다. 빈 배열은 실수 없음이고 자동 후보는 남는다.

#### Error

| 코드 | 경우 |
|---|---|
| 404 `COACH_DECISION_OUTCOME_NOT_FOUND` | 없거나 남의 결과 |

---

## API Integration

### 1. 계산

| 항목 | 동작 |
|---|---|
| 결과 단위 | 매도 1건이 1행. 먼저 산 것부터 원가를 잡고 매수 수수료를 넣는다. 보유일은 수량 가중 |
| 기록 없는 매도 | 원가 0 으로 치지 않고 결과를 만들지 않는다 |
| 준수 라벨 | 업비트 일봉 종가(KST 09:00 경계)가 손절가 아래로 닫힌 뒤 24시간 안에 팔지 않으면 `stop_not_honored`. 우선순위는 `stop_not_honored`, `stop_slipped`, `size_exceeded`, `honored`. 판정할 수 없으면 `null` |
| 자동 태그 | `chasing`, `averaging_down`, `revenge`, `off_plan`. 조각 수량이 과반일 때만 |
| 추격 판정 | 30일 보관하는 5분봉이 필요하다. 모르면 직전 판정을 잇는다 |
| 행동 규칙 | 과매매, 공포 매도, 추격 3규칙은 저장하지 않고 요청 때 계산한다 |

### 2. 배치

| 항목 | 동작 |
|---|---|
| 주기 | 6시간마다 35분과 기동 때 한 번 |
| 성질 | 다시 돌려도 같다. 지운 매도의 결과는 정리한다 |
| 상한 | 거래 5,000건을 넘는 사용자는 쓰지 않는다 |
| 실패 | 한 사용자의 실패가 다른 사용자를 막지 않는다 |
| 자산군 | 코인과 국내 주식을 따로 되감는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9, FR-13. 국내 확장은 `SRV-REQ-040` FR-47
- **2026-10-26**: 코인과 국내를 따로 되감음. 국내 연결 계획 라벨이 지워지던 결함 고침
- **2026-09-27**: 판정 배치, 결과, 태그 구현. 행동 알림을 저장 방식에서 요청 때 계산으로 바꿈
