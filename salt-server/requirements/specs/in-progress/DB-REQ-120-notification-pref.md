---
id: DB-REQ-120
split_from: DB-REQ-040
feature: F015
area: db
kind: SCHEMA
title: "알림 > 도메인별 알림 설정 스키마 정의"
priority: high
labels: [스키마 정의, 알림]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

도메인별 알림 켬과 끔을 저장하는 `notification.notification_pref` 를 정의한다.

행이 없으면 꺼진 것이다.

---

## Data Definition

### notification_pref

| 컬럼 | 타입 |
|---|---|
| `user_id` | varchar(128) |
| `domain` | `invest`, `savings`, `household` |
| `enabled` | boolean |
| `updated_at` | timestamptz |

| 제약 |
|---|
| PK `(user_id, domain)` |
| `domain` CHECK |

- 이벤트를 받을 때 읽는 쪽이 알림 서비스라 `identity` 가 아니라 `notification` 스키마에 둔다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 이 파일
