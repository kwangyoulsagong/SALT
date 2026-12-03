---
id: FE-REQ-191
split_from: FE-REQ-047
feature: F000
area: frontend
kind: UI
title: "데스크톱 > 화면 틀 > 뒤로 가기 UI 정의"
priority: high
labels: [UI 정의, 데스크톱]
created: 2026-10-30
revised: 2026-12-03
status: done
---

## Summary

상세 화면 머리의 뒤로 가기 UI를 정의한다.

뒤로 버튼과 이동 경로 한 줄을 상세 머리 첫 줄에 놓는다.

---

## Layout Explanation

### 첫 줄

| Property | Value |
|----------|-------|
| 최소 Height | 36 |
| 사이 | `xs` |

---

### 뒤로 버튼

| Property | Value |
|----------|-------|
| 크기 | 36 x 36 |
| 아이콘 | ChevronLeft 24 |
| Border Radius | 9 |
| 이름과 툴팁 | `뒤로` |
| hover | 옅은 면 |
| focus | 2px `brand.primary`, 안쪽으로 2px |

---

### 이동 경로

| Property | Value |
|----------|-------|
| Typography | 12/16 500 |
| 예 | `투자 › 코인 › 비트코인` |
| 앞 항목 | 2단 글자색 링크 |
| 지금 화면 | 1단 글자색, 길면 말줄임 |
| 구분 | ChevronRight 12 |
| 줄바꿈 | 하지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-047 에서 나눔
