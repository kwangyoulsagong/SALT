---
id: SRV-REQ-190
split_from: SRV-REQ-044
area: server
kind: ARCH
title: "플랫폼 > 이벤트 구독 > 중복 처리 · 데드레터 구조 정의"
labels: [구조 정의, 플랫폼]
priority: high
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

서비스가 이벤트를 받아 처리하는 구조를 정의한다.

같은 이벤트가 두 번 와도 결과는 한 번분이고, 계속 실패하는 이벤트는 데드레터로 보낸다.

---

## Requirements

### 중복 처리

- 구독자는 `processed_event(event_id)` 로 이미 처리한 이벤트를 건너뛴다.
- 같은 이벤트를 다시 보내도 결과가 같다.

### 재시도와 데드레터

| 항목 | 내용 |
|---|---|
| 교환기 | `salt.events` (topic), 데드레터 `salt.events.dlx` |
| 큐 | `<구독 서비스>.<이벤트 이름>` |
| 재시도 | 3번. 처음 200ms, 두 배씩 |
| 3번 실패 | 다시 큐에 넣지 않고 `<queue>.dlq` |
| 지표 | `salt.events.dead_letters{queue}`, `salt.outbox.dead{service}` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2, FR-8 (SRV-REQ-044 에서 나눔)
- **2026-11-05**: 첫 서비스 간 구독(content)
- **2026-11-03**: 구현
