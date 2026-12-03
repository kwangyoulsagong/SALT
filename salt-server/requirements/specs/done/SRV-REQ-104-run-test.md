---
id: SRV-REQ-104
split_from: SRV-REQ-043
area: server
kind: ARCH
title: 플랫폼 > Kotlin 플랫폼 > 실행과 검증 구조 정의
labels: [구조 정의, 플랫폼]
priority: high
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

플랫폼의 로컬 실행 구성, 테스트, 종단 통과 기준을 정의한다.

Docker Compose 로 DB, 메시지 큐, 플랫폼, BFF, 추적 화면을 함께 띄우고, 빈 서비스 `ping` 이 인증부터 이벤트 구독까지 통과해야 한다.

---

## Requirements

### Compose

| 서비스 | 이미지와 포트(127.0.0.1) |
|---|---|
| `postgres` | `postgres:14-alpine`, 55432 |
| `rabbitmq` | `rabbitmq:4-management-alpine`, 55672 와 관리 15672 |
| `platform` | `salt-platform/Dockerfile`, 4010 |
| `bff` | `bff/Dockerfile`(REST 만), 4101 |
| `jaeger` | `jaegertracing/all-in-one:1.62.0`, 16686 |

- RabbitMQ 와 플랫폼 호스트 포트는 `COMPOSE_RABBITMQ_PORT`, `COMPOSE_RABBITMQ_UI_PORT`, `COMPOSE_PLATFORM_PORT` 로 바꾼다.
- 평소 상시 기동은 launchd `com.salt.server` 와 BFF다.

### 테스트

| 항목 | 값 |
|---|---|
| 도구 | JUnit 5, Kotest, Testcontainers(Postgres, RabbitMQ) |
| 명령 | `./gradlew check` |

### 종단 통과

| 단계 | 기준 |
|---|---|
| `ping` | 인증, DB 읽기, 아웃박스 이벤트 발행, 구독, 추적 id 연결 |
| 실측(2026-11-03) | 400ms 안에 같은 추적 id 로 돌아옴. 한 추적에 span 9개 |

### 규칙 문서

- `salt-server/.claude/rules/` 의 `msa-services.md`, `kotlin-platform.md`. 각 200줄 이하.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2·4 이 파일 · FR-3·5 SRV-REQ-102 · FR-6~9 SRV-REQ-103 · FR-10~13 SRV-REQ-104. `ADR-006`, 짝 `BFF-REQ-045` · `DB-REQ-036` · `SRV-REQ-044`
- **2026-11-06**: identity 서비스 추가(S3a). 경로에 `%2F` 가 있으면 Tomcat 이 HTML 400 을 내는 것 확인(JSON 약속과 어긋남, 다음 플랫폼 변경 때)
- **2026-11-03**: 구현 완료. FR-8 의 외부 호출 연결은 `SRV-REQ-049`(S5)로
- **2026-10-30**: 처음 작성
