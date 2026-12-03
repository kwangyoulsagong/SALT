---
id: FC-REQ-046
split_from: FC-REQ-014
title: 예측 > 독립 데이터 > 업비트 거래 유의 스냅샷 기능 정의
feature: F010
area: forecast
kind: FUNC
priority: high
created: 2026-09-30
source: pm/requirements/specs/in-progress/FEATURE-010-judgment-ledger-rule-check.md 기능 요구 7 · 리서치 §7-4 · §10 슬라이스 6
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

업비트 거래 유의와 주의 상태를 매일 저장하는 동작을 정의한다.

공식 API 는 지금 상태만 주므로 하루치 스냅샷을 쌓고 `market-warning@1` 라이브 통계를 위해 남긴다.

---

## Feature Description

### 스냅샷

| 항목 | 동작 |
|---|---|
| 대상 | 원화 마켓의 `warning` 과 켜진 caution(알파벳 순) |
| 0건 | `SourceError` |
| 저장 | `market_warning_snapshot`, 불변 INSERT(중복은 무시, UPDATE 트리거 금지) |
| `fetched_at` | `--as-of` 와 관계없이 실제 받은 시각 |
| 뷰 | `v_market_warning`(종목별 최신) |
| 실행 | `ingest_market --only upbit_warning` |

- 라이브 통계(켜진 뒤 1일, 7일 초과수익)는 2026-11-25 전에는 계산하지 않는다.
- 업비트 공지 JSON 은 부르지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~2, FR-4~5 이 파일 · FR-3, FR-6, FR-7 FC-REQ-046 (DB-REQ-029 FR-22)
