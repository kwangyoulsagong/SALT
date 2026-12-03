---
id: DB-REQ-082
split_from: DB-REQ-046
feature: F019
area: database
kind: SCHEMA
title: "알림 > 웹 푸시 > 보낸 표시 칼럼 스키마 정의"
priority: high
labels: [스키마 정의, 알림]
created: 2026-11-21
revised: 2026-12-03
status: done
source: "`SRV-REQ-062` 짝 — F019 순서 4"
---

## Summary

알림을 푸시로 보낸 시각을 담는 `notification.pushed_at` 칼럼을 정의한다.

이 칼럼이 생기기 전의 알림은 이미 보낸 것으로 채워 지난 알림이 다시 울리지 않는다.

---

## Data Definition

### notification.pushed_at

| 항목 | 내용 |
|---|---|
| 타입 | `timestamptz` |
| 기존 행 | `pushed_at = created_at`으로 채운다 |
| 인덱스 | `notification_unpushed_idx (created_at) WHERE pushed_at IS NULL` |

### 되돌리기

```sql
DROP TABLE push_subscription; ALTER TABLE notification DROP COLUMN pushed_at;
```

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `DB-REQ-046` 첫 파일의 대응 줄 참고
