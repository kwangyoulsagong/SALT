---
id: DB-REQ-126
split_from: DB-REQ-041
feature: F016
area: db
kind: SCHEMA
title: "시장 > 왜 움직였나 > 종목 상태 · 코인 경보 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

국내 현재가 표에 더한 종목 상태 컬럼과 코인 경보를 읽는 곳을 정의한다.

국내 주식은 현재가 행에 상태 컬럼 여섯 개를 두고, 코인 유의 · 주의는 새 컬럼 없이 예측 쪽 뷰를 읽는다.

---

## Data Definition

### kr_stock_quotes 상태 컬럼

| 컬럼 | 설명 |
|---|---|
| `vi_code` | VI 코드 |
| `caution_flag`, `managed_flag`, `liquidation_flag`, `short_overheat_flag` | 투자유의, 관리, 정리매매, 단기과열 |
| `last_trade_at` | 마지막 체결 시각 |

- 추가만 한다. 마이그레이션 `20261106140000_kr_stock_quote_status_columns`.

---

### 코인 경보

| 항목 | 내용 |
|---|---|
| 읽는 곳 | `forecast.v_market_warning`. 매일 찍는 스냅샷이다 |
| 새 컬럼 | 없다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6, FR-7 (DB-REQ-041 에서 나눔)
- **2026-11-06**: 신규
