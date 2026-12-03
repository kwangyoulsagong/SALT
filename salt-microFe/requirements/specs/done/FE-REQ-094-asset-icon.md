---
id: FE-REQ-094
split_from: FE-REQ-005
title: 디자인 시스템 > AssetIcon UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`AssetIcon` 의 UI를 정의한다.

종목 로고를 원 안에 보이고, 로고가 없으면 색 원에 머리글자를 보인다.

---

## Layout Explanation

### 원

| 크기 | 지름 | 머리글자 |
|---|---|---|
| sm | 24px | 10px |
| md (기본) | 32px | 13px |
| lg | 40px | 15px |
| xl | 48px | 17px |

- 머리글자는 흰색 bold 다.
- 대체 배경색은 `brand.primary`, `neutral.600`, `neutral.700`, `infoDark`, `warningDark`, `errorDark` 중 하나다. 흰 글자 대비 4.5 이상이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
