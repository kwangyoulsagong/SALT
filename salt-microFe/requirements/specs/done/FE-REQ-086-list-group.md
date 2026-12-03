---
id: FE-REQ-086
split_from: FE-REQ-005
title: 디자인 시스템 > ListGroup UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`ListGroup` 의 UI를 정의한다.

흰 면 위에 제목, 개수, 오른쪽 동작이 있는 머리를 두고 아래에 행을 놓는다.

---

## Layout Explanation

### 머리

| Property | Value |
|---|---|
| Min Height | 48px |
| Padding | 12px 20px 8px |
| Gap | 8px |
| 제목 | `t5` bold |
| 개수 | `t6`, `text.tertiary`, 천 단위 표기 |
| 동작 | 오른쪽 끝 |

- 제목, 개수, 동작이 모두 없으면 머리를 그리지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
