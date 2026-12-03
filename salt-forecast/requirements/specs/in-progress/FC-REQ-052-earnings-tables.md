---
id: FC-REQ-052
split_from: FC-REQ-021
title: 예측 > 국내 증시 일정 > 국내 일정 스키마 정의
feature: F008
area: forecast
kind: DATA
priority: high
created: 2026-10-30
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
labels: [스키마 정의, forecast]
revised: 2026-12-03
---

## Summary

국내 일정과 실적 창의 데이터 계약을 정의한다.

일정 표에 종목 열을 두어 시장 일정과 종목 사건을 함께 담고, 실적 창은 별도 표에 둔다.

---

## Data Definition

### scheduled_event

- `symbol` 열: 시장 일정은 빈 문자열, 종목 사건은 종목 코드. 기본 키는 (`kind`, `event_at`, `symbol`)이다.
- 반응 표는 열이 바뀌지 않는다. `v_event_card` 는 종목 사건을 그 종목 행에만 붙인다.

---

### forecast.kr_earnings_window

| 컬럼 | 설명 |
|---|---|
| `symbol`, `as_of`, `period_end`, `annual` | 대상 결산 |
| `quarter_lag_min`, `quarter_lag_median`, `quarter_lag_max`, `sample` | 지연 분포 |
| `window_from`, `window_to`, `deadline` | 예상 창과 법정 기한 |
| `hits`, `judged`, `misses` | 적중 |
| `confirmed_at`, `confirmed_time_known`, `confirmed_source` | 확정 일정 |
| `renderable`, `blocked_reason`, `computed_at` | 게이트 |

- 읽기 뷰: `v_kr_earnings_window`, `v_kr_earnings_reaction`.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~10 이 파일 · FR-11~15 FC-REQ-051 · 데이터 계약 FC-REQ-052 (DB-REQ-034) · FEATURE-008 FR-69, FR-70
