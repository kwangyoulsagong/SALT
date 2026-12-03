---
id: DB-REQ-084
split_from: DB-REQ-001
feature: F000
area: db
kind: SCHEMA
title: "정리·편집 > 초대 코드 스키마 정의"
priority: high
labels: [스키마 정의, 정리·편집]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (FR-1, FR-34, FR-41, FR-44), FEATURE-005 (InviteCode), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

초대제 가입에 쓰는 `invite_codes` 표를 정의한다.

코드 하나는 한 번만 쓸 수 있고, 계정을 지워도 발급 기록은 남는다. 표는 Kotlin `identity` 서비스가 가진다.

---

## Data Definition

### identity.invite_codes

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | varchar(64), PK | |
| `code` | varchar(32), 유니크 | 원문은 발급 때 한 번만 보인다 |
| `expires_at` | timestamptz | |
| `used_by_user_id` | varchar(64), 유니크, null | 사용자를 지우면 `null` |
| `used_at` | timestamptz, null | |
| `note` | varchar(200), null | 발급 메모 |
| `created_at` | timestamptz | |

- 인덱스: `(expires_at)`.
- 활성 계정 상한은 DB 제약이 아니라 서비스가 확인한다. 설정 `INVITE_MAX_ACCOUNTS`, 기본 10.
- 실패한 코드 입력은 `invite_code_attempts` 에 코드 앞 4자만 남긴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20~23 (DB-REQ-001 에서 나눔)
- **2026-11-12**: 표를 Kotlin `identity` 로 옮기고 Prisma 표 삭제(`20261112130100_drop_identity_tables`, `DB-REQ-040`)
- **2026-09-18**: 구현(`20260918071852_add_invite_code`)
- **2026-09-21**: 스토리보드 갭 감사 반영, `ADR-002` 로 자산군 근거 변경
- **2026-09-09**: 신규
