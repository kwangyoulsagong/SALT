---
id: FE-REQ-212
split_from: FE-REQ-050
feature: F011
area: frontend
kind: UI
title: "투자 > 시장 요약 띠 > 오늘의 시장 상자 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
---

## Summary

시장 요약 띠 오른쪽 `오늘의 시장` 상자의 UI를 정의한다.

상승, 보합, 하락 종목 수와 얇은 막대를 보여 주고, 그 아래에 코인 탭은 대표 종목 뉴스, 국내 탭은 다가오는 국내 일정을 최대 3줄 보여 준다.

---

## Layout Explanation

### 상자

| Property | Value |
|---|---|
| Height | 100% |
| Padding | 14px 16px |
| Border Radius | `radius.large` |
| Background | `neutral[50]` |

### 머리

| 요소 | 값 |
|---|---|
| 제목 | `오늘의 시장`, 13 / 20 semibold |
| 기준 | `전일 대비`, `fontSizes.sm`, `text.tertiary`, 오른쪽 |

### 종목 수

| Property | Value |
|---|---|
| 배치 | 3열 같은 폭, 위 10px |
| 라벨 | `상승`, `보합`, `하락`, `fontSizes.sm`, `text.tertiary` |
| 수 | `fontSizes.base` / 18 semibold |
| 색 | 상승 `special.up`, 보합 `text.lightGray`, 하락 `special.down` |

#### 막대

| Property | Value |
|---|---|
| Height | 4px, 위 6px, 조각 Gap 2px |
| 조각 폭 | 종목 수에 비례. 0인 조각은 없다 |
| 색 | `special.up`, `neutral[300]`, `special.down` |
| 코인 설명(화면 읽기) | `활성 종목 중 상승 {n}종목, 보합 {n}종목, 하락 {n}종목` |
| 국내 설명(화면 읽기) | `코스피 · 코스닥 종목 중 상승 {n}종목, 보합 {n}종목, 하락 {n}종목` |

### 아래 목록

| Property | Value |
|---|---|
| 위 구분선 | 1px solid `border.light`, 위아래 10px |
| 줄 높이 | 20px |

#### 코인: 뉴스 줄

| 요소 | 값 |
|---|---|
| 제목 | 13px 한 줄 말줄임, 새 창 링크. 설명 `{출처} · 새 창에서 열기` |
| 시각 | 상대 시각, `fontSizes.sm`, `text.tertiary` |

#### 국내: 일정 줄

| 순서 | 요소 | 값 |
|---|---|---|
| 1 | 종류 | 13px 말줄임. 예: `금통위 기준금리 결정`, `수출입동향` |
| 2 | 날짜 | `11.03(화)` (서울) |
| 3 | 남은 날 | `D-3`, 당일은 `오늘`. 바탕 `desk.line`, Border Radius 6px, 12 / 18 |

### 비어 있음

| 상황 | 표시 |
|---|---|
| 일정 0건 | 목록을 숨긴다 |
| 종목 수 없음 | 수와 막대를 숨긴다 |
| 수, 뉴스, 일정 모두 없음 | 상자를 그리지 않는다 |

- `약세장`, `공포` 같은 해석 문구는 붙이지 않는다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4
