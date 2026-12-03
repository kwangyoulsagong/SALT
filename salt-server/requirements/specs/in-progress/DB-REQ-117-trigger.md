---
id: DB-REQ-117
split_from: DB-REQ-039
feature: F014
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
title: "콘텐츠 > 제도 값 · 때맞춘 팁 트리거 스키마 정의"
priority: medium
labels: [스키마 정의, 콘텐츠]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

제도 값의 유효 기간과 팁을 띄우는 조건, 닫기, 사용자 신호 표를 정의한다.

같은 값의 유효 기간은 겹치지 않고, 닫은 팁은 다시 뜨지 않는다.

---

## Data Definition

### policy_param

| 항목 | 값 |
|---|---|
| 키 | `(param_key, valid_from)`. 키는 소문자와 `_` |
| 값 | `num_value` 또는 `text_value` 중 하나만 |
| 그 밖 | `unit`, `valid_to`, `source_url`(`https://`), `as_of` |
| 겹침 | 같은 키의 유효 기간이 겹치면 트리거가 거절한다(SQLSTATE 23P01) |

- 트리거는 키마다 잠금을 잡고, 관리자 접속에서도 같은 검사를 한다.
- 값이 바뀌면 `PolicyParamChanged` 이벤트를 아웃박스에 남긴다. 아웃박스, 처리 기록, ShedLock 표는 공통 구성이다(`SRV-REQ-044`).

---

### trigger_rule

| 컬럼 | 설명 |
|---|---|
| `(tip_slug, kind)` | 기본키 |
| `contexts`, `sort_order` | 보일 맥락과 순서 |
| `active` | 원문에서 빠지면 `false` |

- 종류 예: `goal_created:wedding`, `month:11`, `fixed_cost_increased:housing`

---

### tip_dismissal

| 항목 | 값 |
|---|---|
| 키 | `(user_id, tip_slug)`. 두 번 닫아도 한 행 |
| 값 | `dismissed_at` |

---

### user_signal

| 항목 | 값 |
|---|---|
| 키 | `event_id` |
| 값 | `user_id`, `kind`, `occurred_at` |
| 담지 않는 것 | 금액, 목표 이름 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-039 의 Changelog 에 대응표가 있다
