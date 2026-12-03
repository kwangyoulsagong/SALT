---
id: SRV-REQ-177
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "시장 > 국내 주식 > 현재가 · 상태 표시 값 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

국내 주식 현재가에 저장하는 값과 상태 판정을 정의한다.

빈 값으로 덮어쓰지 않고, 상태 배지와 지연 여부는 서버가 정한다.

---

## Feature Description

### 저장 값

| 항목 | 값 |
|---|---|
| 가격 | 현재가, 상한가, 하한가, 기준가, 시가, 고가, 저가 |
| 종목 | 시가총액(원), PER, PBR, EPS, BPS, 52주 값, 외국인 소진율 |
| 상태 | 상태와 시장 경고 |

- 빈 값은 기존 값을 덮지 않는다. 시가, 고가, 저가의 0 은 `null` 이다.
- 응답 필드는 `openPrice`, `highPrice`, `lowPrice` 다.

---

### 수집

| 항목 | 동작 |
|---|---|
| 회차 | 매분 확인. 정규장은 매분, 장전과 시간외는 5분 |
| 장 밖 | 시세가 한 번도 없는 대상 종목은 받는다. 시간외 단일가 시간은 제외 |

---

### 판정

| 항목 | 동작 |
|---|---|
| 상태 배지, 상하한 도달, 호가 단위 | 서버가 판정한다. 금액은 원 정수 |
| 지연(`stale`) | 시세 시간대에 3분 넘게 지났다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-23, FR-29, FR-36, FR-44(상태) (SRV-REQ-040 에서 나눔)
- **2026-11-06**: 상태 배지 확대 (SRV-REQ-051)
- **2026-10-08**: 시가, 고가, 저가 추가
