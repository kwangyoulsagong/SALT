---
id: DB-REQ-073
split_from: DB-REQ-031
feature: F009
area: db
kind: SCHEMA
title: "코치 > 월간 복기 표 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

월간 복기를 저장하는 `monthly_reviews` 표를 정의한다.

사용자와 자산군마다 한 달에 한 행이며, 화면 모양 그대로의 스냅샷을 저장한다.

---

## Data Definition

### monthly_reviews

| 칼럼 | 내용 |
|---|---|
| `user_id` | 사용자 |
| `asset_type` | 기본 `crypto` |
| `month` | 한국 시간 `YYYY-MM` |
| `payload` | jsonb. 화면 모양 그대로, 숫자는 문자열. 조회 조건으로 쓰지 않는다 |
| `generated_at`, `created_at` | 생성 시각 |

- 유일 키: `(user_id, asset_type, month DESC)`. 동시에 만들면 이 키가 막는다.
- 저장은 충돌을 무시하고 넣은 뒤 다시 읽는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `DB-REQ-031` 첫 파일의 대응 줄 참고
