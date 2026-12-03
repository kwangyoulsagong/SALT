---
id: FE-REQ-155
split_from: FE-REQ-037
feature: F006
area: fe
kind: UI
title: "투자 > 시장 요약 > 작은 항목 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

시장 요약의 작은 항목 목록 UI를 정의한다.

대표 종목 오른쪽에 종목과 지수를 3줄씩 열로 쌓고, 넘치면 가로로 민다.

---

## Layout Explanation

### 목록

| Property | Value |
|----------|-------|
| 흐름 | 열 방향, 3줄 |
| 줄 높이 | 56 |
| 간격 | 세로 4, 가로 8 |
| 열 너비 | `minmax(200px, 280px)` |
| 넘침 | 가로 스크롤, 항목 단위로 멈춤, 스크롤바 숨김 |

---

### 항목

| 요소 | 표시 |
|------|------|
| Height | 56 |
| 차트 | 56 x 40 |
| 로고 | 16 |
| 이름 | 12/16 medium |
| 사이 | `md` |
| 태그 | `변동 큼`, 11/16 `neutral700`, 배경 `neutral100`, 좌우 4 |
| 태그 설명 | `전일 대비 변동률이 기준보다 크다` |
| 태그가 붙은 항목 배경 | 오름 `upLight`, 내림 `downLight` |

- 종목을 누르면 종목 상세로 간다.
- 지수 항목은 링크가 아니다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-037 에서 나눔
