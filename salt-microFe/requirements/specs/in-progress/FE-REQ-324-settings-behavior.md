---
id: FE-REQ-324
split_from: FE-REQ-026
feature: F004
area: fe
kind: FUNC
title: "투자 > AI 코치 > 코치 설정 기능 정의"
priority: critical
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 설정 저장 동작을 정의한다.

바꾼 값만 보내고 저장 뒤 판단과 리포트를 다시 불러온다.

---

## Feature Description

| 항목 | 동작 |
|------|------|
| 범위 | 1~168 시간 정수 |
| 보내는 값 | 바꾼 값만 |
| 저장 뒤 | 종목 판단과 코치 리포트를 다시 불러온다 |
| 실패 | 입력을 그대로 둔다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-026 에서 나눔
