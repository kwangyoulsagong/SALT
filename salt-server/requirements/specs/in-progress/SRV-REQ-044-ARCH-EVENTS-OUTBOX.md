---
id: SRV-REQ-044
area: server
kind: ARCH
title: "플랫폼 > 이벤트 발행 > 아웃박스 · 릴레이 구조 정의"
labels: [구조 정의, 플랫폼]
priority: high
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

서비스가 이벤트를 발행하는 구조를 정의한다.

업무 데이터와 같은 트랜잭션에 아웃박스 행을 쓰고, 릴레이가 RabbitMQ 로 보낸다. 서비스끼리 직접 부르지 않는다.

---

## Requirements

### 아웃박스

- 발행 서비스는 업무 쓰기와 같은 트랜잭션에 자기 스키마의 `outbox` 행을 쓴다.
- 업무 트랜잭션이 되돌려지면 이벤트도 없다. 트랜잭션 밖 쓰기는 거절한다.

### 릴레이

| 항목 | 내용 |
|---|---|
| 주기 | 500ms (`salt.outbox.relay-interval`) |
| 한 번에 | 100개 |
| 순서 | 쓴 순서(`seq`) |
| 중복 실행 방지 | 서비스마다 ShedLock |
| 보냄 표시 | 브로커 확인(5초 안)을 받은 뒤 `published_at` |
| 브로커 통신 | DB 트랜잭션 밖에서 한다 |
| 실패 | 그 이벤트에서 멈추고 다음 회차에 다시 |
| 포기 | 10번 실패하면 `dead_at` 을 채우고 건너뛴다 |

### 로그

- 로그에는 이벤트 id 와 이름만 남긴다. 본문과 금액은 남기지 않는다.

### Kafka 전환 조건

- 프로젝션 전체를 DB 재조회로 다시 만들 수 없어 이벤트 재생이 필요해질 때 Kafka 로 바꾼다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-5, FR-9 이 파일 · FR-2, FR-8 SRV-REQ-044-02 · FR-3, FR-4 SRV-REQ-044-03 · FR-6, FR-7 SRV-REQ-044-04
- **2026-11-06**: 첫 Express 발행. `coach.outbox` 는 Kotlin 이 만들고 Express 가 쓴다
- **2026-11-03**: S0 구현. Modulith 발행 기록 대신 서비스별 `outbox` 와 직접 릴레이
- **2026-10-30**: 신규
