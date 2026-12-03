---
id: DB-REQ-046
feature: F019
area: database
kind: SCHEMA
title: "알림 > 웹 푸시 기기 · 보낸 표시 스키마 정의"
priority: high
labels: [스키마 정의, 알림]
created: 2026-11-21
revised: 2026-12-03
status: done
source: "`SRV-REQ-062` 짝 — F019 순서 4"
---

## Summary

웹 푸시를 받을 기기 표 `notification.push_subscription` 과 알림의 보낸 표시 `notification.pushed_at` 을 정의한다. 주인은 Kotlin `notification`(Flyway `V3__push_subscription.sql`)이다.

다른 스키마 조인은 0이다.

## Data Definition

### push_subscription (FR-1)

표 주석 `record: 알림 받을 기기`.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `endpoint` | PK varchar(1024) | 기기 주소 |
| `user_id` | | 사용자(인덱스) |
| `p256dh` · `auth` | | 푸시 암호 키 |
| `created_at` · `last_seen_at` | | 등록 · 마지막으로 본 시각 |

### notification.pushed_at (FR-2)

| 항목 | 내용 |
|---|---|
| 컬럼 | `pushed_at timestamptz` |
| 기존 행 | 이 판 전 행은 `pushed_at = created_at` — 배포하자마자 지난 알림이 울리지 않게 |
| 인덱스 | 부분 인덱스 `(created_at) WHERE pushed_at IS NULL` |

### 되돌리기 (FR-3)

파일 머리에 둔다.

```sql
DROP TABLE push_subscription; ALTER TABLE notification DROP COLUMN pushed_at;
```

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
- **2026-11-21**: 신규 · **done**(`feat/f019-s4-web-push`) — 로컬 운영 DB 적용(Flyway v3) · 테스트컨테이너 `./gradlew check` 통과. 루트 `F019-s4-web-push-slice.md`
