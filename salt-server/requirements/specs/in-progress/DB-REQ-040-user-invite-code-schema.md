---
id: DB-REQ-040
feature: F015
area: db
kind: SCHEMA
title: "플랫폼 > 사용자와 초대 코드 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

`identity` 스키마의 사용자와 초대 코드 표를 정의한다.

Express 의 사용자와 초대 코드를 `svc_identity` 계정이 쓰는 스키마로 옮긴 표들이다(Flyway V2, `DB-REQ-036`).

---

## Data Definition

### users

| 컬럼 | 타입 |
|---|---|
| `id` | varchar(64), PK |
| `email` | varchar(320), 유일 |
| `nickname` | varchar(64) |
| `password_hash` | varchar(100) |
| `profile_image_url` | varchar(2048), null |
| `total_points`, `user_level` | integer. 기본 0, 1 |
| `created_at`, `updated_at`, `last_login_at` | timestamptz |

### invite_codes

| 컬럼 | 설명 |
|---|---|
| `id`, `code` | `code` 유일 |
| `expires_at` | 만료. 인덱스 있음 |
| `used_by_user_id` | 유일. 사용자가 지워지면 null |
| `used_at`, `note`, `created_at` | |

- `used_by_user_id` 외래 키는 커밋할 때 검사한다.

### invite_code_attempts

| 컬럼 | 설명 |
|---|---|
| `id` | PK |
| `code_prefix` | 앞 8자 |
| `reason_code` | 실패 이유 |
| `client_key`, `created_at` | `created_at` 인덱스 |

### 이동

| 항목 | 내용 |
|---|---|
| 가져오기 | `salt-platform/db/identity-import.sql`. 대조와 되돌리기 SQL 포함 |
| 옛 표 삭제 | Prisma 마이그레이션. identity 에 다 없으면 멈춘다 |
| 확인 | 사용자 5, 코드 6, 시도 6. 두 번 돌려도 같다 |

---

## Changelog

- **2026-12-02**: 스키마 파일에 `KrMinuteDayMark` 모델을 더함 (DB-REQ-049). 사람 행이 아니어서 이 REQ의 분류 대상이 아니다
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일. FR-2, FR-7 DB-REQ-119. FR-3 DB-REQ-120. FR-4, FR-5 DB-REQ-121. FR-6 DB-REQ-122
- **2026-11-13**: S3d. 등급 주석(FR-6)과 `usage_day`(FR-7)
- **2026-11-12**: S3b 사용자와 초대 코드 이동(FR-1, 5), S3c 삭제 기록(FR-4). 옛 public 표 삭제
- **2026-11-06**: S3a 도메인 선택(FR-2), S2c 알림 설정(FR-3). 옛 온보딩 상태 은퇴
- **2026-10-30**: 신규
