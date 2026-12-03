---
id: BFF-REQ-116
split_from: BFF-REQ-027
feature: F006
area: bff
kind: FUNC
title: "알림 > 읽음 처리 기능 정의"
priority: critical
labels: [기능 정의, bff, 알림]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

알림의 안 읽은 수와 읽음 처리를 정의한다. 목록은 `BFF-REQ-007`을 따른다.

---

## Feature Description

### 경로

| 항목 | 동작 |
|---|---|
| `GET /api/app/alerts?page=` | 목록, `unreadCount`, `nextPage` |
| `GET /api/app/alerts/unread-count` | `{ unreadCount }` |
| `PATCH /api/app/alerts/:id/read` | 204 |
| `PATCH /api/app/alerts/read-all` | 204 |

- 알림을 만드는 경로는 없다. 남의 알림과 꺼진 도메인은 서버가 무시한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-90~93 이 파일
- **2026-11-18**: 구현(FR-90~93)
