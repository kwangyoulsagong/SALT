---
id: BFF-REQ-055
feature: F018
area: bff
kind: API
title: "공통 > 로그인 없이 보기 > 토큰 전달 기능 정의"
priority: high
labels: [기능 정의, 공통, bff]
created: 2026-11-10
revised: 2026-12-03
source: "`FEATURE-018` · `ADR-011` · 서버 짝 `SRV-REQ-056`"
---

## Summary

로그인하지 않은 사람(게스트)의 토큰을 BFF가 서버로 넘기는 동작을 정의한다.

`Authorization` 헤더, 사람 쿠키, 게스트 쿠키 순서로 토큰을 고른다. 토큰이 맞는지는 서버가 판정한다.

---

## Feature Description

### 토큰 고르기

| 순서 | REST | WebSocket |
|---|---|---|
| 1 | `Authorization` 헤더 | 구독 메시지의 `token`, 없으면 `?token=` |
| 2 | 사람 쿠키 `salt_at` | 같음 |
| 3 | 게스트 쿠키 `salt_gt` | 같음 |

| 상태 | 결과 |
|---|---|
| 다른 사이트에서 온 요청 | 쿠키를 쓰지 않는다 |
| WebSocket의 `Origin`이 허용 목록에 없음 | 쿠키를 쓰지 않는다 |

- 허용 목록은 `WEB_ORIGINS`이고 기본값은 `http://localhost:3100,http://127.0.0.1:3100`이다.

### 게스트 토큰 발급

- `POST /api/auth/guest`를 서버로 넘긴다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 WebSocket 비활성 연결 끊기 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 5 이 파일 · FR-2 · 3 BFF-REQ-087 · FR-4 BFF-REQ-088
- **2026-11-20**: 로컬 셸 포트를 3100으로 변경(`OPS-002`). 동작 변경은 포트뿐
- **2026-11-10**: 초안, 구현, done (`3a450fb7`)
