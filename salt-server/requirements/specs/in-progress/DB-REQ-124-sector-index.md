---
id: DB-REQ-124
split_from: DB-REQ-041
feature: F016
area: db
kind: SCHEMA
title: "시장 > 왜 움직였나 > 업종 지수 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

업종 지수의 최신값, 일별 종가, 이름을 담는 표를 정의한다.

일별 표에는 시장 지수 `0001`, `1001`, `2001` 도 함께 담고, 종목 마스터에는 업종 중분류 코드를 둔다.

---

## Data Definition

| 표 | PK | 컬럼 |
|---|---|---|
| `kr_sector_index_quote` | `code` | `trade_date`, `value`, `change`, `change_rate`, `updated_at`. 최신 한 행 |
| `kr_sector_index_daily` | `(code, trade_date)` | `close`(장 끝 값), `change_rate`, `updated_at` |
| `kr_index_name` | `code` | `name`(원천 이름, 예: `전기·전자`), `updated_at` |
| `kr_stock_master.sector_mid_code` | | 업종 중분류. null 허용 |

| 항목 | 내용 |
|---|---|
| 조회 | 업종 최신값과 이름 20행 안팎 |
| 마이그레이션 | `20261106160100_kr_sector_index`, `20261109090100_kr_stock_master_sector_mid`, `20261109090200_kr_index_name`. 추가만 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 (DB-REQ-041 에서 나눔)
- **2026-11-09**: 업종 중분류와 지수 이름 추가
- **2026-11-06**: 신규
