---
id: SRV-REQ-217
split_from: SRV-REQ-051
feature: F016
area: server
kind: FUNC
title: "투자 > 왜 움직였나 > 등락 분해와 카드 조건 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

오늘 등락을 시장, 업종, 종목 몫으로 나누고 카드를 세우는 조건을 정의한다.

세 몫을 더하면 등락과 같다. 크게 움직였거나 그날 사건이 있으면 카드를 보인다.

---

## Feature Description

### 분해

| 몫 | 계산 |
|---|---|
| 시장 | β × 지수 등락 |
| 업종 | β × (업종 등락 − 지수 등락). 업종이 없으면 `null` |
| 종목 | 등락 − 시장 − 업종 |

| `method` | 경우 |
|---|---|
| `regression` | 예측 β(`forecast.v_move_beta_export`) 사용 |
| `market_adjusted` | β가 없거나 7일 넘음. β=1 |
| `benchmark` | BTC |

- 코인은 BTC 몫과 종목 몫으로 나눈다.
- 지수 등락을 모르면 나누지 않는다.
- 업종 값은 같은 거래일의 40분 안 값만 쓴다.

### 카드 조건

| 이유 | 조건 |
|---|---|
| `large_move` | 등락 절댓값이 max(3%, 2.5 × 평소 하루 변동 σ) 이상. σ를 모르면 3% |
| `vi`, `market_action`, `halt`, `warning` | 그날 해당 사건 |

- σ(60일)는 예측 배치가 계산한다.
- 설정값은 `MOVE_CARD_MIN_RATE`(3)와 `MOVE_CARD_K`(2.5)다.
- 표 행의 카드 표시도 같은 판정이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-051` 첫 파일의 대응 줄 참고
