---
id: FE-REQ-083
split_from: FE-REQ-005
title: 디자인 시스템 > NumberText UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`NumberText` 의 UI를 정의한다.

금액, 수익률, 수량을 자리 폭이 같은 숫자로 보인다.

---

## Layout Explanation

### 숫자

| Property | Value |
|---|---|
| 글자 크기 | `t1`~`t8`, 기본 `t6` |
| 굵기 | regular · medium · semibold(기본) · bold |
| 자간 | `t1` `t2` -0.03em, `t3` `t4` -0.02em |
| 줄바꿈 | 없음 |
| 단위 | 숫자 뒤 2px, 0.8em, medium |

---

### 색

| 톤 | Color |
|---|---|
| up | `special.up` |
| down | `special.down` |
| neutral | `text.primary` |
| muted | `text.tertiary` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
