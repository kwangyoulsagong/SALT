---
id: BFF-REQ-088
split_from: BFF-REQ-055
feature: F018
area: bff
kind: API
title: "공통 > 로그인 없이 보기 > 국내 실시간 연결 상한 기능 정의"
priority: high
labels: [기능 정의, 공통, bff]
created: 2026-11-10
revised: 2026-12-03
source: "`FEATURE-018` · `ADR-011` · 서버 짝 `SRV-REQ-056`"
---

## Summary

국내 주식 실시간 연결의 사람 · 게스트 상한을 정의한다.

사람과 게스트를 따로 세어, 게스트 연결이 가득 차도 사람의 실시간 시세는 그대로 받는다.

---

## Feature Description

### 상한

| 종류 | 동시 연결 | 설정 |
|---|---|---|
| 사람 | 20 | `KR_RELAYS_USER` |
| 게스트 | 20 | `KR_RELAYS_GUEST` |

- 게스트 쿠키로만 인증한 연결이 게스트다. `?token=`으로 연 연결은 사람이다.
- 연결 하나가 구독할 수 있는 종목은 100개다.

### 오류

| 상태 | 결과 |
|---|---|
| 상한 초과 | `KR_STREAM_LIMIT`. 화면은 조회 값을 쓴다 |
| 토큰 없음이나 만료 | `KR_STOCK_AUTH_REQUIRED`. 화면이 새 토큰으로 다시 구독한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 이 파일
- **2026-11-20**: 로컬 셸 포트를 3100으로 변경(`OPS-002`). 동작 변경은 포트뿐
- **2026-11-10**: 초안, 구현, done (`3a450fb7`)
