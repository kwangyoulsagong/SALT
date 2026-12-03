---
id: BFF-REQ-008
feature: F000
area: bff
kind: API
title: "공통 > 온보딩 > 초대 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

초대 코드 확인과 가입 API를 정의한다.

로그인 없이 초대 코드를 확인하고, 코드를 받아 계정을 만들면 토큰을 돌려준다. 계정은 초대 코드로만 만든다.

---

## API Specs

### GET /api/app/onboarding/invite/check

- 초대 코드를 확인한다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | 예 | 초대 코드 |

#### Response — 200

```json
{ "valid": false, "reasonCode": "INVITE_EXPIRED" }
```

| 필드 | 설명 |
|---|---|
| `valid` | 쓸 수 있는 코드인지 |
| `reasonCode` | 쓸 수 없는 이유 코드. 쓸 수 있으면 없다 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `code`가 없다 |
| 429 | 1분에 30번 초과 |

### POST /api/app/onboarding/invite

- 초대를 수락해 계정을 만든다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | 예 | 초대 코드 |
| `email` | string | 예 | 이메일 |
| `nickname` | string | 예 | 닉네임 |
| `password` | string | 예 | 비밀번호 |

#### Response — 201

```json
{ "accessToken": "...", "refreshToken": "...", "user": {} }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 필수 값이 없다 |
| 서버의 4xx(403 등) | 초대 거절. 본문은 `{ "reasonCode": "..." }`, 코드가 없으면 `INVITE_REJECTED` |
| 429 | 1분에 10번 초과 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요 없다.
- 서버 `GET /auth/invite/check`, `POST /auth/invite/accept`를 부른다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 서버가 정원 초과(`quota`)를 알림 | `{ "valid": true }`. 정원 초과는 화면에 알리지 않는다 |

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 기사 본문 · 그대로 넘기는 경로 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 보유 요약 합계를 서버가 주지 않으면 `null` (BFF-REQ-099 · BFF-REQ-149)
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9 · 10 BFF-REQ-008 · FR-4 · 5 · 15~17 BFF-REQ-097 · FR-6 · 19 · 20 BFF-REQ-098 · FR-7 · 8 BFF-REQ-099 · FR-18 BFF-REQ-100 · FR-1~3 BFF-REQ-101 · FR-12 BFF-REQ-102. FR-11은 BFF-REQ-072, FR-21(목표 진행률)은 저축 API로 바뀜
- **2026-11-12**: 종목 뉴스의 서버 경로를 측정 태그가 붙는 경로로 바꿈
- **2026-11-06**: `GET /api/app/onboarding/status` 은퇴 (`BFF-REQ-046` FR-6)
- **2026-10-30**: 검색, 409 `TRACKED_ASSET_LIMIT`, 차트 `week` 추가
- **2026-10-28**: 알림 계약 구현
- **2026-09-22**: 닫은 경로 410
- **2026-09-21**: 검색, 북마크, 추적 상한 추가. 알림 1종 (`ADR-002`)
- **2026-09-18**: 관심 종목, 뉴스, 보유 요약, 초대 구현
