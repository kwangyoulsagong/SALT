---
id: FE-REQ-282
split_from: FE-REQ-010
feature: F000
area: fe
kind: UI
title: "투자 > 뉴스 > 감정 배지 · 종목 칩 · 북마크 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

뉴스 기사에 붙는 감정 배지, 종목 칩, 북마크 표시의 UI를 정의한다.

기사마다 `긍정` · `중립` · `부정` 배지와 종목 칩, `☆`을 두고, 관심 종목 탭 아래에 북마크한 뉴스를 모은다.

---

## Layout Explanation

### 기사 표시

| 요소 | 값 |
|---|---|
| 감정 배지 | `긍정`, `중립`, `부정`. 값이 없으면 그리지 않는다. 상승 · 하락 색을 쓰지 않는다 |
| 종목 칩 | 최대 3개, 더 있으면 `+{n}` |
| 링크 없는 칩 | 시세 목록에 없는 종목 |
| `☆` | 로그인한 사람에게만 |
| 블록 크기 | 배지와 칩을 넣어도 높이가 그대로. 넘치면 한 줄 말줄임 |

---

### 북마크한 뉴스

| 항목 | 값 |
|---|---|
| 위치 | 관심 종목 탭의 표 아래 |
| 제목 | `북마크한 뉴스` |
| 행 | 제목, 출처, 발행 시각, 감정 배지, 종목 칩, `☆` |
| 개수 | 최신순 10건, `더 보기` |
| 불러오는 중 | 뼈대 3줄 |
| 비어 있음 | `북마크한 뉴스가 없어요 · 기사의 ☆ 를 눌러 모으세요` |
| 실패 | 이 블록만 오류 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-38 · FR-80~82 · FR-86 · FR-87 · FR-104
