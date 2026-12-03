---
id: SRV-REQ-102
split_from: SRV-REQ-043
area: server
kind: ARCH
title: 플랫폼 > Kotlin 플랫폼 > 공유 커널과 영속 구조 정의
labels: [구조 정의, 플랫폼]
priority: high
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

서비스가 함께 쓰는 값과 DB 접근 방식을 정의한다.

금액, 수량, 도메인 오류는 공유 커널 것을 쓰고, 서비스마다 자기 스키마, 연결 풀, 마이그레이션을 가진다.

---

## Requirements

### 공유 커널

| 이름 | 모양 |
|---|---|
| `Money` | 불변 클래스. 값(`BigDecimal`)과 통화. 값 비교는 `compareTo` |
| `Quantity` | value class |
| `DomainError` | abstract 클래스. `code`, `kind`, `message`, `details` |
| 시계 | `java.time.Clock` 을 그대로 쓴다 |

| `ErrorKind` |
|---|
| `NOT_FOUND`, `CONFLICT`, `INVALID`, `BLOCKED`, `FORBIDDEN`, `UNAUTHENTICATED`, `UNAVAILABLE` |

- HTTP 상태 대응은 Express 서버와 같다. 도메인은 HTTP 상태를 모른다.
- `details` 에 원인 메시지나 내부 값을 넣지 않는다.

### 영속

| 항목 | 요구 |
|---|---|
| 조회 | jOOQ 코드 생성(서비스 스키마별) |
| 마이그레이션 | Flyway, 서비스별 위치(DB-REQ-036) |
| 연결 풀과 트랜잭션 매니저 | 서비스마다 따로 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2·4 이 파일 · FR-3·5 SRV-REQ-102 · FR-6~9 SRV-REQ-103 · FR-10~13 SRV-REQ-104. `ADR-006`, 짝 `BFF-REQ-045` · `DB-REQ-036` · `SRV-REQ-044`
- **2026-11-06**: identity 서비스 추가(S3a). 경로에 `%2F` 가 있으면 Tomcat 이 HTML 400 을 내는 것 확인(JSON 약속과 어긋남, 다음 플랫폼 변경 때)
- **2026-11-03**: 구현 완료. FR-8 의 외부 호출 연결은 `SRV-REQ-049`(S5)로
- **2026-10-30**: 처음 작성
