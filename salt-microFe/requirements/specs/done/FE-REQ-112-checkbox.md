---
id: FE-REQ-112
split_from: FE-REQ-005
title: 디자인 시스템 > Checkbox UI 정의
priority: high
labels: [UI 정의, 디자인 시스템]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`Checkbox` 의 UI를 정의한다.

여러 개를 고를 때 쓰는 체크 상자다.

---

## Layout Explanation

### 상자

| 항목 | 값 |
|---|---|
| sm / md | 18 / 22px |
| 테두리 | 1.5px `border.default` |
| 곡률 | 4px, `round` 면 원 |
| 켬 · 일부 | `brand.primary` 채움, 흰 체크 또는 가로줄 |
| 라벨 | `t6`, 간격 8px |
| 비활성 | Opacity 40% |
| 키보드 초점 | 2px `border.focus` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
