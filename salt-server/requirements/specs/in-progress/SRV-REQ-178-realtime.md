---
id: SRV-REQ-178
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "시장 > 국내 주식 > 실시간 체결 · 스트림 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

KIS 실시간 체결을 받아 현재가에 반영하고 화면으로 흘리는 동작을 정의한다.

구독 자리 41개를 보유, 관심, 시가총액 순으로 쓰고 나머지는 1분 조회로 받는다.

---

## Feature Description

### 구독

| 항목 | 동작 |
|---|---|
| 시간 | 개장일 08:30 ~ 16:00 |
| 자리 | 41개. 넘친 종목(`OPSP0008`)은 빼고 1분 조회 |
| 반영 | 정규장 체결을 1초 안에 현재가에 |

---

### 재접속

| 항목 | 동작 |
|---|---|
| 30초 무응답 | 다시 접속 |
| 3번 실패 | `degraded`. 1분 조회가 이어받는다 |
| 실패 횟수 | 첫 메시지를 받으면 0 |
| 대기 | 1초에서 60초까지 늘린다. 두 번째부터 승인키를 새로 받는다 |

---

### 스트림

- `GET /api/market/kr/stream` 이 `status`, `tick` 이벤트를 보내고 15초마다 하트비트를 보낸다.
- 로그인 사용자와 게스트가 읽는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-12, FR-24, FR-25, FR-93 (SRV-REQ-040 에서 나눔)
- **2026-11-10**: 소유자 제한 해제 (ADR-011)
- **2026-10-07**: 신규
