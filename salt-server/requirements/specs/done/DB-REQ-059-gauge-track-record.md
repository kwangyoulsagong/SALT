---
id: DB-REQ-059
split_from: DB-REQ-019
feature: F004
area: db
kind: MIGRATION
title: 코치 > AI 추천 > 게이지 적중률 표 스키마 정의
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

게이지 값 구간별로 이후 수익률 분포를 담는 표의 마이그레이션을 정의한다.

종목, 게이지, 구간, 기간마다 한 행에 표본 수, 사분위 수익률, 오른 비율이 담긴다. 만든 직후에는 비어 있고 하루 한 번 도는 작업이 채운다.

---

## Data Definition

### 마이그레이션

| 이름 | 내용 | 되돌리기 |
|---|---|---|
| `20260921084152_add_gauge_track_record` | 표 신설 | 표 drop. 작업이 다시 집계한다 |

### `gauge_track_records`

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `symbol` | text | 종목 |
| `gauge` | text | `sentiment` 또는 `smart_money` |
| `bucket` | text | 값 구간 |
| `horizon_days` | integer | 기본 30 |
| `sample_count` | integer | 표본 수 |
| `p25_return` · `median_return` · `p75_return` | decimal(9,4) | 이후 수익률 |
| `positive_rate` | decimal(5,4) | 오른 비율 |
| `window_from` · `window_to` · `computed_at` | timestamp(3) | 집계 기간과 계산 시각 |

- 유일: `(symbol, gauge, bucket, horizon_days)`
- 마이그레이션 안에서는 집계 SQL을 돌리지 않는다. 첫 집계는 하루 한 번 도는 서버 워커가 한다(SRV-REQ-026).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40·42 DB-REQ-059 · FR-30·31·43·44 DB-REQ-060. 스키마 `DB-REQ-017`, 구현 `SRV-REQ-026`
- **2026-11-19**: 컬럼 백필, 매핑 시드, `mode` 열(FR-1~5·10~17·20~24·41·45·46, M1~M5·M8)을 원장 표로 대체(`WEB-perf-req-close-slice.md`, `SRV-REQ-024`)
- **2026-09-21**: 게이지 적중률 표 추가, 종목 판단은 지표 적중 기록과 잇지 않기로 함
- **2026-09-09**: 처음 작성
