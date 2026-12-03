---
id: DB-REQ-133
split_from: DB-REQ-043
feature: F017
area: db
kind: MIGRATION
title: "예측 > 실험과 온톨로지 스키마 정의"
priority: high
labels: [스키마 정의, 예측]
created: 2026-11-10
revised: 2026-12-03
status: in-progress (2026-11-10 FR-6 출처 라벨 · 2026-11-11 FR-3 기저율 · FR-7 점검 원장 · FR-1 해설 스냅샷 · FR-6 등급 · FR-2 단타 확률(단계 5) · 2026-11-12 FR-4 소식 태그(단계 6) — 나머지 to-do)
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

예측 실험의 전진 시험, 온톨로지, 사건 반응 창의 표를 정의한다.

쓰기는 예측만 하고, 서버는 판정을 통과한 뒤의 뷰만 읽는다(`ADR-007`).

---

## Data Definition

### 전진 시험

| 표 | 내용 |
|---|---|
| `forecast.vol_range_test` | 조합과 실행마다 지표와 상태. `live_ready` 는 통과일 때만 |
| `vol_range_prediction` | 조합, 종목, 기준 봉마다 예측과 실현 |
| `move_news_event` | 사건의 기록 시각 값, 라벨, 비용 |
| `move_news_test` | 조합, 검정, 출처마다 |

### 온톨로지

| 대상 | 내용 |
|---|---|
| 표 | `entity`, `relation`, `fact`(두 시각), `cause_candidate`, `evidence`, `outcome`, `cause_explain_test` |
| 함수 | `f_fact_asof`, `f_relation_asof`, `f_neighbors`(3홉 상한, 시장 허브를 지나지 않음) |
| 별칭 | `entity_alias` |
| export 뷰 | `v_extracted_fact_export`, `v_crypto_name_export`, `v_kr_investor_flow_export`, `v_kr_program_flow_export` |
| `forecast.fact.value_num` | numeric |
| 3홉 실측 | 종목 p95 95ms |

- 추출 사실은 `company_brief` 표 없이 읽을 때 조립한다.

### 사건 반응 창

| 대상 | 내용 |
|---|---|
| 표 | `forecast.event_window`, `event_window_stat` |
| 뷰 | `v_event_window_stat`. 시장마다 최신 실행 |
| export 뷰 | `public.v_dart_filing_export` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-13~15 이 파일. FR-11 은 대체(표 없음). FR-12 코인 시장 몫 표는 마이그레이션에 없다
