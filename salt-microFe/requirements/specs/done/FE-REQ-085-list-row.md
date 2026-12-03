---
id: FE-REQ-085
split_from: FE-REQ-005
title: 디자인 시스템 > ListRow UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`ListRow` 의 UI를 정의한다.

왼쪽 아이콘, 가운데 제목과 보조 글, 오른쪽 값 두 줄, 셰브론을 한 행에 놓는다. 누를 수 있으면 버튼이 된다.

---

## Layout Explanation

### 기본(휴대폰) 밀도

| Property | Value |
|---|---|
| Min Height | 56px |
| Padding | 12px 20px |
| Gap | 12px |
| Background | `background.white` |
| 제목 | `t6` medium, `text.primary`, 한 줄 말줄임 |
| 보조 글 | `t7`, `text.tertiary`, 한 줄 말줄임 |
| 오른쪽 위 | `t6` semibold |
| 오른쪽 아래 | `t7` regular, `text.tertiary` |
| 셰브론 | 18px, `neutral.400` |
| 구분선 | 선택. 아래 1px `border.light` |

---

### 데스크톱 밀도 (`density="desk"`)

| Property | Value |
|---|---|
| Min Height | 44px, 보조 글이 있으면 56px |
| Padding | 6px 8px |
| Radius | 8px |
| Background | 없음 |
| 제목 · 오른쪽 값 | 13 / 20 600, `desk.text1` |
| 보조 글 | 12 / 16 500, `desk.text2` |

---

### 상태

| 상태 | 표시 |
|---|---|
| 호버 | `neutral.50` (데스크톱 밀도는 `desk.line`) |
| 누름 | `neutral.100` (데스크톱 밀도는 `desk.line`) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
