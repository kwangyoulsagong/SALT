---
id: FE-REQ-093
split_from: FE-REQ-005
title: 디자인 시스템 > AppBar UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`AppBar` 의 UI를 정의한다.

화면 맨 위에 뒤로 버튼이나 로고, 제목, 오른쪽 동작을 둔다.

---

## Layout Explanation

### 머리

| Property | Value |
|---|---|
| Height | 56px |
| Padding | 0 12px |
| Gap | 8px |
| 아래 선 | 1px `border.light` (끌 수 있다) |
| 제목 | `t5` bold, 한 줄 말줄임 |
| 뒤로 버튼 | 아이콘 22px, 이름 `뒤로 가기` |
| 동작 | 오른쪽 끝, 간격 4px |
| 위에 고정 | 선택 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
