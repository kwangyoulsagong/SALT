---
id: DB-REQ-106
split_from: DB-REQ-036
area: db
kind: ARCH
source: requirements/decisions/ADR-006-server-msa-kotlin.md
title: "플랫폼 > DDL 주인 이전 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

Prisma 가 관리하던 표를 Flyway 로 넘기는 순서를 정의한다.

서비스가 Kotlin 으로 넘어가는 단계에 표의 정의 주인도 함께 넘어간다.

---

## Data Definition

### 순서

| 항목 | 규칙 |
|---|---|
| 시점 | 경로가 Kotlin 으로 넘어가는 단계(S1~S6) |
| 중복 | 한 표가 두 도구의 마이그레이션에 동시에 있지 않다 |
| 시작 파일 | 이전 시점의 Prisma 상태를 `prisma migrate diff` 로 뽑아 서비스별 `V1__baseline.sql` |
| 공통 표 | 아웃박스, 멱등, ShedLock 세 표를 모든 서비스 스키마에 둔다 |
| 스키마 이동 | `ALTER TABLE ... SET SCHEMA` 와 옛 이름 호환 뷰(한 단계 동안). 되돌리기는 역방향 |
| 판정 원장 | 이동 뒤에도 UPDATE 를 막는 트리거가 남고 테스트로 확인한다 |
| 금액 열 | NUMERIC 정밀도 그대로. Kotlin 은 `BigDecimal`. 타입 변경 0 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-036 의 Changelog 에 대응표가 있다
