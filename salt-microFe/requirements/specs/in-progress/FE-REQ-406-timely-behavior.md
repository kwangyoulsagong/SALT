---
id: FE-REQ-406
split_from: FE-REQ-058
feature: F014
area: frontend
kind: FUNC
title: "공통 > 때맞춘 팁 카드 기능 정의"
priority: medium
labels: [기능 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

때맞춘 팁을 불러오고 닫는 동작을 정의한다.

로그인한 사람에게 서버가 고른 팁을 최대 하나 보여 주고, 닫으면 바로 사라진다.

---

## Feature Description

### 불러오기

| 항목 | 동작 |
|---|---|
| 대상 | 로그인한 사람 |
| 개수 | 0개 또는 1개. 서버가 고른다 |
| 다시 불러오기 | 10분 동안은 하지 않는다 |
| 실패 | 다시 시도하지 않고 아무것도 보이지 않는다 |
| 로그아웃 · 없음 | 아무것도 보이지 않는다 |

---

### 닫기

| 항목 | 동작 |
|---|---|
| 누름 | 카드를 바로 없애고 서버에 저장한다 |
| 저장 실패 | 카드가 다시 보인다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 의 동작
