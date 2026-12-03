---
id: DB-REQ-127
split_from: DB-REQ-041
feature: F016
area: db
kind: SCHEMA
title: "시장 > 왜 움직였나 > 베타 · 변동성 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

등락을 시장, 업종, 종목 몫으로 나눌 때 쓰는 `forecast.move_beta` 를 정의한다.

예측이 종목마다 시장 · 업종 베타와 일간 표준편차를 쓰고, 서버는 종목별 최신 뷰를 읽는다. 사용자 컬럼은 없다.

---

## Data Definition

### forecast.move_beta

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `symbol`, `as_of` | PK | 국내 6자리 또는 `KRW-XXX`. `as_of` 까지 닫힌 봉만 쓴다(UTC 자정) |
| `asset_class` | `kr_stock` \| `crypto` | |
| `market_index` | text | 국내 `0001` · `1001`, 코인 `KRW-BTC` |
| `sector_index` | text, null | 업종 지수 코드 |
| `beta_market`, `beta_sector` | double, null | 표본이 모자라면 null. 서버는 β=1 로 계산 |
| `beta_sample`, `sigma_sample` | integer | |
| `sigma_daily` | double, null | 일간 수익률 표준편차(0.021 = 2.1%) |
| `last_bar_at`, `computed_at` | timestamptz | |

| 항목 | 내용 |
|---|---|
| 뷰 | `forecast.v_move_beta_export`. 종목별 최신 한 행 |
| 교차 읽기 | 예측이 `kr_sector_index_daily` 와 `kr_stock_master.sector_mid_code` 를 읽는다 (DB-REQ-036) |
| 마이그레이션 | `20261109090000_forecast_move_beta` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 단계 C 예측 표 (DB-REQ-041 에서 나눔)
- **2026-11-09**: 적용 완료
- **2026-11-06**: 신규
