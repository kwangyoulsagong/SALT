---
id: FC-REQ-058
split_from: FC-REQ-028
title: 예측 > AI 코치 > 점검 채점과 라벨 등급 기능 정의
feature: F017
area: forecast
kind: DATA
priority: high
created: 2026-11-09
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

점검 결과 채점과 판단 라벨 등급을 정의한다.

사기 전·팔기 전 점검에 보인 비율을 실제 결과와 맞춰 채점하고, 시장과 모드 조합마다 검증됨, 주의, 참고 등급을 매일 매긴다.

---

## Feature Description

### 점검 채점

| 항목 | 동작 |
|---|---|
| 원천 | 원장 export 뷰 |
| 저장 | `trade_check_outcome` |
| 실행 | `trade_check_score` 매일, 6.5일마다 `--report` |

---

### 라벨 등급 `judgment-tier@1`

| 등급 | 조건 |
|---|---|
| 검증됨 | 라이브 spread(후보 − 피하기 평균 순수익) CI 하한 > 0, Holm, 유효 n 620 이상, 비용 뒤, 국면 2개 같은 부호 |
| 주의 | CI 상한 < 0 |
| 참고 | 나머지(기본) |

| 항목 | 값 |
|---|---|
| 사유 | `no_candidate`, `no_avoid`, `below_effective_n`, `ci_includes_zero`, `regimes_disagree` |
| 왕복 비용(코인) | 0.10% |
| 유효 n 상관 | 코인 ρ 0.5, 국내 0.3 |
| 강등 | 13주(91일) 이동. 재승격은 새 데이터로만 |
| 과거 검산 | `backtest_price_only` 는 등급에 쓰지 않고 라이브와 합치지 않는다 |
| 뷰 | `v_judgment_tier` |

- 과거 검산 라벨은 `backtest_full`, `backtest_price_only`, `backtest_seen`(리포트만)이다. 서버가 채점한다(`signal-skill@1`).
- 국내 항목 IC `rule-ic-kr@1`: 장기 24시간 변화 가중 0, 단타 24시간 변화·합계와 장기 RSI·합계 유지.
- `judgment-tier@2` 는 실행하지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-0, FR-2, FR-7 이 파일 · FR-1, FR-4 의 단타 채점 FC-REQ-056 · FR-3, FR-8 FC-REQ-057 · FR-4 점검 채점, FR-5, FR-6 FC-REQ-058 · FR-9~12 FC-REQ-059
