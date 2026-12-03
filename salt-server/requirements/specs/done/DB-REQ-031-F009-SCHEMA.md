---
id: DB-REQ-031
feature: F009
area: db
kind: SCHEMA
title: "코치 > 투자 프로필 > 리스크 예산 칼럼 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-coach.md
---

## Summary

`user_investment_profiles`의 리스크 예산, 투자금, 매입가 숨김 칼럼을 정의한다.

예산은 값과 단위를 두 칼럼으로 저장하고, 입력하지 않은 항목은 `NULL`로 둔다. 원 환산은 읽을 때 한다.

---

## Data Definition

### user_investment_profiles 추가 칼럼

| 칼럼 | 타입 | 내용 |
|---|---|---|
| `monthly_loss_budget`, `monthly_loss_budget_unit` | Decimal(38,10), TEXT | 월 손실 예산. 단위 `krw` 또는 `percent`(0.05 = 5%) |
| `per_trade_max_loss`, `per_trade_max_loss_unit` | Decimal(38,10), TEXT | 한 번 거래 최대 손실 |
| `target_volatility` | Decimal(18,8) | 목표 연 변동성(0.15 = 15%) |
| `investable_capital` | Decimal(38,10) | 투자금(현금 포함, 원) |
| `hide_purchase_price` | boolean, 기본 `false` | 매입가 숨김 |

### CHECK

| 대상 | 규칙 |
|---|---|
| 예산 | 값과 단위는 둘 다 있거나 둘 다 없다. 값은 0보다 크다 |
| `target_volatility` | 0 초과 2 이하 |
| `investable_capital` | 0 초과 |

### 비어 있는 값

| 칼럼 | 읽는 쪽 |
|---|---|
| 예산 | 0이나 기본값으로 채우지 않는다 |
| `target_volatility` | 15%를 쓰고 기본값이라고 밝힌다 |
| `investable_capital` | 코인 평가금 합을 전체로 보고 그 사실을 밝힌다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2, FR-9 이 파일 · FR-3~5, FR-12 `DB-REQ-031-02` · FR-6, FR-7 `DB-REQ-031-03` · FR-11 `DB-REQ-031-04` · FR-8 `DB-REQ-031-05` · 롤백 SQL 은 마이그레이션 머리 주석
  - 관련: `DB-REQ-017`, `FC-REQ-006`, `FE-REQ-053`, `SRV-REQ-024`, `SRV-REQ-040`
- **2026-11-02**: MONEY-F1
- **2026-10-26**: F011 7f FR-11 개정 / F011 슬라이스 7d 후속
- **2026-09-29**: F010 슬라이스 5 FR-9
- **2026-09-27**: 슬라이스 6 FR-11 · 12
- **2026-09-24**: 슬라이스 2 FR-8 / 신설 · 슬라이스 1 FR-1~7 구현
