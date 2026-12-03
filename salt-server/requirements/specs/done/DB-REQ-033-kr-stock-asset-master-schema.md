---
id: DB-REQ-033
feature: F011
area: db
kind: SCHEMA
title: "국내 주식 > 자산군 · 종목 마스터 스키마 정의"
priority: high
labels: [스키마 정의, 국내 주식]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §서버/DB
---

## Summary

국내 주식 자산군 값과 종목 마스터 표 `kr_stock_master` 를 정의한다.

`AssetType` 에 `kr_stock` 을 더하고, 종목마다 6자리 코드를 키로 이름, 시장, 업종, 시가총액, 거래 상태, 로고 출처를 한 행에 담는다. `stock` 은 미국 주식을 뜻하는 값으로 남는다.

---

## Data Definition

### 자산군 값

| 항목 | 내용 |
|---|---|
| enum | `ALTER TYPE "AssetType" ADD VALUE IF NOT EXISTS 'kr_stock'` |
| 자산군 세 값 | `crypto`, `kr_stock`, `us_stock` |
| 일봉 · 5분봉 | `price_history` 를 `asset_type = kr_stock` 으로 같이 쓴다. 유니크 키는 그대로다 |

---

### kr_stock_master

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `code` | text, PK | 단축코드 6자리 |
| `standard_code` | text | ISIN |
| `name` | text | |
| `market` | text | `KOSPI` \| `KOSDAQ` |
| `group_code` | text | `ST` 주권, `EF` ETF, `EN` ETN, `RT` 리츠 등 |
| `sector_code` | text, null | 지수업종 대분류 |
| `sector_mid_code` | text, null | 지수업종 중분류. `0000` 이면 null |
| `base_price` | decimal(38,10), null | 기준가(원) |
| `shares_outstanding` | bigint, null | 상장 주수 |
| `market_cap` | decimal(38,10), null | 전일 기준 시가총액(원) |
| `is_halted` | boolean, 기본 false | 거래정지 |
| `is_liquidation` | boolean, 기본 false | 정리매매 |
| `is_administrative` | boolean, 기본 false | 관리종목 |
| `warn_code` | text, 기본 `00` | `00` 없음, `01` 주의, `02` 경고, `03` 위험 |
| `overheat_code` | text, 기본 `0` | 단기과열. `0` 없음 |
| `is_preferred` | boolean, 기본 false | 우선주 |
| `listed_at` | date, null | 상장일 |
| `delisted_at` | timestamp, null | 상폐 시각 |
| `synced_at` | timestamp | 동기화 시각 |
| `homepage`, `homepage_checked_at` | null | 홈페이지와 확인 시각 |
| `logo_source`, `logo_checked_at` | null | 로고 출처와 확인 시각 |

- 인덱스: `(group_code, market_cap)`. 시총 상위 N 을 역순으로 읽는다.
- 로고는 출처만 저장하고 키가 든 주소는 저장하지 않는다. 키가 바뀌어도 행을 고치지 않는다.

---

### 코인 시장표와 나눈 이유

코인 경로가 읽는 `market_assets` 는 `asset_type` 을 거르지 않는다. 국내 주식 행을 넣으면 업비트 목록에 없다는 이유로 비활성 처리되고, 업비트에 6자리 코드를 묻게 된다. 그래서 국내 주식은 별도 표에 둔다.

---

### 되돌리기

| 대상 | 방법 |
|---|---|
| 표 | `DROP TABLE kr_stock_investor_flows, kr_index_quotes, kr_stock_quotes, kr_stock_master, external_api_tokens, market_holidays;` |
| enum 값 | Postgres 에서 뺄 수 없다. `price_history` 의 `kr_stock` 행을 지우고 값은 쓰지 않은 채 둔다 |
| 거래 원장 | 기존 행에 영향 없음 |

---

## Changelog

- **2026-12-02**: 이 REQ의 저장소 파일에 받음 표 읽기와 쓰기를 더함. 이 REQ의 표와 동작은 그대로 (DB-REQ-049)
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2 이 파일 · FR-3, FR-9 DB-REQ-075 · FR-7, FR-8 DB-REQ-076 · FR-4, FR-5 DB-REQ-077 · FR-6 각 파일의 타입 칸
- **2026-11-09**: `sector_mid_code` 추가(DB-REQ-041)
- **2026-10-23**: `is_liquidation` 추가(`20261023120000_kr_stock_master_liquidation`, `FC-REQ-020` FR-9)
- **2026-10-08**: 홈페이지와 로고 출처 컬럼 추가(`20261008120000_kr_stock_logo_source`, `SRV-REQ-040` FR-32)
- **2026-10-07**: 신규(`20261007140000_kr_stock_foundation`). `DB-REQ-003` 이 미룬 `AssetType` 확장을 닫음
