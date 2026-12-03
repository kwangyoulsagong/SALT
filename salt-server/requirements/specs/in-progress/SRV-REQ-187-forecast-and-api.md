---
id: SRV-REQ-187
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "시장 > 국내 주식 > 전망 읽기 · API 접근 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

국내 주식 전망을 읽는 방식과 국내 시세 API 를 누가 부를 수 있는지 정의한다.

시세는 로그인 사용자와 게스트가 같이 읽고, 전망은 소유자만 읽는다.

---

## Feature Description

### 전망 읽기

| 항목 | 동작 |
|---|---|
| 키 | `KRW-X` 와 `X` 를 함께 묻고 찾은 행으로 자산군을 안다 |
| 날짜 | 국내 일봉 시각은 9시간을 더해 거래일로 맞춘다 |
| 사용 | 매수 크기, 리스크 예산, 익절 계획이 국내 변동성과 일봉을 쓴다 |

---

### API 접근

| 항목 | 동작 |
|---|---|
| `/api/market/kr/*` 시세 | 로그인 사용자와 게스트 (ADR-011) |
| `/api/market/kr/schedule` | 공개 일정. 소유자와 KIS 키 확인이 없다 |
| 키 없음 | 503 `KR_STOCK_DISABLED` |
| 기존 코인 응답 | 바뀌지 않는다 |

---

### 하지 않는 것

- 주문, 계좌, 잔고, 체결 통보.
- 미국 주식.
- 실시간 호가 WS 와 호가 이력 저장.
- 동시호가 예상 체결가.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-39 (SRV-REQ-040 에서 나눔)
- **2026-11-10**: 소유자 전용에서 로그인 · 게스트로
- **2026-10-09**: 전망 읽기 국내
