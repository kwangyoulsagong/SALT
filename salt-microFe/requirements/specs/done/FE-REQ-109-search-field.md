---
id: FE-REQ-109
split_from: FE-REQ-005
title: 디자인 시스템 > SearchField UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`SearchField` 의 UI를 정의한다.

돋보기, 입력, 지우기 버튼이 있는 회색 검색 입력이다.

---

## Layout Explanation

### 검색 입력

| Property | Value |
|---|---|
| Height | 44px |
| Radius | 12px |
| Background | `neutral.100` |
| 아이콘 | 18px |
| 자리 표시 | `검색어를 입력하세요` |
| 초점 | 2px `border.focus` |
| 지우기 | 값이 있을 때만. 32px 원, 이름 `검색어 지우기` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
