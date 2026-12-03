---
id: DB-REQ-101
split_from: DB-REQ-022
feature: F006
area: db
kind: FUNC
title: "알림 > 읽음 처리 기능 정의"
priority: critical
labels: [기능 정의, 알림]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

알림 읽음 처리의 범위를 정의한다.

본인 알림만 읽음으로 바꾸고, 안 읽은 수는 목록에 보이는 것과 같다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 읽음 | 본인 알림만 |
| 모두 읽음 | 목록에 보이는 종류 `signal_update` 만 |
| 안 읽은 수 | 목록과 같다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-81~83 이 파일
