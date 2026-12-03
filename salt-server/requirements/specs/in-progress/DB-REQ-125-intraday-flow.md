---
id: DB-REQ-125
split_from: DB-REQ-041
feature: F016
area: db
kind: SCHEMA
title: "시장 > 왜 움직였나 > 장중 수급 스키마 정의"
priority: high
labels: [스키마 정의, 시장]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

종목별 장중 프로그램 매매를 저장하는 `kr_flow_intraday` 를 정의한다.

체결 시각마다 프로그램 순매수, 매수, 매도 금액을 쌓고 35일 보관한다.

---

## Data Definition

| 컬럼 | 설명 |
|---|---|
| `code`, `at` | PK. `at` 은 체결 시각(UTC) |
| `program_net_quantity` | 순매수 수량 |
| `program_net_value`, `program_buy_value`, `program_sell_value` | 원 |
| `collected_at` | |

- 인덱스: `(at)`.
- 외국인, 기관, 개인의 장중 순매수 컬럼은 없다. 모의 키가 원천을 거부한다.
- 하루가 지난 투자자별 수급은 `kr_stock_investor_flows` 가 기준이다.
- 보존 35일. 평소 대비 몇 배인지 보려면 20거래일이 필요하다 (SRV-REQ-053). 50종목 기준 약 7만 행.
- 조회는 PK 역순 0.03ms. 마이그레이션 `20261106160200_kr_flow_intraday`.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 (DB-REQ-041 에서 나눔)
- **2026-11-13**: 보존 7일에서 35일로
- **2026-11-06**: 신규
