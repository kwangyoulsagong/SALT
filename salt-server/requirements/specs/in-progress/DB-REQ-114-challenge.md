---
id: DB-REQ-114
split_from: DB-REQ-038
feature: F013
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
title: "가계부 > 챌린지 스키마 정의"
priority: high
labels: [스키마 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

챌린지, 챌린지 날 표시, 아낀 돈 기록 표를 정의한다.

챌린지는 진행 중이거나 끝난 상태만 있고, 실패 상태는 없다.

---

## Data Definition

### challenge

| 컬럼 | 설명 |
|---|---|
| `title` | 1~40자 |
| `starts_on`, `ends_on` | 끝나는 날은 시작 날 이후 |
| `status` | `active`, `ended` |
| `ended_on` | `ended` 일 때만 있다 |

---

### challenge_day

| 항목 | 값 |
|---|---|
| 키 | `(challenge_id, marked_on)` |
| 내용 | 챌린지를 지킨 날. 연속 일수 열 없음 |

---

### challenge_saving

| 컬럼 | 설명 |
|---|---|
| `amount` | 0 초과 |
| `saved_on` | 날짜 |
| `note` | 100자 |
| `goal_id`, `contributed_at` | 목표에 보탠 경우 둘 다 있다. 저축 스키마 외래 키는 없다 |

- 목표에 보태면 저축 적립의 출처는 `saved_by_challenge` 다.

---

### 인덱스

`challenge (user_id, created_at DESC)`, `challenge_day (user_id, marked_on)`, `challenge_saving (challenge_id)`, `challenge_saving (user_id, saved_on)`

- 이야기 카드는 저장하지 않고 기록을 읽어 계산한다. 쿼리 실측은 0.2ms 아래다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-038 의 Changelog 에 대응표가 있다
