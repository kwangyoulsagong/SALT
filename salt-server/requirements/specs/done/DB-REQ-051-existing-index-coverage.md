---
id: DB-REQ-051
split_from: DB-REQ-004
feature: F000
area: db
kind: PERF
title: "정리·편집 > 보유 · 거래 · 봉 조회 인덱스 성능 정의"
priority: high
labels: [성능 정의, 정리·편집]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

보유, 거래, 일봉, 관심 종목, 북마크 조회가 어떤 인덱스를 타는지 정의한다.

각 조회는 아래 표의 기존 인덱스로 처리하고, 추측으로 정렬 인덱스를 더 만들지 않는다.

---

## Requirements

| 조회 | 인덱스 |
|---|---|
| 기간 안의 사용자 거래 전부 | `portfolio_transactions (user_id, transaction_date)` |
| 심볼별 사용자 거래 | `portfolio_transactions (user_id, asset_type, symbol)` |
| 심볼의 일봉 구간 | `price_history` 유니크 `(symbol, timeframe, timestamp)` |
| 사용자 보유 전부 | `portfolio_holdings (user_id)` |
| 사용자 관심 종목 수 | `investment_watchlist (user_id, asset_type)`. 사용자당 10행 이하 |
| 사용자 북마크 목록 | `news_bookmarks (user_id)`. 사용자당 수십 행 |

- `price_history` 에는 유니크 인덱스와 같은 열의 일반 인덱스를 따로 두지 않는다.
- 상시 성능 규칙은 `salt-server/.claude/rules/performance-database.md` 가 주인이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-004 의 인덱스 점검 표 (DB-REQ-004 에서 나눔)
- **2026-11-17**: `price_history` 의 중복 인덱스 삭제
- **2026-09-09**: 신규
