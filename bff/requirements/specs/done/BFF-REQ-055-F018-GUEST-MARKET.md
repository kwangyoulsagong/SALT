---
id: BFF-REQ-055
feature: F018
area: bff
kind: API
title: "공통 > 로그인 없이 보기 > 게스트 인증 전달 기능 정의"
priority: high
created: 2026-11-10
revised: 2026-12-03
source: "`FEATURE-018` · `ADR-011` · 서버 짝 `SRV-REQ-056`"
---

## Summary

로그인하지 않은 사람(게스트)이 시세를 볼 수 있게 하는 BFF 동작을 정의한다.

토큰이 맞는지는 서버가 판정한다. BFF는 넘겨주기만 한다.

## Feature Description

### 토큰 고르기 (FR-1)

| 순서 | REST | WebSocket |
|---|---|---|
| 1 | `Authorization` 헤더 | `?token=` |
| 2 | 사람 쿠키 `salt_at` | 같음 |
| 3 | 게스트 쿠키 `salt_gt` | 같음 |

- 같은 origin 판정은 그대로다.

### 시장 API (FR-2 · FR-3)

| 상황 | 결과 |
|---|---|
| 게스트 토큰 발급 | `POST /api/auth/guest`를 서버로 넘긴다 |
| 시장 API | 게스트 토큰이 실리면 지난다. BFF의 확인은 토큰이 있는지만 본다 |
| 여러 값을 모으는 중 사람 전용 값이 401 | 그 값만 `null` |

### 실시간 상한 (FR-4)

- 국내 실시간 연결은 사람 20, 게스트 20으로 따로 센다(`KR_RELAYS_USER`, `KR_RELAYS_GUEST`). 게스트가 꽉 차도 사람은 영향이 없다.
- 넘으면 `KR_STREAM_LIMIT`이고 화면은 조회 값을 쓴다.
- 토큰이 만료되면 `KR_STOCK_AUTH_REQUIRED`를 보내고 화면이 새 토큰으로 다시 구독한다.

### 주석 (FR-5)

- 국내 주식이 소유자 전용이라는 설명은 지웠다.

## Changelog

- 관련 문서: `FEATURE-018` · `ADR-011` · `SRV-REQ-056` · `reports/checklists/BFF-REQ-055.md`
- 구현: `rest/middleware/cookieSession.middleware.ts` · `utils/session-cookie.util.ts` · `websocket/managers/kr-stream.manager.ts` · 커밋 `3a450fb7`
  - FR-2 는 시장 경로에서 `authMiddleware` 를 떼려던 계획을 접었다 — 검사가 헤더 존재뿐이라 필요 없다
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-20**: 로컬 셸 포트 3000 → 3100(주인 `OPS-002`) — 이 REQ 파일에 박힌 3000 만 3100 으로(레지스트리 셸 `devPort` · BFF `WEB_ORIGINS` 기본값 `localhost:3100,127.0.0.1:3100` · 측정 안내 주소 · zone 이름 표 주석). 동작 변경은 포트뿐
- **2026-11-10**: 초안 · 구현 · 실화면 확인 → done
