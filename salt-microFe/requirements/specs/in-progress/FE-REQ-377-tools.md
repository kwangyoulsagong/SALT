---
id: FE-REQ-377
split_from: FE-REQ-056
feature: F012
area: frontend
kind: UI
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
title: "저축 > 목표 목록 > 저축 도구 UI 정의"
priority: high
labels: [UI 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

목표 목록 오른쪽 저축 도구의 UI를 정의한다.

도구 세 개를 접어 두고, 펼치면 입력이 나온다.

---

## Layout Explanation

### 도구

| 이름 | 펼친 내용 | 조건 |
|---|---|---|
| `나눠 넣기` | 나눠 넣기 입력 | 진행 중 목표가 둘 미만이면 `진행 중 목표가 둘 이상일 때 한 번에 나눠 넣어요` |
| `목표 저울` | 설명과 저울 | 진행 중 목표가 있을 때만 |
| `엽서 보관함` | 달성한 목표 엽서. 머리에 `{n}장` | 항상 |

- 처음에는 모두 접혀 있다.
- 목표가 하나도 없으면 도구를 그리지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 · 10 (FE-REQ-056 에서 나눔)
