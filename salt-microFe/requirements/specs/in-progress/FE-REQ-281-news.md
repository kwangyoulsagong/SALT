---
id: FE-REQ-281
split_from: FE-REQ-010
feature: F000
area: fe
kind: UI
title: "투자 > 미리보기 > 뉴스 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

미리보기의 뉴스 영역 UI를 정의한다.

고른 코인의 최신 기사 한 건을 제목, 요약, 출처와 함께 보여 준다.

---

## Layout Explanation

### 뉴스 행

| 요소 | 값 |
|---|---|
| 제목 | `뉴스` |
| 기사 | 한 건: 제목, 요약 두 줄, `{출처} ・ {n}분 전`, 작은 그림 |
| 그림 없음 | 그림 영역을 두지 않는다 |
| 누르기 | 뉴스 모달을 연다. 모달에 요약, 원문 보기(새 탭), 주요 뉴스 |

---

### 상태

| 상태 | 표시 |
|---|---|
| 불러오는 중 | 높이 100px 뼈대 |
| 없음 · 실패 | `관련 뉴스가 없습니다` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 · FR-40~45
