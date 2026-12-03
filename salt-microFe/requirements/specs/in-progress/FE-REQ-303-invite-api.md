---
id: FE-REQ-303
split_from: FE-REQ-012
feature: F000
area: fe
kind: API
title: "공통 > 초대 코드 API 정의"
priority: high
labels: [API 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

초대 코드 확인과 가입의 API를 정의한다.

초대 코드 화면에서 쓴다.

---

## API Specs

### 초대 코드 확인

- 코드를 쓸 수 있는지 확인한다.

`GET /api/app/onboarding/invite/check?code=`

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | O | 공백을 없애고 대문자로 바꾼 코드 |

#### Response — 200

```json
{ "valid": false, "reasonCode": "expired" }
```

| 필드 | 설명 |
|---|---|
| `valid` | 사용할 수 있는지 |
| `reasonCode` | `not_found`, `used`, `expired` |

---

### 초대 코드로 가입

`POST /api/app/onboarding/invite`

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | O | 초대 코드 |
| `email` | string | O | 이메일 |
| `nickname` | string | O | 닉네임 |
| `password` | string | O | 비밀번호 |

#### Response — 200

```json
{ "accessToken": "…", "refreshToken": "…", "user": { "id": "…", "email": "…", "nickname": "…", "profileImageUrl": null } }
```

#### Error

| 코드 (`reasonCode`) | 경우 |
|---|---|
| `INVITE_NOT_FOUND` | 코드가 없음 |
| `INVITE_ALREADY_USED` | 이미 사용됨 |
| `INVITE_EXPIRED` | 만료됨 |
| `INVITE_QUOTA_EXCEEDED` | 가입 인원이 가득 참 |
| `AUTH_EMAIL_TAKEN` | 이미 가입된 이메일 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-34, FR-35
- **2026-11-06**: 3단계 온보딩 상태 조회를 없앰(`FE-REQ-055`)
