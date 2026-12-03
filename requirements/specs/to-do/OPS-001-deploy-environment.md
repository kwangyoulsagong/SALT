---
id: OPS-001
title: "운영 > 배포 환경 슬라이스"
priority: high
labels: [슬라이스, 운영]
created: 2026-10-30
source: requirements/decisions/ADR-008-deployment-environment.md
revised: 2026-12-03
---

## Summary

배포 환경 구축의 슬라이스를 정의한다.

같은 OCI 이미지를 관리형 컨테이너에 올리고 한 origin 경로 라우팅, 관리형 Postgres, RabbitMQ, CI/CD, 관측을 갖춘다 (ADR-008).

---

## 범위

### 대상

| 대상 | 내용 |
|---|---|
| 이미지 | zone, BFF, platform, market-ingest, forecast. 비루트, 다단계 빌드, 크기 기록 |
| 로컬 compose | 전체, 또는 셸 + 작업 zone(나머지 스텁) |
| 공급자 | 서울 리전, 관리형 컨테이너, Postgres(PITR), RabbitMQ, 비밀 저장소, CDN, L7 경로 라우팅. 비교표와 월 비용 |
| 인프라 코드 | staging · prod 두 환경, 콘솔 수동 변경 0 |
| 라우팅 | zone 레지스트리에서 경로 규칙을 생성 |
| 세션 라우팅 | `/api/session`, `/api/session/*` 은 셸, 그 밖 `/api/*` 는 BFF. `BFF_INTERNAL_URL`, `WEB_ORIGINS` |
| 정적 파일 | 모든 zone 이 공용 `/_next/static` 을 쓴다. 같은 이름 다른 내용이면 배포 실패, 이전 버전은 한동안 남긴다 |
| DB 이전 | 덤프 · 복원 리허설 1회, 행 수 대조, 판정 원장 불변 트리거 확인 |
| 권한 | Express 계정에 `coach.outbox` 의 `USAGE` · `INSERT` 부여. coach 가 Kotlin 으로 옮기면 지운다 |
| CI/CD | 영향 그래프 빌드, staging 자동, prod 승인, 되돌리기 명령 하나 |
| 비밀 | KIS, DART, LLM, JWKS. 로그 마스킹 |
| 관측 · 경보 | 5xx, 수집 멈춤, 데드레터, 백업 실패, 비용 상한, 게이트 미렌더, 블록 `unavailable`, RUM, 동시 스트림 수, 메시지 행 수 |
| 백업 | 분기 1회 PITR 복원 시간 기록 |
| 이전 기간 | 서버 이전이 끝날 때까지 맥 서버를 BFF 의 `legacy` 대상으로 둔다. 방식은 공급자 선택 뒤 |
| 프로세스 목록 | 로컬 상시 목록(`ops/salt.sh`)을 옮긴다 (OPS-002) |

### 수용 기준

- staging 에서 zone, BFF, platform 이 뜨고 같은 origin 탭 이동 prerender 가 확인된다.
- prod 되돌리기 1회의 시간을 기록한다.
- PITR 복원 리허설 1회를 한다.
- 월 비용을 기록한다.

### 상태

- 문서 단계다. 배포하지 않았고 아무 항목도 검증하지 않았다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FR-1~14 이 파일
- **2026-11-26**: S4a 파일만 걸침
- **2026-11-19**: 관측 항목을 FR-9 로 넘겨받음 (FE-REQ-023 · 025 · 033, BFF-REQ-019 · 022 · 030, SRV-REQ-023 · 027 · 030 · 031, DB-REQ-024)
- **2026-11-06**: FR-14 `coach.outbox` 권한 (MONEY-S2c)
- **2026-11-05**: FR-13 세션 라우팅 (FE-REQ-013 FR-80)
- **2026-11-03**: FR-12 정적 파일 (FE-REQ-054, ADR-005), platform · web-savings 로컬 등록(`8d05a006`)
- **2026-10-30**: 신규 (ADR-008, FE-REQ-052)
