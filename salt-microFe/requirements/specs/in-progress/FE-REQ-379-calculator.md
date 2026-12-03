---
id: FE-REQ-379
split_from: FE-REQ-056
feature: F012
area: frontend
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
title: "저축 > 목표 만들기 > 계산 기능 정의"
priority: high
labels: [기능 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

목표 만들기의 계산과 저장 동작을 정의한다.

계산은 서버가 한다.

---

## Feature Description

### 계산

| 항목 | 동작 |
|---|---|
| 요청 조건 | 목표 금액과, 기한 또는 월 적립. 이자를 켜면 이율도 |
| 요청 시점 | 입력이 멈추고 300ms 뒤 |
| 템플릿 처음 값 | 주소의 `?template=`. 없거나 모르는 값이면 여행 |

### 저장

| 항목 | 동작 |
|---|---|
| 버튼 활성 | 이름이 있고 계산이 성공했을 때 |
| 성공 | 만든 목표의 상세로 이동 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 (FE-REQ-056 에서 나눔)
