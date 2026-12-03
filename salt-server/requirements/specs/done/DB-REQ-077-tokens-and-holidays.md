---
id: DB-REQ-077
split_from: DB-REQ-033
feature: F011
area: db
kind: SCHEMA
title: "국내 주식 > 외부 API 토큰 · 개장일 달력 스키마 정의"
priority: high
labels: [스키마 정의, 국내 주식]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §서버/DB
---

## Summary

외부 API 토큰 표 `external_api_tokens` 와 개장일 달력 표 `market_holidays` 를 정의한다.

토큰은 제공처와 종류마다 한 행이고, 달력은 시장과 날짜마다 개장 여부와 그 값의 출처를 담는다. 예측 쪽도 이 달력을 읽는다.

---

## Data Definition

### external_api_tokens

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `provider` | text | `kis` |
| `token_type` | text | `access`(접근 토큰) \| `approval`(WS 승인키) |
| `token` | text | 평문 |
| `issued_at`, `expires_at` | timestamp | |

- PK 는 `(provider, token_type)` 이다.

---

### market_holidays

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `market` | text | `KRX` |
| `date` | date | |
| `is_open` | boolean | 장이 열리는가 |
| `is_trading_day`, `is_business_day`, `is_settlement_day` | boolean | 거래일, 영업일, 결제일 |
| `source` | text | `kis` \| `candles` \| `probe` \| `krx_notice` |
| `synced_at` | timestamp | |

- PK 는 `(market, date)` 이다.

| 출처 | 우선순위 |
|---|---|
| `kis` | 가장 높다 |
| `candles`, `probe` | 그다음 |
| `krx_notice`(공시 휴장 표) | 가장 낮다 |

- upsert 는 우선순위가 낮은 출처가 높은 출처의 행을 덮지 않는다. 공시는 실제 체결 행을 덮지 않는다.
- `krx_notice` 는 오늘부터 2027-01-01 까지의 미래 행을 만든다. 예측은 실행 날짜까지 잘라 읽는다.
- `krx_notice` 되돌리기: `DELETE FROM market_holidays WHERE source = 'krx_notice'`.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4, FR-5 (DB-REQ-033 에서 나눔)
- **2026-11-09**: 일봉에서 달력을 되짚을 때 대상 종목 일봉만 읽음(`DB-REQ-017`)
- **2026-10-30**: `krx_notice` 출처와 우선순위 추가, 컬럼 변경 없음(`SRV-REQ-040` FR-14)
- **2026-10-07**: 신규
