---
id: FE-REQ-292
split_from: FE-REQ-011
feature: F000
area: fe
kind: FUNC
title: "투자 > 좁은 화면 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

폭이 좁은 화면에서의 투자 화면 동작을 정의한다.

휴대폰은 휴대폰 전용 화면으로 보내고, 그 밖의 768 미만에는 안내를 보여 준다.

---

## Feature Description

| 항목 | 동작 |
|------|------|
| 휴대폰에서 문서 이동 | 대응하는 `/m` 주소로 보낸다 |
| 768 미만 데스크톱 화면 | 안내를 보여 준다 (FE-REQ-043) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-011 에서 나눔
