---
id: DB-REQ-130
split_from: DB-REQ-043
feature: F017
area: db
kind: MIGRATION
title: "예측 > 기저율과 소식 반응 스키마 정의"
priority: high
labels: [스키마 정의, 예측]
created: 2026-11-10
revised: 2026-12-03
status: in-progress (2026-11-10 FR-6 출처 라벨 · 2026-11-11 FR-3 기저율 · FR-7 점검 원장 · FR-1 해설 스냅샷 · FR-6 등급 · FR-2 단타 확률(단계 5) · 2026-11-12 FR-4 소식 태그(단계 6) — 나머지 to-do)
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

조건별 과거 결과(기저율)와 소식 종류별 반응의 표와 뷰를 정의한다.

종목 하나는 표본이 모자라 시장 전체를 합쳐 계산한다.

---

## Data Definition

### base_rate_stat

| 항목 | 내용 |
|---|---|
| 키 | `(prereg_key, market, condition_id, horizon, as_of)` |
| 값 | 표본, 유효 표본, 날 수, 오른 비율, 수축값, Wilson 범위, 평균, 분위, 보유 연장 분위, Holm 표지, 최근 다름 |
| `status` | `ok`, `below_min` |
| `horizon_unit` | `day`, `hour`. 기본 `day` |
| 뷰 | `v_base_rate` |

### base_rate_trigger

| 항목 | 내용 |
|---|---|
| 내용 | 종목, 조건, `next` 또는 `closed`, 기준 종가, 기준 봉 시각, 문턱 |
| 뷰 | `v_base_rate_trigger`. 시장마다 최신 실행만 |

### 소식 종류와 반응

| 표 | 뷰 |
|---|---|
| `news_kind_dict` 소식 키와 종류, 규칙 판 | `v_news_kind_dict` |
| `news_reaction_stat` 종류와 기간별 반응 | `v_news_reaction` |
| `news_pre_move` 선반영 | `v_news_pre_move` |

- 예측이 읽는 서버 원천은 `public.v_kr_news_title_export`, `v_news_article_export`, `v_kr_vi_export` 다.

| 마이그레이션 | `20261111120000_forecast_base_rate`, `20261112100000_news_reaction`, `20261116120000_forecast_base_rate_intraday` |
|---|---|

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3, FR-4 이 파일
