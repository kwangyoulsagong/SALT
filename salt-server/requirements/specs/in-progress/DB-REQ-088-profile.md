---
id: DB-REQ-088
split_from: DB-REQ-017
feature: F004
area: db
kind: SCHEMA
title: "코치 > 투자 성향 프로필 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-004-market-preview-coach-feature.md
---

## Summary

`user_investment_profiles` 의 기본 모드와 알림 수준 열을 정의한다.

두 열은 비어 있을 수 있고, 값은 서버가 검사한다.

---

## Data Definition

### UserInvestmentProfile

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `user_id` | text, 유일 | 사용자 |
| `risk_tolerance` | text | 기본 `medium` |
| `max_single_asset_weight` | float | 기본 0.6 |
| `rebalance_band` | float | 기본 0.1 |
| `panic_sell_window_hours` | int | 기본 24 |
| `default_mode` | text, null | `scalp`, `long_term`. 모드 전환의 처음 값 |
| `notification_level` | text, null | `low`, `medium`, `high` |
| `hide_purchase_price` | boolean | 기본 false |

- 값 목록이 바뀔 수 있어 DB CHECK 는 걸지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20~22 이 파일
