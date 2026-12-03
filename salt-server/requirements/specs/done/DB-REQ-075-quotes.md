---
id: DB-REQ-075
split_from: DB-REQ-033
feature: F011
area: db
kind: SCHEMA
title: "국내 주식 > 현재가 스키마 정의"
priority: high
labels: [스키마 정의, 국내 주식]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §서버/DB
---

## Summary

국내 주식 현재가 표 `kr_stock_quotes` 를 정의한다.

종목마다 최신 한 행을 두고 현재가, 시가 · 고가 · 저가, 투자 지표, 거래 상태, 시간외 단일가를 담는다. 마스터 행을 지우면 같이 지워진다.

---

## Data Definition

### 가격과 거래

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `code` | text, PK | 마스터를 가리키는 FK, cascade |
| `price`, `change` | decimal(38,10) | 현재가와 전일 대비(원) |
| `change_rate` | decimal(18,8) | 등락률(%) |
| `volume` | bigint | 누적 거래량 |
| `trade_value` | decimal(38,10) | 거래대금(원) |
| `market_cap` | decimal(38,10), null | 시가총액(원) |
| `base_price`, `upper_limit`, `lower_limit` | decimal(38,10), null | 기준가, 상한가, 하한가 |
| `open_price`, `high_price`, `low_price` | decimal(38,10), null | 당일 시가, 고가, 저가 |
| `feed` | text | `poll_1m` \| `realtime` |
| `price_updated_at` | timestamp | 갱신 시각 |
| `last_trade_at` | timestamp, null | 마지막 체결 시각. 폴링은 누적 거래량이 늘 때만 바꾸고, 실시간 체결은 더 늦은 값을 남긴다 (DB-REQ-041) |

---

### 투자 지표

| 컬럼 | 타입 |
|---|---|
| `per`, `pbr` | decimal(18,8), null |
| `eps`, `bps` | decimal(38,10), null |
| `week52_high`, `week52_low` | decimal(38,10), null |
| `foreign_rate` | decimal(18,8), null. 외국인 소진율(%) |

---

### 거래 상태

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `status_code`, `warn_code` | text, null | 종목 상태와 시장 경고 코드 |
| `is_halted` | boolean, 기본 false | 거래정지 |
| `vi_code` | text, null | VI 코드 |
| `caution_flag` | boolean, 기본 false | 투자유의 |
| `managed_flag` | boolean, 기본 false | 관리종목 |
| `liquidation_flag` | boolean, 기본 false | 정리매매 |
| `short_overheat_flag` | boolean, 기본 false | 단기과열 |

---

### 시간외 단일가

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `after_hours_price`, `after_hours_change` | decimal(38,10), null | 가격과 전일 종가 대비(원) |
| `after_hours_change_rate` | decimal(18,8), null | % |
| `after_hours_volume` | bigint, null | 거래량 |
| `after_hours_at` | timestamp, null | 값을 받은 회차 시각 |

- 회차마다 `unnest` 를 쓴 `UPDATE … FROM` 한 문장으로 쓴다. 정규장 컬럼은 바꾸지 않고, 현재가 행이 없는 종목은 버린다.
- 현재가 조회가 같은 행에서 함께 읽어 쿼리 수가 늘지 않는다. 새 인덱스는 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3, FR-6, FR-9 (DB-REQ-033 에서 나눔)
- **2026-11-06**: 거래 상태 컬럼과 `last_trade_at` 추가(F016 단계 A, `DB-REQ-041`)
- **2026-10-27**: 시간외 단일가 컬럼 추가(`20261027120000_kr_stock_after_hours`, `SRV-REQ-040` FR-52)
- **2026-10-08**: 시가 · 고가 · 저가 추가(`20261008100000_kr_stock_quote_ohlc`, `SRV-REQ-040` FR-29)
- **2026-10-07**: 신규
