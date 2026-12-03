---
id: FE-REQ-190
split_from: FE-REQ-047
feature: F000
area: frontend
kind: UI
title: "데스크톱 > 화면 틀 > 탭과 칩 UI 정의"
priority: high
labels: [UI 정의, 데스크톱]
created: 2026-10-30
revised: 2026-12-03
status: done
---

## Summary

데스크톱 화면에서 쓰는 탭과 필터 칩의 UI를 정의한다.

섹션 탭, 상세 알약 탭, 필터 칩, 세그먼트 네 가지를 쓴다.

---

## Layout Explanation

### 섹션 탭

| Property | Value |
|----------|-------|
| Height | 36 |
| Border Radius | 9 |
| Typography | 14/20 600 |
| 선택 | 1단 글자색, 밑줄 없음 |
| 선택 아님 | 2단 글자색 |
| focus | 2px `border.focus`, 안쪽으로 2px |
| 비활성 | `text.disabled`, 투명도 0.5 |

---

### 상세 알약 탭

| Property | Value |
|----------|-------|
| Border Radius | 999 |
| Padding | 8px 12px |
| 선택 | 옅은 면이 선택한 탭으로 미끄러진다 |
| 줄인 모션 | 미끄러짐 없음 |

---

### 필터 칩

| Property | Value |
|----------|-------|
| Height | 28 |
| Border Radius | 7 |
| Padding | 4px 8px |
| Typography | 13/20 600 |
| 켜짐 | 글자 `#1B5FC7`, 면 `rgba(26, 122, 249, 0.09)` |
| 꺼짐 | 2단 글자색, hover 에 옅은 면 |

---

### 차트 기간 칩

| Property | Value |
|----------|-------|
| 크기 | 필터 칩과 같다 |
| 선택 | 옅은 회색 면, 1단 글자색 |

---

### 세그먼트

| Property | Value |
|----------|-------|
| 바깥 | `background.gray`, Padding 2 |
| 항목 | Padding 5px 9px, medium |
| 선택 | 흰 면 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-047 에서 나눔
