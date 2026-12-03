---
id: SRV-REQ-010
feature: F000
area: srv
kind: DATA
title: "플랫폼 > 서버 컨텍스트 구성 구조 정의"
priority: high
labels: [구조 정의, 플랫폼]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

Express 서버의 컨텍스트 구성과 계층 규칙을 정의한다.

컨텍스트는 `coach`, `market`, `news`, `portfolio` 이고 각각 네 계층이다. 로그인과 알림은 Kotlin 서비스가 맡는다.

---

## Requirements

### 컨텍스트

| 컨텍스트 | 계층 |
|---|---|
| `coach`, `market`, `news`, `portfolio` | `domain`, `application`, `infrastructure`, `presentation` |

- `domain` 은 `@prisma/client`, `express`, `axios` 를 가져다 쓰지 않는다.
- `infrastructure` 는 저장소 클래스를 밖으로 내놓지 않는다.
- 옮겨도 HTTP 경로는 바꾸지 않는다.

### 컨텍스트 사이 읽기

| 항목 | 요구 |
|---|---|
| 방식 | 상대의 공개 API 를 거치는 어댑터 |
| 이름 | 무엇을 가져오는지를 쓴다. 예: `HoldingProbeAdapter` |
| 보유 읽기 | 다른 컨텍스트가 `PortfolioHolding` 을 직접 읽지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7 이 파일. FR-20~26 SRV-REQ-010-02. FR-30~34 SRV-REQ-010-03. FR-40~42 SRV-REQ-010-04. FR-10~16(증권 계좌 클라이언트)은 대체됨(`SRV-REQ-040`)
- **2026-11-06**: `auth` 와 알림이 Kotlin 으로 옮겨 감
- **2026-11-02**: 뉴스 수집을 launchd 상시 실행(`OPS-002`)
- **2026-10-30**: 서버 시세 잡을 `market_assets` 의 유일한 정기 쓰기로 정정(FR-30, 34)
- **2026-10-29**: 컨텍스트, 410, 스케줄러 구현 확인
- **2026-09-21**: `ADR-002` 반영. 증권 계좌 클라이언트 보류, `HoldingProbeAdapter` 추가
- **2026-09-09**: 신규
