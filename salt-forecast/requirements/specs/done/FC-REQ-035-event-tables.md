---
id: FC-REQ-035
split_from: FC-REQ-005
title: 예측 > 주요 사건 > 일정과 반응 스키마 정의
feature: F008
area: forecast
kind: DATA
priority: high
created: 2026-09-24
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
labels: [스키마 정의, forecast]
revised: 2026-12-03
---

## Summary

주요 사건의 일정, 반응, 통계 표를 정의한다.

일정, 사건별 반응, 통계 세 표와 서버가 읽는 카드 뷰 `v_event_card` 로 구성한다.

---

## Data Definition

### forecast.scheduled_event

| 컬럼 | 설명 |
|---|---|
| `kind`, `event_at`, `symbol` | 사건 종류, 발표 시각, 종목 사건의 종목 코드(시장 일정은 빈 문자열). 기본 키 |
| `announced_at` | 일정이 알려진 시각 |
| `source`, `source_ref` | 원천과 원문 참조 |
| `ingested_at` | 수집 시각 |

---

### forecast.event_reaction

| 컬럼 | 설명 |
|---|---|
| `kind`, `event_at`, `symbol`, `event_symbol` | 사건과 반응 종목 |
| `ref_bar_open` | 기준 봉 |
| `pre_return_5d`, `pre_volume_ratio` | 선반영도 |
| `ret_1d`, `ret_5d`, `ret_20d` | 발표 뒤 수익률 |
| `computed_at` | 계산 시각 |

---

### forecast.event_reaction_stats

| 컬럼 | 설명 |
|---|---|
| `kind`, `symbol`, `horizon_days`, `as_of` | 키 |
| `sample` | 표본 |
| `q05`, `q25`, `q50`, `q75`, `q95`, `up_rate` | 분포 |
| `baseline_q05`, `baseline_q50`, `baseline_q95`, `move_ratio` | 평소 분포와 크기 비 |
| `pre_return_5d_median` | 선반영 중앙값 |
| `recent_misses`, `recent_events` | 최근 빗나간 사건, 최근 사건(JSON) |
| `renderable`, `blocked_reason` | 게이트 |
| `window_from`, `window_to`, `miss_count`, `miss_judged` | 판정 창과 빗나간 수(FC-REQ-019) |

---

### v_event_card

- 앞으로 35일 안의 일정에 종목별 최신 통계를 붙인다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 이 파일 · 데이터 계약 FC-REQ-035 (DB-REQ-029 FR-14, FR-15)
