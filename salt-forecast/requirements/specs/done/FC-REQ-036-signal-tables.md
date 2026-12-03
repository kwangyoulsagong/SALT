---
id: FC-REQ-036
split_from: FC-REQ-007
title: 예측 > 쏠림 신호 > 상태와 사건 스키마 정의
feature: F008
area: forecast
kind: DATA
priority: high
created: 2026-09-27
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
labels: [스키마 정의, forecast]
revised: 2026-12-03
---

## Summary

쏠림 신호의 지금 상태와 사건 표를 정의한다.

`market_signal` 은 종목별 지금 상태, `signal_event` 는 사건과 반응을 담고 서버는 뷰 둘로 읽는다.

---

## Data Definition

### forecast.market_signal

| 컬럼 | 설명 |
|---|---|
| `symbol`, `as_of`, `bar_open` | 종목, 기준 시각, 봉 |
| `funding_rate`, `funding_pct_1y`, `funding_sample`, `funding_state` | 펀딩비 상태 |
| `oi_usd`, `oi_at`, `oi_change_7d` | 미결제약정 |
| `kimchi_premium`, `kimchi_state`, `kimchi_since` | 김치 프리미엄 |
| `fx_usdkrw`, `fx_observed_at`, `computed_at` | 환율과 계산 시각 |

---

### forecast.signal_event

| 컬럼 | 설명 |
|---|---|
| `kind`, `symbol`, `event_at`, `value`, `ref_bar_open` | 사건 |
| `pre_return_5d`, `ret_1d`, `ret_5d`, `ret_20d`, `computed_at` | 반응 |

---

### 뷰

| 뷰 | 내용 |
|---|---|
| `v_market_signal` | 종목별 최신 한 행 |
| `v_signal_reaction` | 종목, 종류, 기간별 최신 통계 |

- 반응 통계는 `event_reaction_stats` 에 종류 4개로 쌓는다. `v_event_card` 에는 섞이지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4, FR-6~8 이 파일 · FR-5 이 파일과 FC-REQ-036 · 데이터 계약 FC-REQ-036 (DB-REQ-029 FR-16, FR-17)
