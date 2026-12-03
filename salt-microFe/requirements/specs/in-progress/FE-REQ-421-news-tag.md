---
id: FE-REQ-421
split_from: FE-REQ-064
feature: F017
area: frontend
kind: UI
title: "투자 > 소식 행 · 소식 모달 > 측정 태그 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

소식에 붙는 측정 태그의 UI를 정의한다.

소식 행과 `왜 움직였나` 사실 줄에 칩이 붙고, 모달에서 같은 종류의 과거 반응 숫자를 보여 준다.

---

## Layout Explanation

### 칩

| 순서 | 값 |
|---|---|
| 1 | 사건 종류 |
| 2 | `보통 올랐던 소식`, `보통 내렸던 소식`, `반응 엇갈림` |
| 3 | `선반영 +n.n%` |

| 상태 | 표시 |
|---|---|
| 표본 부족 | `같은 종류 n건뿐` |
| 표본 0 | `같은 종류 기록 쌓는 중` |
| 태그 없음 | 칩을 그리지 않음 |

- 오름, 내림 색을 쓰지 않는다.

---

### 모달

| 요소 | 값 |
|---|---|
| 위치 | 본문 위 |
| 제목 | `같은 종류 과거 반응` |
| 표본 | `과거 같은 종류 n건` |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5
