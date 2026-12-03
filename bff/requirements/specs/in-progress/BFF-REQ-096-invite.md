---
id: BFF-REQ-096
split_from: BFF-REQ-007
feature: F000
area: bff
kind: FUNC
title: "공통 > 로그인 · 초대 기능 정의"
priority: high
labels: [기능 정의, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

초대 코드 확인과 가입, 서버로 바로 넘기는 인증 경로의 동작을 정의한다.

계정은 초대 코드로만 만든다.

---

## Feature Description

### 초대

| 항목 | 동작 |
|---|---|
| `GET /api/app/onboarding/invite/check?code=` | 로그인 없이. 1분에 30번까지 |
| `POST /api/app/onboarding/invite` | `code` · `email` · `nickname` · `password`. 1분에 10번까지. 201 |
| 가입 거절 | 403과 `{ reasonCode }` |
| 항목 누락 | 400 |

---

### 서버로 넘기는 인증

| 구분 | 경로 |
|---|---|
| 넘긴다 | `/api/auth/login` · `/refresh` · `/guest` · `/me` |
| 없다 | 회원 가입, 비밀번호 변경, 계정 삭제를 바로 넘기는 경로 |

- 초대 요청 본문은 로그에 남기지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-60~64 이 파일
- **2026-11-10**: `/api/auth/guest` 추가
- **2026-09-18**: 구현
