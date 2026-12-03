---
id: FE-REQ-223
split_from: FE-REQ-060
feature: F012 · F013 · F014
area: frontend
kind: UI
title: 돈 관리 > 목록 행 UI 정의
priority: high
labels: [UI 정의, 돈 관리]
created: 2026-11-04
revised: 2026-12-03
---

## Summary

저축 목표 행과 지출 행의 공통 UI를 정의한다.

왼쪽 아이콘 판, 가운데 이름과 보조 글, 오른쪽 금액을 한 행에 놓는다.

---

## Layout Explanation

### 행

| Property | Value |
|---|---|
| Min Height | 저축 목표 56px |
| Padding | 8px |
| Radius | 8px |
| 아이콘 판 | 40px, 곡률 12 |
| 이름 | 13 / 20 600 |
| 보조 | 12 / 16 500 |
| 금액 | 13 / 20 600, 오른쪽 정렬, 같은 폭 숫자 |
| 호버 · 고름 | `desk.line` 면 |
| 누름 | 0.99 배율. 줄인 모션에서는 없다 |

---

### 저축 목표 행

| 요소 | 값 |
|---|---|
| 아이콘 판 | 초록 10% 면, 템플릿 아이콘 |
| 진척 막대 | 높이 4px, 최대 240px, 초록 |
| 보조 | `{템플릿} · {도달 구간}`, 다 모으면 `목표 금액에 닿았어요` |
| 오른쪽 | 모은 돈, 아래 `{목표} 중 {n}%` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
