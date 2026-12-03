---
id: DB-REQ-078
split_from: DB-REQ-035
feature: F011
area: db
kind: DATA
title: "시장 > 국내 지수 고가 · 저가 · 거래대금 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
source: salt-server/requirements/specs/done/SRV-REQ-042-kr-market-summary-band-api.md
---

## Summary

지수 현재값 표 `kr_index_quotes` 에 더한 당일 고가, 저가, 거래대금 컬럼을 정의한다.

요약 띠 대표 칸 아래 줄이 이 값을 읽는다. 값이 없을 수 있어 세 컬럼 모두 null 을 허용한다.

---

## Data Definition

| 컬럼 | 타입 | 설명 | 원천 (KIS) |
|---|---|---|---|
| `high` | decimal(18,4), null | 당일 고가(포인트) | `bstp_nmix_hgpr` |
| `low` | decimal(18,4), null | 당일 저가(포인트) | `lwpr` |
| `trade_value` | decimal(38,10), null | 누적 거래대금(원). 백만 원 단위를 원으로 바꿔 저장 | `acml_tr_pbmn` |

| 항목 | 내용 |
|---|---|
| 채움 | 정규장의 다음 지수 회차가 채운다 |
| 마이그레이션 | `20261102160100_kr_index_quote_range` |
| 되돌리기 | 컬럼 삭제 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 (DB-REQ-035 에서 나눔, `SRV-REQ-042` FR-2)
- **2026-11-02**: 신규, 구현 완료
