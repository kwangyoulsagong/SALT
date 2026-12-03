---
id: DB-REQ-103
split_from: DB-REQ-034
feature: F008
area: db
kind: DATA
title: 전망 > 주요 사건 > 실적 예상 창 스키마 정의
priority: high
labels: [스키마 정의, 전망]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
---

## Summary

다음 실적 공시가 언제쯤 나올지 담는 표와, 실적 공시 반응 뷰를 정의한다.

종목마다 예상 창, 법정 기한, 맞힌 수, 빗나간 사례, 확정 일정을 한 행에 담는다.

---

## Data Definition

### `forecast.kr_earnings_window`

| 컬럼 | 설명 |
|---|---|
| `symbol` · `as_of` | 기본 키 |
| `period_end` · `annual` | 다음에 공시될 결산의 끝날, 연간 여부 |
| `quarter_lag_min` · `_median` · `_max` | 분기 끝에서 공시까지 걸린 날 |
| `sample` | 표본 수 |
| `window_from` · `window_to` · `deadline` | 예상 창과 법정 기한(필수) |
| `hits` · `judged` · `misses` | 워크포워드 채점. `misses` 는 `[{periodEnd, actual, from, to}]` |
| `confirmed_at` · `confirmed_time_known` · `confirmed_source` | 확정 일정. 있으면 창 대신 쓴다. 출처는 `ir` 또는 `preview` |
| `renderable` · `blocked_reason` · `computed_at` | 보여 줄 수 있는지와 계산 시각 |

### 뷰

| 뷰 | 내용 |
|---|---|
| `v_kr_earnings_window` | 종목마다 최신 1행 |
| `v_kr_earnings_reaction` | `kind = 'kr_earnings'` 반응 통계의 종목, 지평별 최신 1행 |

- 실적은 날짜를 미리 알 수 없어 사건 카드에 나오지 않는다. 창과 함께 읽는다.
- 원천 표는 서버 `20261117120000_dart_earnings_filing` 이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2·4·6 이 파일 · FR-3·7 DB-REQ-102 · FR-5·8 DB-REQ-103. 짝 `SRV-REQ-041`·`042` · `FC-REQ-021`
- **2026-11-17**: 종목 사건 종류, 실적 예상 창, 실적 반응 뷰 구현
- **2026-11-02**: 국내 일정 종류, 종목 키, 다가오는 일정 뷰 구현
- **2026-10-30**: 처음 작성
