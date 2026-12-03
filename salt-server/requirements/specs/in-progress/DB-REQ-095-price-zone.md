---
id: DB-REQ-095
split_from: DB-REQ-018
feature: F004
area: db
kind: FUNC
title: "코치 > 종목 판단 > 가격 구간 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 판단에 붙는 가격 구간을 만드는 규칙을 정의한다.

보유 중이면 익절 · 손절 3단계 가격을, 보유하지 않으면 지난 종가의 낮은 값, 중간값, 높은 값을 요청할 때 서버가 계산한다.

---

## Feature Description

### 구간 종류

| 조건 | 구간 |
|---|---|
| 보유 중 | `held_rule`. 두 관점이 같다. 단계는 `protect_loss`, `first_profit`, `trend_hold` |
| 미보유 미국 주식 | `unavailable`, `out_of_scope` |
| 현재가 없음 | `unavailable`, `insufficient_price_history` |
| 그 밖의 미보유 | `observation`. 종가의 20, 50, 80 백분위 |

| 관점 | 자료 | 최소 표본 |
|---|---|---|
| 단타 | 최근 24시간의 5분 종가 | 144개 |
| 장기 | 최근 365일의 일 종가 | 183개 |

- 표본이 모자라면 추정값으로 채우지 않고 `insufficient_price_history` 를 알려 준다.
- 수익률, 목표가, 도달 예상 시점은 만들지 않는다. 응답에 `notPrediction: true` 가 붙는다.
- 보유 여부는 거래 기록으로 계산한 보유 내역을 따른다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-63, FR-64, FR-67, FR-68 (DB-REQ-018 에서 나눔)
- **2026-10-29**: 구현 확인 후 in-progress. 실패 사례 출처를 스냅샷 원장으로
- **2026-09-21**: 종목 판단, 가격 구간, 게이지 규칙 추가
- **2026-09-09**: 신규
