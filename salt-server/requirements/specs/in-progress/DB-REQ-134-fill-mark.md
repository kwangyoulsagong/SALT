---
id: DB-REQ-134
split_from: DB-REQ-044
feature: F017
area: db
kind: MIGRATION
title: "시세 > 수집 > 채운 위치 표 스키마 정의"
priority: high
labels: [스키마 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md (v2 FR-8)
---

## Summary

종목과 봉 종류마다 어디까지 채웠는지 담는 `price_fill_mark` 표를 정의한다.

수집이 밀렸을 때 따라잡을 시작점이며, 위치는 앞으로만 움직인다.

---

## Data Definition

### price_fill_mark

| 칼럼 | 타입 | 내용 |
|---|---|---|
| `(asset_type, symbol, timeframe)` | 기본 키 | 자산군, 종목, 봉 종류 |
| `filled_through` | timestamptz | 여기까지 채웠다 |
| `updated_at` | timestamptz | 갱신 시각 |

- 새 값이 더 늦을 때만 갱신한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `DB-REQ-044` 첫 파일의 대응 줄 참고
