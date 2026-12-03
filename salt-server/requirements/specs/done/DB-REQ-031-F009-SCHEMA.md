---
id: DB-REQ-031
feature: F009
area: db
kind: SCHEMA
title: "코치 > 거래 계획 · 결정 결과 · 프로필 리스크 예산 · 실현 변동성 스키마 정의"
priority: high
labels: [스키마 정의, 코치, db, coach, schema, prisma-migration]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-coach.md
---

## Summary

FEATURE-009 의 계획 · 사이즈 · 행동 미러가 쓰는 저장소를 정의한다. 프로필 리스크 예산 컬럼, 거래 계획 `trade_plans`, 결정 결과 `decision_outcomes`, 월간 복기 `monthly_reviews`, 예측이 쓰는 실현 변동성 `forecast.realized_vol` 이다.

슬라이스 1 은 `public` 스키마 3가지(프로필 컬럼 · `trade_plans` · `decision_outcomes`)를 추가만 했고, `forecast.realized_vol` 은 슬라이스 2(`FC-REQ-006`)에서 이 REQ 에 FR 을 더했다.

## Data Definition

### 결정

| 항목 | 내용 |
|---|---|
| 예산은 값 · 단위 두 컬럼 | 사용자가 "원 또는 총자산 %"로 정한다(FR-1). 비율을 저장 시점에 원으로 바꾸면 평가금액이 바뀔 때 예산이 거짓이 된다 — 환산은 읽을 때 한다. 값 · 단위 짝은 CHECK 가 지킨다(반쪽 값 금지) |
| 빈 예산은 `NULL` | 0 이나 기본값으로 채우지 않는다(FEATURE-009 FR-2). `target_volatility` 도 `NULL` 이면 읽는 쪽이 15% 를 쓰고 "기본값"이라고 밝힌다 |
| `decision_outcomes` | 지금 만들고 쓰기는 슬라이스 4. 계획(결정)과 결과를 한 표에 두면 "좋은 결정 · 나쁜 결과"를 못 가른다(W06) |
| 정밀도 | `performance-database.md` §1 — 금액 `(38,10)` · 수량 `(38,18)` · 비율 `(18,8)` |
| `sample_origin` | 기본값이 없다 — C06(`DB-REQ-017` FR-60)과 같은 이유. 쓰는 쪽이 출처를 말한다 |

### 프로필 리스크 예산 (FR-1 · FR-2 · FR-9)

| 항목 | 내용 |
|---|---|
| 예산 컬럼 (FR-1) | `user_investment_profiles` + `monthly_loss_budget` · `_unit` · `per_trade_max_loss` · `_unit`(`krw` \| `percent`) · `target_volatility` — 전부 nullable. CHECK: 단위 값 · 값 · 단위 짝 · 양수 · 변동성 (0, 2] (슬라이스 1) |
| 매입가 숨김 (FR-2) | `user_investment_profiles.hide_purchase_price boolean default false`(FEATURE-009 FR-27, 슬라이스 1) |
| 투자금 (FR-9) | `user_investment_profiles.investable_capital DECIMAL(38,10)` nullable · CHECK `> 0` — 투자금(현금 포함, 원). 목표 비중 안내의 전체(F010 슬라이스 5 · `SRV-REQ-024` FR-184). 비어 있으면 서버가 코인 평가금 합을 쓰고 밝힌다 — 0 · 기본값으로 채우지 않는다(`20260929120000_profile_investable_capital`) |

### 거래 계획 — `trade_plans` (FR-3 · FR-4 · FR-5 · FR-12)

| 항목 | 내용 |
|---|---|
| 컬럼 (FR-3) | `user_id` · `transaction_id?`(FK `portfolio_transactions`, ON DELETE SET NULL) · `symbol` · `side` · `stop_price?` · `target_price?` · `planned_quantity?` · `thesis?` · `invalidation?` · `review_at?` · `probability_up?` · `planned_at` · `sample_origin` · 판정 3열(`adherence_label` · `adherence_evaluated_at` · `user_adherence_label`)(슬라이스 1) |
| CHECK (FR-4) | `side` · `sample_origin` 값, `probability_up ∈ [0,1]`, 가격 · 수량 양수 |
| 인덱스 (FR-5) | `(user_id, symbol, planned_at DESC)` · `(transaction_id)` |
| 체크리스트 (FR-12) | `trade_plans.checklist jsonb` nullable — 진입 전 체크리스트 기록 `{shown, checked}`(FEATURE-009 FR-30). 조회 조건으로 쓰지 않는다(슬라이스 6, `20260927120100_trade_plan_checklist`) |

### 결정 결과 — `decision_outcomes` (FR-6 · FR-7)

| 항목 | 내용 |
|---|---|
| 컬럼 (FR-6) | 청산 거래당 1행(`closing_transaction_id` UNIQUE, FK CASCADE) · `plan_id?`(FK SET NULL) · 보유 기간 · 수량 · 순손익(원) · 수수료 · 순수익률 · `r_multiple?` · `benchmark_return?` · 준수 라벨 · 자동 태그 · 사용자 태그 · 확정 시각 · `sample_origin` · `computed_at`(슬라이스 1, 쓰기는 슬라이스 4) |
| 인덱스 (FR-7) | `(user_id, closed_at DESC)` · `(plan_id)` |
| 자산군 가르기 | 열을 더하지 않고 청산 거래(`closing_transaction_id` → `portfolio_transactions.asset_type`)로 거른다 — 거래가 이미 자산군을 갖는다. 행 ≤ 5,000/사용자라 조인 비용은 작다 |

### 월간 복기 — `monthly_reviews` (FR-11)

| 항목 | 내용 |
|---|---|
| 컬럼 | `user_id`(FK CASCADE) · `month`(KST `YYYY-MM`) · `asset_type AssetType NOT NULL DEFAULT crypto` · `payload jsonb`(화면 모양 스냅샷, 숫자는 문자열) · `generated_at` |
| 유니크 | `(user_id, asset_type, month DESC)` — 자산군마다 한 달 한 행. 동시 생성은 제약이 막는다 |
| 조회 | 조건은 `(user_id, month)` 뿐이라 JSON 허용 목록 조건(쿼리 조건 아님)을 지킨다 |
| 마이그레이션 | `20260927120000_coach_monthly_reviews`(슬라이스 6), `asset_type` 은 `20261026120000_monthly_review_asset_type`(F011 7f · `SRV-REQ-040` FR-48) |

### 실현 변동성 — `forecast.realized_vol` (FR-8)

| 항목 | 내용 |
|---|---|
| 표 | `forecast.realized_vol`(종목 · 일 · EWMA · GARCH · QLIKE 채점 · 게이트) |
| 뷰 | `forecast.v_realized_vol`(종목별 최신 1행) — Python 이 쓰고 서버가 뷰로 읽는다 |
| CHECK | `annualized` null ⇔ `blocked_reason` 있음 · `annualized > 0` · `method` 값 |
| 마이그레이션 | `20260924170000_forecast_realized_vol`(슬라이스 2, `FC-REQ-006`) |

### 롤백

추가만 했다.

| 슬라이스 | 롤백 |
|---|---|
| F010 슬라이스 5 | `ALTER TABLE user_investment_profiles DROP COLUMN investable_capital;` — 적은 투자금만 잃는다. 목표 비중은 코인 평가금 합 기준으로 돌아간다 |
| 슬라이스 6 | `DROP TABLE monthly_reviews;` · `ALTER TABLE trade_plans DROP COLUMN checklist;` — 복기를 지우면 다음 배치 · 조회가 지난달 것을 다시 만들지만 그 사이 고친 태그가 반영된 숫자가 된다(스냅샷의 뜻을 잃는다) |
| 슬라이스 2 | `DROP VIEW forecast.v_realized_vol; DROP TABLE forecast.realized_vol;` |
| 슬라이스 1 | `DROP TABLE decision_outcomes; DROP TABLE trade_plans;` + 프로필 6컬럼 `DROP COLUMN`(마이그레이션 머리 주석) |

- 원장 3종(`portfolio_transactions` · `portfolio_holdings` · `price_history`) 행은 건드리지 않는다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. FR 상태 열("완료")을 Changelog 로 옮겼다
  - 구현: FR 표를 주제별 소제목으로 다시 묶었다. FR-11 은 2026-10-26 개정 값(`asset_type` 포함 유니크)을 지금 정의로 적었다
  - 상태(옛 열): FR-1 · 2 · 3 · 4 · 5 · 6 · 7 완료(슬라이스 1, `20260924150000_coach_trade_plan_risk_budget`, `decision_outcomes` 쓰기는 슬라이스 4) · FR-8 완료(슬라이스 2) · FR-9 완료(F010 슬라이스 5) · FR-11 · FR-12 완료(슬라이스 6)
  - 옛 FR-11 개정 표기: 2026-10-26 `asset_type AssetType NOT NULL DEFAULT crypto` 추가 · UNIQUE `(user_id, asset_type, month DESC)` — 개정 전은 UNIQUE `(user_id, month DESC)` — 한 달 한 행
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — 월간 복기 저장 — 오류 코드(P2002) 잡기 대신 ON CONFLICT 뒤 읽기(`07aa8f07`). 파일 1개(경로 이동 내용 무변경 0 · 수정 1 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-10-26**: F011 7f FR-11 개정 — `monthly_reviews.asset_type`(기본 `crypto` — 기존 행 의미 그대로) · 유니크 교체(`20261026120000_monthly_review_asset_type`, 롤백 SQL 은 마이그레이션 머리). 로컬 `migrate deploy` 뒤 이 테이블 diff 0
- **2026-10-26**: F011 슬라이스 7d 후속(`SRV-REQ-040` FR-47) — **DDL 없음.** `decision_outcomes` 를 자산군으로 가를 때 열을 더하지 않고 청산 거래(`closing_transaction_id` → `portfolio_transactions.asset_type`)로 거른다 — 거래가 이미 자산군을 갖는다. 행 ≤ 5,000/사용자라 조인 비용은 작다(인덱스 `(user_id, closed_at DESC)` 그대로)
- **2026-09-29**: F010 슬라이스 5 FR-9 — `investable_capital`(`20260929120000_profile_investable_capital`, 추가만 · CHECK > 0). 로컬 `migrate deploy` 적용
- **2026-09-27**: 슬라이스 6 FR-11 · 12 — `monthly_reviews` · `trade_plans.checklist`. 목적이 둘이라 마이그레이션도 둘(`20260927120000` · `20260927120100`). 로컬 `migrate deploy` 뒤 스키마 diff 0
- **2026-09-24**: 슬라이스 2 FR-8 — `forecast.realized_vol` · `v_realized_vol`(`20260924170000_forecast_realized_vol`, `FC-REQ-006`)
- **2026-09-24**: 신설 · 슬라이스 1 FR-1~7 구현(`20260924150000_coach_trade_plan_risk_budget`). 근거 `reports/checklists/DB-REQ-031.md`
