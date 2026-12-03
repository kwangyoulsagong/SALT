---
id: DB-REQ-118
split_from: DB-REQ-039
feature: F014
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
title: "콘텐츠 > 금융 팁 퀴즈 스키마 정의"
priority: medium
labels: [스키마 정의, 콘텐츠]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

팁 퀴즈의 풀이 기록 표를 정의한다.

사용자와 글마다 한 행이고, 처음 맞힌 시각이 모은 카드가 된다.

---

## Data Definition

### quiz_answer

| 컬럼 | 설명 |
|---|---|
| `(user_id, tip_slug)` | 기본키 |
| `attempts` | 시도 수. 1 이상 |
| `first_answered_at`, `last_answered_at` | 처음, 마지막 풀이 |
| `correct_at` | 처음 맞힌 시각. null 이면 아직 못 맞힘 |

- 마지막 풀이는 처음 풀이 이후이고, 맞힌 시각은 그 사이다.
- 카드는 한 번 생기면 지우지 않는다.
- 인덱스: 맞힌 행의 `(user_id, correct_at DESC)`
- 데이터 등급 `record`

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-039 의 Changelog 에 대응표가 있다
