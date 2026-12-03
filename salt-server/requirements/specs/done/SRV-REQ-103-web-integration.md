---
id: SRV-REQ-103
split_from: SRV-REQ-043
area: server
kind: ARCH
title: 플랫폼 > Kotlin 플랫폼 > HTTP, 인증, 스케줄, 관측 구조 정의
labels: [구조 정의, 플랫폼]
priority: high
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

플랫폼의 HTTP 응답, 인증, 스케줄 작업, 외부 호출, 관측 기준을 정의한다.

응답과 오류 본문은 Express 서버와 같아 BFF를 고치지 않아도 된다.

---

## Requirements

### HTTP

| 항목 | 요구 |
|---|---|
| 방식 | Spring MVC, springdoc-openapi |
| 응답과 오류 본문 | Express 와 같은 모양(401 3종과 404 골든 바이트 일치) |
| 없는 경로 | 토큰이 없어도 404. 틀린 메서드도 404 |

### 인증

| 항목 | 요구 |
|---|---|
| 방식 | JWT 리소스 서버 |
| 서명 | identity 가 발급하는 RS256. 이중 기간에는 옛 HS 토큰도 받는다(SRV-REQ-048) |

### 스케줄과 외부 호출

| 항목 | 값 |
|---|---|
| 스케줄 | `@Scheduled` 와 ShedLock(서비스 스키마의 `shedlock` 표) |
| 재시도 | 3회, 200ms 에서 2배씩. 조회에만 |
| 서킷 | 창 20, 최소 10회, 실패율 50%, 열림 30초 |
| `kis` 호출 제한 | 1초에 2건, 대기 5초 |

### 관측

| 항목 | 요구 |
|---|---|
| 추적 | Micrometer 와 OpenTelemetry. BFF의 추적 id를 이어받는다 |
| 로그 | ECS JSON. 금액과 토큰은 가린다 |
| 내보내기 | OTLP 주소가 있을 때만(OPS-001) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2·4 이 파일 · FR-3·5 SRV-REQ-102 · FR-6~9 SRV-REQ-103 · FR-10~13 SRV-REQ-104. `ADR-006`, 짝 `BFF-REQ-045` · `DB-REQ-036` · `SRV-REQ-044`
- **2026-11-06**: identity 서비스 추가(S3a). 경로에 `%2F` 가 있으면 Tomcat 이 HTML 400 을 내는 것 확인(JSON 약속과 어긋남, 다음 플랫폼 변경 때)
- **2026-11-03**: 구현 완료. FR-8 의 외부 호출 연결은 `SRV-REQ-049`(S5)로
- **2026-10-30**: 처음 작성
