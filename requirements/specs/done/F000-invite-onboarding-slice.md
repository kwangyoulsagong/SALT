---
id: SLICE-F000-INVITE-ONBOARDING
title: "루트 > 계정 > 초대 코드 가입 슬라이스"
priority: high
labels: [슬라이스, 계정]
created: 2026-09-18
revised: 2026-12-03
---

## Summary

초대 코드로만 계정이 생기는 가입 흐름의 슬라이스를 정의한다.

초대 코드를 확인하고 수락하면 계정과 토큰이 생긴다. `POST /api/auth/register` 는 404 다. 가입 뒤 온보딩은 도메인(모으기, 쓰는 돈, 투자)을 고르고 첫 기록 하나를 남기는 흐름이다(SRV-REQ-048).

---

## 범위

### 초대 코드 규칙

| 항목 | 내용 |
|---|---|
| 사용 횟수 | 한 코드는 한 번만 쓴다. 동시에 쓰면 하나만 성공한다 |
| 만료 | 만료 시각이 지나면 쓸 수 없다 |
| 계정 상한 | 설정값이다 |
| 판정 순서 | 코드 자체(없음, 사용됨, 만료)를 먼저 보고 그다음 상한을 본다 |
| 입력 정리 | 공백과 줄바꿈을 지우고 대문자로 바꾼다 |

### 서버 경로

| 경로 | 인증 | 동작 | 요청 제한 |
|---|---|---|---|
| `GET /api/auth/invite/check?code=` | 없음 | `{ valid, reasonCode }`. 계정 상한은 드러내지 않는다 | 1분 30회 |
| `POST /api/auth/invite/accept` | 없음 | `{ code, email, nickname, password }` 를 받아 201 로 `{ user, accessToken, refreshToken }` 을 준다 | 1분 10회 |
| `POST /api/auth/register` | — | 404 | — |
| `PATCH /api/users/password`, `DELETE /api/users/account` | — | 404 | — |

| 입력 | 조건 |
|---|---|
| `email` | 이메일 형식 |
| `nickname` | 2~50자 |
| `password` | 8자 이상 |

### BFF 경로

| 경로 | 동작 |
|---|---|
| `GET /api/app/onboarding/invite/check?code=` | `{ valid, reasonCode? }`. 서버가 상한 사유를 보내도 `{ valid: true }` 로 바꾼다 |
| `POST /api/app/onboarding/invite` | 201 `{ accessToken, refreshToken, user }`. 거절은 403 `{ reasonCode }` |

- BFF 는 문장을 만들지 않고 `reasonCode` 만 올린다. 문구는 화면이 만든다.

### 화면

| 상태 | 결과 |
|---|---|
| 코드 입력 중 | 유효성을 표시한다. 상한 초과 문구는 없다 |
| 거절 | `not_found`, `used`, `expired` 마다 다른 문구를 보인다 |
| 붙여넣기 | 자동 대문자, 공백 제거 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: `SRV-REQ-008` FR-1~7 · 10~14, `SRV-REQ-009` FR-1~8 · 16, `BFF-REQ-007` FR-60~64, `BFF-REQ-008` FR-9, `FE-REQ-010` FR-20~26 · 64, `SRV-REQ-008` FR-20~25 · 32 관련 범위는 모두 이 파일. 관련 `FEATURE-000`
- **2026-11-06**: 3단계 온보딩(`/api/onboarding/status`, `/api/app/onboarding/status`)을 은퇴시키고 도메인 선택으로 바꿈(`SRV-REQ-048` FR-1, `BFF-REQ-046` FR-6, `FE-REQ-055` FR-4, `FEATURE-015` FR-1)
- **2026-09-18**: 초대 코드 가입 슬라이스 작성. `DB-REQ-001` · `DB-REQ-003` 관련, F000, F001, F003
