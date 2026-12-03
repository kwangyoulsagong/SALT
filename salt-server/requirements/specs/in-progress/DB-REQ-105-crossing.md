---
id: DB-REQ-105
split_from: DB-REQ-036
area: db
kind: ARCH
source: requirements/decisions/ADR-006-server-msa-kotlin.md
title: "플랫폼 > 서비스 경계를 넘는 읽기 · export 뷰 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

서비스 경계를 넘는 참조를 무엇으로 바꾸는지, 예측이 읽는 뷰를 정의한다.

다른 서비스의 표는 이벤트로 받은 사본이나 export 뷰로만 읽는다.

---

## Data Definition

### 경계를 넘던 참조

| 참조 | 바꾸는 방식 |
|---|---|
| 서비스 표의 `users` 외래 키 | 끊고 `user_id` 는 일반 열. 계정 삭제는 BFF 가 서비스마다 지운다(`SRV-REQ-048`) |
| 계획 · 판단 결과의 거래 외래 키 | 코치 쪽 거래 사본(S4 · S6) |
| 프로필 통계의 목표 · 적립 · 관심 읽기 | BFF 가 병렬로 모은다 |
| 코치가 사용자 목록 읽기 | 거래 · 계획 · 결과가 있는 사람만 읽는다 |
| 코치의 보유 · 시장 읽기 | 보유는 사본, 시장은 내부 REST 와 export 뷰 |
| 꺼 둔 모듈의 읽기 | 옮기지 않고 S7 에 코드째 삭제 |

---

### 예측이 읽는 export 뷰

| 뷰 | 내용 |
|---|---|
| `market.v_daily_close_export` | 일 종가 |
| `market.v_holidays_export` | 휴장일 |
| `market.v_kr_stock_master_export` | 국내 종목 마스터 |
| `market.v_tracked_symbols_export` | 보유와 관심의 국내 종목 코드. 사용자 열 없음 |
| `coach.v_judgment_ledger_export` | 판정 원장 |

- 지금 `public` 에 있는 export 뷰: `v_kr_news_title_export`, `v_news_article_export`, `v_trade_check_ledger_export`, `v_judgment_outcome_export`, `v_cause_snapshot_export`, `v_extracted_fact_export`, `v_crypto_name_export`, `v_kr_investor_flow_export`, `v_kr_program_flow_export`, `v_dart_earnings_export`
- S5 에 market 스키마로 옮길 때 뷰 이름만 옮긴다.
- 예측의 `public` 직접 읽기는 더 늘리지 않는다. 직접 읽는 표는 `price_history`, `market_holidays`, `kr_stock_master`, `judgment_ledger`, `kr_sector_index_daily`, `portfolio_holdings`, `investment_watchlist` 이다. 대상 스냅샷은 S5 에 `market.v_universe_snapshot_export` 로 바꾼다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-036 의 Changelog 에 대응표가 있다
