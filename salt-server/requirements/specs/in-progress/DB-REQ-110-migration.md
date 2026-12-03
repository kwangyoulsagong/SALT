---
id: DB-REQ-110
split_from: DB-REQ-037
feature: F012
area: db
kind: SCHEMA
title: 저축 > 저축 목표 > 데이터 이전 스키마 정의
priority: high
labels: [스키마 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
---

## Summary

옛 `public` 목표와 적립을 `savings` 스키마로 옮기고 되돌리는 방법을 정의한다.

관리자 SQL로 복사하고 행 수와 적립 합을 대조한 뒤 옛 표를 지운다.

---

## Data Definition

### 이전

| 항목 | 내용 |
|---|---|
| 가져오기 | `salt-platform/db/savings-import.sql`. INSERT 만 하고 다시 돌려도 같다. 행 수나 적립 합이 어긋나면 롤백 |
| 되돌리기 | `savings-import-rollback.sql`. 새 서비스 기록이 생겼으면 멈춘다 |
| 옛 표 삭제 | `20261103120000_drop_legacy_goals` 로 `public.goals`, `saving_transactions` 삭제 |
| 덤프 | `~/salt-backups/2026-11-03-public-goals-before-drop.dump`(복원 확인) |
| 확인 | 로컬 운영 DB 목표 1 → 1. 창업, 창작 분류는 `legacy_category` 로 복원 |

### 마이그레이션 위치

- `services/savings/infrastructure/src/main/resources/db/migration/savings/`
- 모든 서비스 스키마가 같은 모양으로 두는 `outbox`, `processed_event`, `shedlock` 표가 V1 에 함께 있다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2 DB-REQ-107 · FR-3 DB-REQ-108 · FR-5·6·7 DB-REQ-109 · FR-4·8·9 범위 밖(DB-REQ-109) · FR-10 각 표 파일 · FR-11 DB-REQ-110. `FEATURE-012`, 짝 `SRV-REQ-045` · `FC-REQ-024`
- **2026-11-18**: 예측 내보내기 뷰 추가, 채점 사본 표(FR-4)는 만들지 않기로 함
- **2026-11-12**: 계정 삭제용 트리거 예외(V4)
- **2026-11-04**: 적립 출처 `source_ref`(V3)
- **2026-11-03**: 첫 구현(V1, V2), 도장과 엽서 표는 만들지 않기로 함, 옛 표 삭제
- **2026-10-30**: 처음 작성
