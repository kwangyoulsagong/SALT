---
id: FE-REQ-322
split_from: FE-REQ-026
feature: F004
area: fe
kind: FUNC
title: "투자 > AI 코치 > 판정 근거 기능 정의"
priority: critical
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

판정 근거 화면의 조회 동작을 정의한다.

성적표가 받은 데이터를 그대로 쓴다.

---

## Feature Description

| 항목 | 동작 |
|------|------|
| 주소 | `/coach/signals/[signalType]` |
| 데이터 | 성적표와 같은 조회를 쓴다. 따로 요청하지 않는다 |
| 뒤로 | 코치 리포트의 성적표 위치로 간다 |
| 휴대폰 | 링크 13/20, 최소 높이 44 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-026 에서 나눔
