---
id: FE-REQ-278
split_from: FE-REQ-010
feature: F000
area: fe
kind: UI
title: "투자 > 시세 표 > 미리보기 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

시세 표 오른쪽의 미리보기 UI를 정의한다.

고른 종목의 머리, 원인, 실시간 차트, 시나리오, 오늘 소식을 위에서부터 보여 준다.

---

## Layout Explanation

### 순서

| 순서 | 영역 |
|---|---|
| 1 | 종목 머리 |
| 2 | 원인 · 근거 · 결과 |
| 3 | `실시간 차트 (5분 봉)` |
| 4 | 시나리오와 자세히 보기 |
| 5 | 뉴스 (국내 `오늘 소식`) |

| Property | Value |
|---|---|
| 영역 간격 | 24px 이상의 넓은 간격 |
| Scroll | 미리보기 안에서 스크롤 |

---

### 상태

| 상태 | 표시 |
|---|---|
| 고른 종목 없음 | 내용 없이 폭과 높이는 유지 |
| 차트 없는 자산군 | `이 자산군은 차트를 아직 제공하지 않습니다.` |
| 한 영역 실패 | 그 영역만 오류, 나머지는 보인다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-101
