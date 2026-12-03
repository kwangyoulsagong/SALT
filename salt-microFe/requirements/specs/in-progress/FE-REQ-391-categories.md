---
id: FE-REQ-391
split_from: FE-REQ-057
feature: F013
area: frontend
kind: UI
title: "가계부 > 예산 > 내 분류 UI 정의"
priority: high
labels: [UI 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

예산 화면의 `내 분류` 패널을 정의한다.

분류를 만들고 고치고 지운다. 지워도 지난 지출의 분류 이름은 남는다.

---

## Layout Explanation

### 패널

| 요소 | 표시 |
|---|---|
| 설명 | `기본 분류에 없는 칸을 만들어요. 50/30/20 에서는 고른 묶음으로 세요` |
| 줄 | 이름, 묶음, `고치기` · `지우기` |
| 입력 | `분류 이름`, `묶음`(`꼭 필요한 데` · `하고 싶은 데`), `분류 추가` |
| 개수 | `{n} / {상한}개`. 다 차면 추가 비활성 |
| 지우기 안내 | `지워도 그 분류로 적은 지난 지출은 이름 그대로 보여요` |
| 빈 목록 | `아직 만든 분류가 없어요` |
| 같은 이름 | `같은 이름의 분류가 있어요` |
| 지우기 실패 | `지우지 못했어요. 다시 눌러 주세요` |

### 이름이 쓰이는 곳

| 위치 | 표시 |
|---|---|
| 분류 칩, 봉투 목록 | 지우지 않은 내 분류 |
| 지출, 할부, 고정비, 템플릿 줄 | 내 분류 이름 |


## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-057 의 FR-12(2026-11-05 신설)
- **2026-11-05**: F4f 구현(루트 `MONEY-S1f-household-categories-accounts-slice.md`)
