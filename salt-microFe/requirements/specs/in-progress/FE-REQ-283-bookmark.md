---
id: FE-REQ-283
split_from: FE-REQ-010
feature: F000
area: fe
kind: FUNC
title: "투자 > 뉴스 > 북마크 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

뉴스를 북마크하고 푸는 동작을 정의한다.

`☆`을 누르면 바로 바뀌고 관심 종목 탭의 `북마크한 뉴스`에 모인다.

---

## Feature Description

### 조작

| 조작 | 결과 |
|---|---|
| `☆` 누름 | 바로 바꾸고 저장한다 |
| 저장 실패 | 되돌리고 토스트로 알린다 |
| 제목 누름 | 원문을 새 탭으로 연다 |
| 종목 칩 누름 | 종목 상세로 간다 |

- 북마크는 알림 화면과 알림 배지에 나타나지 않는다.
- 감정과 뉴스로 `매수 신호`, `호재` 같은 판단 문구를 만들지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-83~85
