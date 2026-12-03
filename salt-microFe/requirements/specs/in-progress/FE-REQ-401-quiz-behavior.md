---
id: FE-REQ-401
split_from: FE-REQ-058
feature: F014
area: frontend
kind: FUNC
title: "금융 팁 > 글 > 읽기 전에 맞혀 보기 기능 정의"
priority: medium
labels: [기능 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

문제를 채점하고 카드를 모으는 동작을 정의한다.

보기를 누르면 서버가 채점하고, 로그인한 사람이 맞히면 카드가 모인다.

---

## Feature Description

### 채점

| 항목 | 동작 |
|---|---|
| 보기 누름 | 서버에 보내 채점한다 |
| 결과 | 화면 낭독기에 상태로 알린다 |
| 다시 풀기 | 처음 상태로 돌아간다 |
| 키보드 | `Tab`과 `Enter`로 고를 수 있다 |

---

### 로그인 상태

| 상태 | 결과 |
|---|---|
| 로그인 | 맞히면 카드가 한 번 모인다. 다시 틀려도 남는다 |
| 로그아웃 · 만료된 로그인 | 로그인 화면으로 보내지 않고 채점만 한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 의 채점 동작
