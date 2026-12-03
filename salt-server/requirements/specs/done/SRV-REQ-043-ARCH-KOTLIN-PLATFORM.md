---
id: SRV-REQ-043
area: server
kind: ARCH
title: "플랫폼 > S0 Kotlin · Spring Boot 플랫폼 구조 정의(Gradle 멀티모듈 · Modulith · Compose · 규칙 Kotlin 판)"
labels: [스키마 정의, 플랫폼]
priority: high
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

서비스를 옮기기 전에 옮길 곳 `salt-platform/`(Gradle 멀티모듈)을 정의한다. 그 위에 서비스 모듈을 올리고, S0~S2 동안은 한 프로세스(모듈러 모놀리스)로 띄운다.

이 단계에서 기능은 0이다. 빈 서비스 `ping` 하나가 인증 · DB · 이벤트 · 관측을 통과하는 것이 합격선이다.

---

## Data Definition

### 모듈 구성 (FR-1)

| 항목 | 내용 |
|---|---|
| 위치 | `salt-platform/` — Gradle Kotlin DSL · 버전 카탈로그 |
| 버전 | Kotlin 2.2+ · Spring Boot 4.x · JDK 21(가상 스레드 켬) |

### 서비스 모듈 (FR-2)

| 항목 | 내용 |
|---|---|
| 모양 | `services/<name>/{domain,application,infrastructure,api}` |
| `domain` | Spring · jOOQ 의존 0(Gradle 의존으로 강제) |
| 대응 | 지금 DDD 4층(`server-architecture.md` §3)과 1:1 |

### 공유 커널 (FR-3)

`shared-kernel` 에 아래를 둔다.

| 이름 | 모양 |
|---|---|
| `Money` | 불변 일반 클래스. 값 + 통화, `BigDecimal`, 값 비교는 `compareTo` |
| `Quantity` | value class |
| `ErrorKind` | 현재 7값과 같은 HTTP 매핑 |
| `DomainError` | abstract |
| `Clock` 포트 | `java.time.Clock` 그대로(새 인터페이스를 만들지 않았다) |

### 경계 검증 (FR-4)

- Spring Modulith `verify()` + ArchUnit(도메인 → 인프라 금지 · 서비스 간 `internal` 패키지 접근 금지).
- 빌드 실패로 막는다(지금 `layer-check.mjs` 대응).

### 영속 (FR-5)

- jOOQ 코드 생성(서비스 스키마별).
- Flyway 서비스별 위치(`DB-REQ-036`).

### API (FR-6)

- Spring MVC + springdoc-openapi.
- 응답 포맷 · 에러 바디는 지금 Express 와 같은 모양(BFF 무변경이 합격 기준).

### 인증 (FR-7)

- 리소스 서버(JWT 검증).
- S3 전까지는 지금 공용 비밀키(HS) 검증, S3 에서 JWKS 로(`SRV-REQ-048`).

### 스케줄 · 외부 호출 (FR-8)

| 항목 | 내용 |
|---|---|
| 스케줄 | `@Scheduled` + ShedLock(DB 락 — 서비스 스키마마다 `shedlock` 표, 첫 사용처 = 아웃박스 릴레이) |
| 외부 호출 | Resilience4j(재시도 · 서킷 · 레이트 리미터) — 기본값 설정 · 테스트까지 |
| 재시도 기본 | 3회(지수 200ms×2) |
| 서킷 기본 | 창 20 · 실패율 50% |
| `kis` 레이트 리미터 | 2건/초 |
| 인스턴스 연결 | 첫 외부 호출(S5 `market` KIS · 거래소)과 같이 |

### 관측 (FR-9)

- Micrometer + OpenTelemetry(추적 ID 를 BFF 에서 이어받음) · JSON 로그.
- 금액 · 토큰 로그 마스킹은 지금 규칙 그대로.
- 배포 수집처는 `OPS-001`.

### 실행 (FR-10)

| 항목 | 내용 |
|---|---|
| Docker Compose | Postgres · RabbitMQ · platform · bff + Jaeger :16686 |
| BFF 이미지 | `bff/Dockerfile`(REST 만) · :4101 |
| 지금 상시 기동 | launchd `com.salt.server` · BFF 상시는 S7 까지 그대로 |

### 테스트 (FR-11)

- JUnit 5 · Kotest · Testcontainers(Postgres · RabbitMQ).
- CI 명령 하나(`./gradlew check`).

### 하네스 (FR-12)

- `salt-server/.claude/rules/` 에 Kotlin 판 규칙(아키텍처 · 테스트 · 성능 · 보안)을 새 파일로. 각 200줄 이하.
- 루트 `CLAUDE.md` 영역 표에 `salt-platform` 행.

### 종단 통과 (FR-13)

- 빈 서비스 `ping` 이 인증 → DB 읽기 → 아웃박스 이벤트 발행 → 구독 → 추적 ID 연결을 통과한다.

### 계약 영향

- `BFF-REQ-045`(라우팅 스위치) · `DB-REQ-036` · `SRV-REQ-044`

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현(FR-3): Money 는 value class 가 아니다 — value class 는 값 하나만 든다(정정 2026-11-03). `DomainError` 는 sealed 가 아니다 — sealed 하위 타입은 같은 모듈에만 둘 수 있어서
  - 구현(FR-8): 2026-11-03 같은 날 "S0 는 의존까지 · 설정 · 테스트는 첫 외부 호출과 같이"에서 "기본값 설정 · 테스트까지"로 정정
  - 구현(FR-9): 2026-11-03 Compose Jaeger 로 내보내기 실측(BFF → HTTP → 인증 → 아웃박스 발행 → 전송 → 구독 한 추적 span 9)
  - 구현(FR-10): 2026-11-03 BFF 는 호스트에서(:4001 launchd)였다가 같은 날 BFF 이미지(`bff/Dockerfile`, REST 만) · :4101 · + Jaeger :16686 으로 닫음. BFF 이미지는 `OPS-001`
  - 확인(수용 기준): `./gradlew check` 에서 Modulith · ArchUnit 위반 0, 위반 코드 넣으면 실패 — 변이 5회(도메인 Spring import → 컴파일 · application → api 순환 → Gradle · infrastructure 의 `toKrwInteger` → ArchUnit · app → ping 내부 → Modulith · app 안 도메인 패키지 `@Component` → ArchUnit), 사본으로 되돌린 뒤 통과(2026-11-03)
  - 확인(수용 기준): Compose 로 platform + Postgres + RabbitMQ 기동, `ping` 종단 통과 — Express 방식 서명 토큰 · 같은 추적 ID 로 되울림 400ms 이내(2026-11-03). 실측이 실행 jar 의 `kotlin-reflect` 누락을 찾음(수정)
  - 확인(수용 기준): 에러 바디가 Express 와 같은 모양 — 골든 4건(401 셋 · 404) 바이트 일치 + 도메인 오류 순서(details 먼저). Kotlin 규칙 문서 200줄 이하
- **2026-11-26**: S4a 파일만 걸침 — 플랫폼 시험(권한 표본 portfolio.probe → market.probe · 연결 상한 300 → 500). 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-16**: 새 맥 이전(루트 `requirements/specs/done/OPS-002-new-mac-setup-slice.md`) — `compose.yaml`: platform 에 `IDENTITY_SIGNING_KEY` · `JWT_REFRESH_SECRET` · `AUTH_LEGACY_HS_UNTIL` 전달(S3b 뒤 Compose platform 기동 실패) · 호스트 포트 env(`COMPOSE_RABBITMQ_PORT` · `_UI_PORT` · `COMPOSE_PLATFORM_PORT`, 기본값 그대로)
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): 플랫폼에 서비스 하나(identity) — `settings.gradle.kts` · `app/build.gradle.kts` · `application.yml` · 권한 검사 표본 `identity.probe` → `portfolio.probe`(identity 가 Flyway 스키마가 됨) `fc0207cb`
- **2026-11-06**: 서버 S2c 확인 2회차에서 본 플랫폼 전체 동작 — 경로에 인코딩된 `/`(`%2F`)가 있으면 Tomcat 이 Spring 앞에서 **HTML 400** 을 낸다(content · notification 둘 다, FR-6 "늘 JSON" 과 어긋남). BFF 는 id · slug 를 인코딩해 보내지만 `/` 가 든 값을 만들지 않아 화면 영향 0. 고칠 자리: Tomcat 오류 페이지를 JSON 으로(다음 플랫폼 변경 때)
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): 플랫폼 설정 — notification · coach 계정(application.yml · compose · init.sh · roles.sql · .env.example) · 테스트 Postgres 연결 상한 300
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: 조립 `ContentComposition`(네 층 · 트랜잭션 매니저 `contentTx`) · 공개 경로 `salt.auth.public-paths` 에 `/api/content/tips` · `/api/content/tips/*` · `/api/content/policy-params/*`(개인은 `/api/content/me/…`). `PlatformEndToEndTest` 권한 표본 이동. 실행 jar 로컬 운영 기동 확인
- **2026-11-04**: 가계부 S1b — 이 REQ 에 걸린 몫(`a32d349e`): `support/messaging` `ServiceLock.executor` — 서비스 스키마 `shedlock` 표 락(릴레이와 같은 공급자)을 스케줄 작업이 쓴다. 첫 소비처 가계부 반복 워커(FR-8)
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — 이 REQ 에 걸린 몫(`63146ddf`): 플랫폼에 세 번째 도메인 서비스 `household` 조립(`HouseholdComposition` — 빈 이름에 서비스 접두) · `application.yml` 계정 · 테스트 권한 검사 표를 `household.probe` → `content.probe`(household 가 Flyway 스키마가 됨)
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`e83f7f80`): 서비스가 둘이 되며 `ServiceDatabase` · `OutboxWriter` 빈이 타입마다 둘 — `PingComposition` 에 `@Qualifier`. 테스트 컨테이너가 savings 비밀번호를 받는다
- **2026-11-03**: **done** — 수용 기준 4/4 · FR-1~13(FR-8 인스턴스 연결은 첫 외부 호출이 있는 `SRV-REQ-049` S5 로 넘김). 커밋 `fafb6a0d`(플랫폼) · `405e5683`(리뷰 4건 · FR-8 · 9 · 10) · `b308718e`(문서)
- **2026-11-03**: **코드 리뷰(high) 뒤** `405e5683` — 토큰 없는 없는 경로 401 → 404(Express 와 같게, 골든 그대로 통과) · 틀린 메서드 404 · Spring 4xx 가 500 으로 가던 것 · 오류 바디 늘 JSON · 아웃박스 트랜잭션 확인을 "이 서비스 풀"로 · 릴레이 포기(10회 → `dead_at`) · 순서 `seq`. FR-8 · FR-9 · FR-10 같은 날 닫음(위 줄 정정). Postgres 17 로 같은 테스트 통과(jOOQ "older than dialect" 경고는 17 도 같다 — 판과 무관). 테스트 31
- **2026-11-03**: **S0 구현**(`feat/srv-req-043-s0-platform`, 루트 `MONEY-S0-platform-slice.md`) — to-do → in-progress. 확정 조합 Boot 4.1.2 · Kotlin 2.3.21(Boot BOM) · Modulith 2.1.2 · JDK 21(툴체인 자동 받기 · **데몬도 21** — jOOQ 3.21 코드 생성 플러그인 요구) · springdoc 3.2.0 · json-schema-validator 3.0.6(3.0.7+ 는 Jackson 3.2 를 끌어와 Boot 를 덮음). 모듈: `shared-kernel` · `support/{web,persistence,messaging}`(Modulith OPEN) · `services/ping/{domain,application,infrastructure,api}` · `app`(조립 `com.salt.ping.PingComposition` — 패키지로 ping 모듈 안). FR-5 서비스별 풀 · 트랜잭션 매니저(`pingTx`) · Flyway · jOOQ(DDL 스크립트에서 생성, 인덱스 문장은 `[jooq ignore]`). FR-7 HS256 · 시계 오차 0 · 401 문구 셋. FR-9 OTel 브리지 · ECS JSON 로그 · OTLP 내보내기는 주소 있을 때만(`OPS-001`). 테스트 27(커널 9 · 경계 8 · 종단 10). FR-8 Resilience4j 설정은 첫 외부 호출 때
- **2026-10-30**: **FR-12 일부 먼저** — 사용자 "msa rule · kotlin rule 없고": `salt-server/.claude/rules/msa-services.md`(서비스 경계 · 데이터 · 통신 · 스트랭글러) · `kotlin-platform.md`(스택 · 모듈 · Express 규칙 대응 · 테스트 · 보안 · 성능 대응) 신설, 루트 `CLAUDE.md` 서피스 표에 `salt-platform` 행 · `salt-server/CLAUDE.md` 색인. 코드(FR-1~11 · 13)는 그대로 to-do — 규칙은 착수 기준으로 쓰고 S0 에서 실제 구조와 대조해 고친다
- **2026-10-30**: 신규(to-do)
