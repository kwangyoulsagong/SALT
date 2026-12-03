---
id: FE-REQ-315
split_from: FE-REQ-026
feature: F004
area: fe
kind: FUNC
title: "투자 > AI 코치 > 코치 리포트 기능 정의"
priority: critical
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 리포트의 표시 조건을 정의한다.

유의사항이 없으면 리포트를 내지 않고, 일부 실패는 그 구역에만 알린다.

---

## Feature Description

| 항목 | 동작 |
|------|------|
| 유의사항 없음 | 리포트를 불러올 수 없는 상태로 본다 |
| 구역 실패 | 다른 구역은 그대로 |
| 종목 후보 목록 | 보여 주지 않는다 |
| 월간 돌아보기 | 코인과 국내를 한 번에 펼친다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-026 에서 나눔
