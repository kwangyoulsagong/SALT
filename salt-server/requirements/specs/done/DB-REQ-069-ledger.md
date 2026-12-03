---
id: DB-REQ-069
split_from: DB-REQ-029
feature: F008
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
title: "전망 > forecast 스키마 > 사전등록 · 규칙 IC · 시장 국면 · 목표 비중 스키마 정의"
priority: high
labels: [스키마 정의, 전망]
created: 2026-09-23
revised: 2026-12-03
---

## Summary

사전등록, 규칙 IC, 시장 국면, 목표 비중 라이브 기록의 표와 뷰를 정의한다.

사전등록과 라이브 비중 기록은 고칠 수 없고, 서버는 국면과 목표 비중을 뷰로 읽는다.

---

## Data Definition

### preregistration · rule_ic

| 표 | 내용 |
|---|---|
| `preregistration` | 키(PK), 등록일, 기록 시각, git sha, 원문 sha256, 내용(jsonb). UPDATE 는 트리거가 막는다 |
| `rule_ic` | 사전등록 키(FK), 실행 기준 시각, `backtest`/`live`, 항목, 모드(`scalp`/`long_term`/`market`/`any`), 기간, 라벨(`fixed`/`barrier`), 국면, IC 종류, 창, 날짜 수, 평균 종목 수, IC, 신뢰 구간, t, 판정, 1차 여부 |

- `rule_ic` 는 실행할 때마다 쌓는다. 서버는 읽지 않는다.

---

### market_regime

| 항목 | 값 |
|---|---|
| 키 | `(symbol, as_of)` |
| 값 | 종가, 200일선, 추세 열림, 높은 변동 확률(0~1), 적합 월, 상태별 연 변동성, 365일 낙폭(0 이하), EWMA 연 변동성, 채택 게이트, 게이트 열림, 이벤트 계수(0 초과 1 이하), 다음 이벤트, 사전등록 키 |
| 제약 | 게이트가 없으면 열림은 참 |
| 뷰 | `v_market_regime`(종목별 최신) |
| 함께 | `realized_vol.btc_beta` 열과 `v_realized_vol` 끝 열 추가 |

---

### 목표 비중 라이브

| 표 · 뷰 | 내용 |
|---|---|
| `target_weight_live_weight` | 키 `(prereg_key, universe, target, rebalance_at)`. 비중, 변동성, 노출, 기록 시각. UPDATE 막음 |
| `target_weight_live_outcome` | 같은 키(비중 FK). 주 끝, 상태 `ok`/`late`/`missing_bar`, 종목별 주간 수익, 전략과 BTC 로그수익, 비용. UPDATE 막음. `missing_bar` 가 아니면 수익은 필수 |
| `target_weight_live_summary` | 키에 `as_of` 추가. 주 수, 제외 수, 누적, 최대 낙폭, 변동성, 포착, 하위 3주. 다시 계산해 덮을 수 있다 |
| `v_target_weight_live` | 키, 묶음, 목표별 최신 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-029 의 Changelog 에 대응표가 있다
