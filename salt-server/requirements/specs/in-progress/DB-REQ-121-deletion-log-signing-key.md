---
id: DB-REQ-121
split_from: DB-REQ-040
feature: F015
area: db
kind: SCHEMA
title: "플랫폼 > 계정 삭제 기록과 서명 키 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

계정 삭제 기록 `account_deletion_log` 와 로그인 토큰 서명 키 `signing_key` 를 정의한다.

삭제 기록에는 사람을 가리키는 값이 없고, 키 표에는 공개키만 있다.

---

## Data Definition

### account_deletion_log

| 컬럼 | 타입 |
|---|---|
| `id` | uuid, PK |
| `deleted_at` | timestamptz. 인덱스 |
| `counts` | jsonb 객체. 서비스, 표, 지운 행 수 |

- 사용자 id 와 이메일은 담지 않는다.
- 내보내기 요청 표는 두지 않는다. 파일을 저장하지 않고 응답으로 바로 내려준다.

### signing_key

| 컬럼 | 설명 |
|---|---|
| `kid` | varchar(64), PK. RFC 7638 지문 |
| `public_jwk` | 공개키 |
| `activated_at`, `retired_at` | 쓰는 구간 |

- 개인키는 환경 변수에만 둔다.
- 서버가 켜질 때 지금 키를 등록하고, `retired_at` 전까지 JWKS 에 내놓는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4, FR-5 이 파일
