---
id: SRV-REQ-009
feature: F000
area: srv
kind: API
title: "플랫폼 > 초대 가입 API 정의"
priority: high
labels: [API 정의, API 연동, 플랫폼]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

초대 코드 확인과 초대 가입 API를 정의한다.

코드 없이는 계정을 만들지 않는다. Kotlin `identity` 서비스가 맡는다.

---

## API Specs

### GET /api/auth/invite/check

- 코드가 쓸 수 있는지만 확인한다. 계정을 만들지 않는다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | O | 초대 코드 |

#### Response — 200

```json
{ "valid": false, "reasonCode": "used" }
```

| 필드 | 설명 |
|---|---|
| `valid` | 쓸 수 있는지 |
| `reasonCode` | `not_found`, `used`, `expired`. 정원 초과는 알리지 않는다 |

### POST /api/auth/invite/accept

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | O | 초대 코드 |
| `email` | string | O | 이메일 |
| `nickname` | string | O | 닉네임 |
| `password` | string | O | 비밀번호 |

#### Response — 200

- `{ accessToken, refreshToken, user }`

#### Error

| 코드 | 경우 |
|---|---|
| 403 `INVITE_NOT_FOUND` | 없는 코드 |
| 403 `INVITE_ALREADY_USED` | 이미 쓴 코드 |
| 403 `INVITE_EXPIRED` | 만료 |
| 403 `INVITE_QUOTA_EXCEEDED` | 정원 초과 |

---

## API Integration

### 1. 요청 조건

- 시도 횟수를 제한한다.

### 2. Empty / Error

| 경로 | 결과 |
|---|---|
| `POST /api/auth/register` | 404. `invite/accept` 를 쓴다 |
| `PATCH /api/users/password`, `DELETE /api/users/account` | 404 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~6 이 파일. FR-30, 31 SRV-REQ-009-02. FR-9, 10, 11, 32, 33 SRV-REQ-009-03. FR-14, 15, 34, 35 SRV-REQ-009-04. FR-7, 8, 12, 13, 16, 20~23, 36~38 SRV-REQ-009-05
- **2026-11-12**: 초대와 로그인이 Kotlin identity 로 이전
- **2026-11-10**: 게스트 토큰(`ADR-011`)
- **2026-11-09**: 시장 개요에 `moveCard`
- **2026-11-06**: 온보딩 상태 경로 삭제, 알림 경로를 Kotlin 으로
- **2026-11-03**: `/api/goals` 삭제
- **2026-10-30**: 검색 API, 차트 `week`
- **2026-10-28**: 모르는 종목 404, 알림 1종
- **2026-10-27**: 꺼 둔 경로 410
- **2026-09-21**: `ADR-002` 반영
- **2026-09-18**: 초대 경로와 차트 `period`
