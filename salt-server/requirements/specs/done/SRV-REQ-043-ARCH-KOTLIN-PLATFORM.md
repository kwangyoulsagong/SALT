---
id: SRV-REQ-043
area: server
kind: ARCH
title: 플랫폼 > Kotlin 플랫폼 > 모듈 구조 정의
labels: [구조 정의, 플랫폼]
priority: high
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

Kotlin 서버 `salt-platform` 의 모듈 구성과 경계 검사를 정의한다.

서비스마다 네 층 모듈을 두고 한 프로세스(`app`)로 조립해 띄운다. 층과 서비스 경계를 어기면 빌드가 실패한다.

---

## Requirements

### 버전

| 항목 | 값 |
|---|---|
| 빌드 | Gradle Kotlin DSL, 버전 카탈로그 |
| Kotlin | 2.3.21 |
| Spring Boot | 4.1.2 |
| Spring Modulith | 2.1.2 |
| JDK | 21(툴체인과 Gradle 데몬 모두) |
| 가상 스레드 | 켬 |

### 모듈

| 모듈 | 내용 |
|---|---|
| `shared-kernel` | 공용 값 |
| `support/{web,persistence,messaging}` | 공용 기반 |
| `services/<이름>/{domain,application,infrastructure,api}` | 서비스 |
| `app` | 조립 |

- 서비스: `ping`, `savings`, `household`, `content`, `notification`, `identity`, `portfolio`. `coach` 는 `infrastructure` 만 있다.
- `domain` 은 Spring과 jOOQ에 의존하지 않는다. Gradle 의존으로 막는다.

### 경계 검사

| 검사 | 막는 것 |
|---|---|
| Spring Modulith `verify()` | 다른 서비스 내부 접근 |
| ArchUnit | 도메인이 인프라에 의존, 서비스 간 `internal` 패키지 접근 |
| 확인 | `./gradlew check` 에서 위반 0. 위반 코드를 넣으면 실패한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2·4 이 파일 · FR-3·5 SRV-REQ-043-02 · FR-6~9 SRV-REQ-043-03 · FR-10~13 SRV-REQ-043-04. `ADR-006`, 짝 `BFF-REQ-045` · `DB-REQ-036` · `SRV-REQ-044`
- **2026-11-06**: identity 서비스 추가(S3a). 경로에 `%2F` 가 있으면 Tomcat 이 HTML 400 을 내는 것 확인(JSON 약속과 어긋남, 다음 플랫폼 변경 때)
- **2026-11-03**: 구현 완료. FR-8 의 외부 호출 연결은 `SRV-REQ-049`(S5)로
- **2026-10-30**: 처음 작성
