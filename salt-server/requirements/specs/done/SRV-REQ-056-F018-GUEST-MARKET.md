---
id: SRV-REQ-056
feature: F018
area: backend
kind: API
title: 플랫폼 > 게스트 토큰 > 발급 API 정의
priority: high
labels: [API 정의, 플랫폼]
created: 2026-11-10
revised: 2026-12-03
source: "`FEATURE-018` · `ADR-011`"
---

## Summary

로그인 없이 시장 데이터를 읽는 게스트 토큰의 발급 API를 정의한다.

계정 서비스(identity)가 사람 정보가 없는 30분 토큰을 내준다. 발급이 꺼져 있으면 403, 10분에 300번을 넘으면 429다.

---

## API Specs

### POST /api/auth/guest

- 게스트 토큰을 발급한다. 인증과 요청 본문은 없다.

```
POST /api/auth/guest
```

#### Response — 200

```json
{ "success": true, "data": { "guestToken": "eyJ…", "expiresIn": 1800 } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `guestToken` | string | RS256 토큰. 받는 쪽(`aud`)이 `salt-guest` 이고 사람 식별자가 없다 |
| `expiresIn` | number | 수명(초) |

#### Error

| 코드 | 경우 |
|---|---|
| 403 `GUEST_DISABLED` | `PUBLIC_MARKET_GUEST` 가 꺼져 있음 |
| 429 `Too Many Requests` | 10분 발급 상한을 넘음 |

---

## API Integration

### 1. 설정

| 항목 | 기본값 |
|---|---|
| `PUBLIC_MARKET_GUEST` | 켬 |
| 수명 | 30분 |
| `GUEST_ISSUE_PER_WINDOW` | 10분에 300번 |

### 2. 발급 상한

- 요청 주소(`remoteAddr`)마다 센다. 모든 요청이 BFF를 거치므로 지금은 사실상 서버 전체 상한이다.
- 클라이언트 IP별 상한은 배포(OPS-001) 때 적용한다.

### 3. 검증

| 항목 | 기준 |
|---|---|
| 발급 | 상한 초과, 꺼짐 403, 수명 |
| 사람 경로 | 게스트 토큰은 401 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1·2·8 이 파일 · FR-3~7 SRV-REQ-056-02. `FEATURE-018` · `ADR-011`, 짝 `BFF-REQ-055`
- **2026-11-12**: 게스트 토큰 발급이 identity 서비스(RS256, 받는 쪽 `salt-guest`)로 옮겨감(S3b)
- **2026-11-11**: 판정 전용 목록에 `GetSymbolScenario` 추가(`ADR-003`)
- **2026-11-10**: 처음 작성과 구현(`3013b59f`)
