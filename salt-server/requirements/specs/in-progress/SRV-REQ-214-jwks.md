---
id: SRV-REQ-214
split_from: SRV-REQ-048
feature: F015
area: server
kind: API
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
title: "계정 > 토큰 발급 · 공개 키 API 정의"
priority: high
labels: [API 정의, API 연동, 계정 · 알림]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

토큰을 확인하는 공개 키 경로와 토큰 규칙을 정의한다.

identity 가 RS256 토큰을 발급하고 모든 서비스가 같은 공개 키로 확인한다.

---

## API Specs

### GET /.well-known/jwks.json

- 토큰을 확인하는 공개 키.

#### Response — 200

- JWKS(JSON). RS256 공개 키.

---

## API Integration

### 1. 요청 조건

- 인증 없이 읽는다.

### 2. 응답 → 화면 매핑

| 토큰 | 구분 |
|---|---|
| 접근, 갱신, 게스트, 삭제 허가 | 같은 키, 다른 `aud` |

### 3. 조회 동작

- identity 가 RS256 으로 발급하고 플랫폼과 Express 가 같은 방식으로 확인한다.
- 옛 HS 토큰은 2026-11-26T15:00Z 까지 함께 받는다. 그 뒤에는 거절한다.
- 가입하면 계정 생성과 같은 트랜잭션에 `identity.UserRegistered` 를 발행한다. 개인 정보는 담지 않고 구독자는 없다. 다른 서비스는 첫 요청에 상태를 만든다.
- 초대 코드 시도 제한: 코드 확인 1분에 30번, 가입 1분에 10번.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 만료한 HS 토큰 | 401 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| Express | `auth`, 사용자 모듈은 지웠다. 토큰 확인만 한다 |

### 6. 검증

- 옛 토큰과 새 토큰이 겹치는 기간에 둘 다 통과한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-048 의 Changelog 에 대응표가 있다
