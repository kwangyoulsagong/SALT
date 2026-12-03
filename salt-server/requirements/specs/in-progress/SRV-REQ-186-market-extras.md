---
id: SRV-REQ-186
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "시장 > 국내 주식 > 지수 · 투자자 · 호가 · 시간외 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

지수, 투자자 순매수, 호가, 시간외 단일가를 모으고 읽는 동작을 정의한다.

호가만 요청할 때 조회하고 나머지는 저장한 값을 준다.

---

## Feature Description

### 지수 `GET /api/market/kr/indices`

| 항목 | 동작 |
|---|---|
| 대상 | `KIS_SUMMARY_INDICES`, 기본 `0001,1001`. 모르는 코드는 버린다 |
| 수집 | 현재가 회차 뒤. 정규장 매분, 장전과 장후 5분 |
| 응답 | 설정 순서. 못 받은 지수는 빠진다. 3분 넘으면 `stale` |

---

### 투자자 순매수 `GET /api/market/kr/:code/investors`

| 항목 | 동작 |
|---|---|
| 수집 | 평일 18:40, 21:40. 최근 30거래일을 덮어쓴다 |
| 당일 값 | 18:00 뒤에만 저장 |
| 이어 받기 | 이미 받은 종목은 건너뛴다 |
| `days` | 1 ~ 30, 기본 20 |
| 합계 | 서버가 계산. 값이 없으면 `null`. 수량은 문자열 |

---

### 호가 `GET /api/market/kr/:code/orderbook`

| 항목 | 동작 |
|---|---|
| 단계 | 매도와 매수 각 10단계 잔량 |
| 저장 | 하지 않는다. 종목별 10초 캐시 |
| KIS 실패 | 받아 둔 값에 `stale: true`, 없으면 `available: false` |

---

### 시간외 단일가

| 항목 | 동작 |
|---|---|
| 설정 | `KIS_AFTER_HOURS_ENABLED`, 기본 끔. 지금 쓰는 모의 키는 값이 0 이다 |
| 수집 | 16:11 ~ 18:01, 10분마다 |
| 응답 | `quote.afterHours`(`price`, `change`, `changeRate`, `volume`, `at`) |
| 보이는 때 | 마지막 정규장 마감 뒤에 받은 값만. 정규장이 열리면 `null` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-49~52 (SRV-REQ-040 에서 나눔)
- **2026-10-29**: 시간외 수집을 기본 끔
- **2026-10-27**: 호가, 시간외
- **2026-10-26**: 지수, 투자자
