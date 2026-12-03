---
id: FE-REQ-412
split_from: FE-REQ-063
feature: F016
area: frontend
kind: UI
title: "투자 > 시장 표 > 왜 칩 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

시장 표 행의 `왜?` 칩 UI를 정의한다.

서버가 고른 행의 종목 이름 옆에 작은 링크를 두고, 누르면 종목 상세의 왜 움직였나 줄로 간다.

---

## Layout Explanation

### 칩

| Property | Value |
|---|---|
| 글자 | `왜?` |
| 크기 | 11px, 줄 높이 16, 여백 1px 6px |
| 모양 | 알약, 1px 옅은 테두리 |
| 색 | 보조 글자색, 굵기 600 |
| 포커스 | 2px 외곽선 |
| 스크린리더 | `{종목} 오늘 등락 나눠 보기` |
| 누름 | 종목 상세의 왜 움직였나 줄 위치로 이동. 행 누름은 함께 일어나지 않는다 |
| 대상 | 서버가 정한 행만 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 이 파일
- **2026-11-17**: 도착 위치를 한 장 패널의 원인 줄로 바꿈(`FE-REQ-064` FR-12)
- **2026-11-09**: 추가
