---
id: SLICE-MONEY-S3B-IDENTITY-ACCOUNTS
title: 계정 > identity 이전 슬라이스
priority: high
labels: [슬라이스, 계정]
created: 2026-11-12
status: in-progress
revised: 2026-12-03
---

## Summary

사용자와 초대 코드를 Kotlin identity 로 옮기고 토큰 발급자를 바꾸는 슬라이스를 정의한다.

identity 가 RS256 토큰과 JWKS 를 내고, 2026-11-27 0시(KST)까지는 옛 HS256 토큰도 받는다. Express 는 검증만 한다.

---

## 범위

| 항목 | 동작 |
|---|---|
| 이전 | `users`, `invite_codes`, `invite_code_attempts`(Flyway V2, 가져오기, 대조), `signing_key` |
| 토큰 종류 | 키 하나, `aud` 로 구분(salt-api, salt-refresh, salt-guest). Kotlin 과 Express 가 같은 경계 표로 시험 |
| 이중 기간 끝 | `AUTH_LEGACY_HS_UNTIL`, `LEGACY_HS_UNTIL` = 2026-11-26T15:00Z. 그 뒤 HS 는 401 |
| 초대 코드 사용 | 새 id 로 조건부 갱신하고 0행이면 아무것도 쓰지 않는다. FK 는 `DEFERRABLE INITIALLY DEFERRED` |
| Express | 발급, 비밀번호, 초대 코드 코드를 지운다. JWKS 를 못 읽으면 503 |
| 공개 경로 | `Authorization` 을 읽지 않는다 |
| 사용자 FK | Express 표의 `users` FK 를 끊었다. 코치 배치 대상은 거래, 계획, 결과가 있는 사람 |
| 이벤트 | `identity.UserRegistered` 발행만, 구독자 없음 |
| BFF | `/auth`, `/users/profile` 을 platform 으로 보낸다 |

### 남은 작업

| 항목 | 시점 |
|---|---|
| 옛 HS 코드와 `JWT_SECRET`, `JWT_REFRESH_SECRET` 삭제 | 2026-11-27 이후 |

### 제외

- 클라이언트 IP 요청 제한(배포 때)
- 프로필 사진 지우기

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-048 FR-3, 4, 6~9, DB-REQ-040 FR-1, 4~6, DB-REQ-036 B1, B5, BFF-REQ-045 FR-5, SRV-REQ-044, 053, 056, DB-REQ-017, 033, 043 은 이 파일
- **2026-11-12**: 신규, 구현, 마이그레이션 적용(덤프 보관)
- **2026-11-12**: 내보내기와 계정 삭제는 S3c, 분류와 계측은 S3d 로
