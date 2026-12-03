---
id: DB-REQ-076
split_from: DB-REQ-033
feature: F011
area: db
kind: SCHEMA
title: "국내 주식 > 지수 현재값 · 투자자 수급 스키마 정의"
priority: high
labels: [스키마 정의, 국내 주식]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §서버/DB
---

## Summary

국내 지수 현재값 표 `kr_index_quotes` 와 종목별 투자자 수급 표 `kr_stock_investor_flows` 를 정의한다.

지수는 코드마다 최신 한 행이고, 수급은 종목과 거래일마다 개인, 외국인, 기관의 순매수 수량과 금액을 한 행에 담는다.

---

## Data Definition

### kr_index_quotes

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `code` | text, PK | KIS 업종 코드 |
| `value`, `change` | decimal(18,4) | 값과 전일 대비(포인트) |
| `change_rate` | decimal(18,8) | % |
| `advancers`, `unchanged`, `decliners` | int, null | 상승, 보합, 하락 종목 수 |
| `updated_at` | timestamp | |

- 지수 2 ~ 3행이라 인덱스는 PK 뿐이다.
- 고가, 저가, 거래대금 컬럼은 DB-REQ-078 가 정한다.

---

### kr_stock_investor_flows

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `code` | text | 마스터 FK, cascade |
| `trade_date` | date | KST 거래일 |
| `individual_quantity`, `foreign_quantity`, `institution_quantity` | bigint | 순매수 수량(주) |
| `individual_value`, `foreign_value`, `institution_value` | decimal(38,10) | 순매수 금액(원) |
| `collected_at` | timestamp | |

| 항목 | 내용 |
|---|---|
| PK | `(code, trade_date)` |
| 읽기 | 한 종목의 최근 N거래일(`code = ? ORDER BY trade_date DESC LIMIT N`). PK 로 처리하고 인덱스를 더 두지 않는다 |
| 쓰기 | 종목마다 `unnest` 한 문장 upsert. 같은 키는 덮는다(잠정치에서 확정치로) |
| 크기 | 약 50종목 기준 1년 약 12,500행 |

- 마이그레이션 `20261026180000_kr_index_investor_flows` 는 표 두 개 추가만 한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-7, FR-8 (DB-REQ-033 에서 나눔)
- **2026-10-26**: 신규(`SRV-REQ-040` FR-49, FR-50)
