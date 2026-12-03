---
id: DB-REQ-119
split_from: DB-REQ-040
feature: F015
area: db
kind: SCHEMA
title: "플랫폼 > 도메인 선택과 사용 계측 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

홈의 도메인 선택 표 `user_domain_pref` 와 사용 계측 표 `usage_day` 를 정의한다.

사용자마다 선택 한 행, 계측은 하루, 도메인, 종류마다 한 행이다(FEATURE-015).

---

## Data Definition

### user_domain_pref

| 컬럼 | 설명 |
|---|---|
| `user_id` | varchar(128), PK |
| `chosen_domains` | 쉼표 목록. `savings`, `household`, `invest` |
| `chosen_at`, `onboarded_at` | timestamptz |
| `card_order` | 네 카드 `savings`, `household`, `invest`, `tips` 의 순서 |
| `hidden_cards` | 숨긴 카드. 최대 3개 |
| `updated_at` | |

| 제약 |
|---|
| 목록 모양 CHECK |
| `card_order` 와 `hidden_cards` 는 함께 있거나 함께 비어 있다 |
| `onboarded_at` 이 있으면 `chosen_domains` 도 있다 |

### usage_day

| 컬럼 | 타입 |
|---|---|
| `user_hash` | varchar(64). sha256 hex CHECK |
| `on_day` | date, KST. 인덱스 `ix_usage_day_on_day` |
| `shell_domain` | `savings`, `household`, `invest`, `tips` |
| `kind` | `visit`, `card_click` |
| `times` | 1 이상 |

- 기본키는 앞의 네 열이다.
- 금액, 시각, 사용자 id 열은 두지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2, FR-7 이 파일
