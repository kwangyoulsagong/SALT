---
id: FE-REQ-368
split_from: FE-REQ-055
feature: F015
area: frontend
kind: UI
title: 설정 > 홈 카드 UI 정의
priority: high
labels: [UI 정의, 셸]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

설정의 `홈 카드` 묶음 UI를 정의한다.

카드마다 이름, 위아래 버튼, 보이기 스위치를 한 행에 놓는다.

---

## Layout Explanation

### 행

| 항목 | 값 |
|---|---|
| 설명 | `홈에 보일 카드와 순서를 정해요. 하나는 보여야 해요` |
| 행 높이 | 최소 44px |
| 이름 | 13 / 20 600 |
| 버튼 이름 | `위로`, `아래로` |
| 스위치 이름 | `{카드 이름} 홈에 보이기` |
| 저장 실패 | `저장하지 못했어요. 잠시 뒤 다시 바꿔 주세요` |
| 불러오기 실패 | `홈 카드를 불러오지 못해 지금은 바꿀 수 없어요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
