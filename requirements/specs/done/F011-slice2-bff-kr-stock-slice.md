---
id: SLICE-F011-2-BFF-KR-STOCK
title: "투자 > 국내 주식 > BFF 계약 · 실시간 중계 슬라이스"
priority: high
labels: [슬라이스, BFF]
created: 2026-10-08
revised: 2026-12-03
---

## Summary

국내 주식 화면 계약과 실시간 중계 슬라이스를 정의한다.

`/api/app/market/kr/*` 의 REST 5경로와, 서버 체결 SSE 를 웹소켓 `price_update` 로 중계하는 계약을 둔다.

---

## 범위

### 동작

| 항목 | 동작 |
|---|---|
| 캐시 | BFF 에 두지 않는다 |
| 중계 | 연결마다 서버 SSE 를 따로 연다 |
| 중계 상한 | 로그인 20, 게스트 20 (`KR_RELAYS_USER` · `KR_RELAYS_GUEST`) |
| 연결당 코드 | 100개. 넘으면 `KR_STREAM_LIMIT` |
| 토큰 | 구독 메시지에 싣고 중계 안에만 둔다. 만료 뒤에는 다시 구독해 잇는다 |
| 업비트 구독 | 국내 코드와 구독 집합을 나눈다 |
| 키 없음 | 503 대신 200 `disabled`. 다시 부르지 않는다 |
| 등락 필드 | 코인 이름을 쓴다 (`changeRate` → `change24h`). 뜻은 전일 대비 |
| 경로 순서 | `/kr` 라우터를 코인 `/:symbol` 앞에 둔다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: BFF-REQ-040 이 파일, 원 기획 FEATURE-011 슬라이스 2
- **2026-11-10**: 중계 상한을 로그인 · 게스트로 나눔 (ADR-011)
- **2026-10-08**: 신규. 관련 SRV-REQ-040, FE-REQ-041
