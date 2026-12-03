---
id: SRV-REQ-174
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "시장 > 국내 주식 > 개장일 · 장 상태 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

개장일 달력을 만들고 지금 장 상태를 판정하는 동작을 정의한다.

KIS 휴장일 조회, 지난 일봉, 당일 봉 관측, 거래소 공시 표를 차례로 쓴다.

---

## Feature Description

### 달력 원천

| 우선순위 | 원천 | 대상 |
|---|---|---|
| 1 | KIS 휴장일 조회 | 이 키로는 거절된다 |
| 2 | 일봉 역산, 평일 09:10 당일 봉 관측 | 지난날, 오늘 |
| 3 | 거래소 휴장일 공시 표 | 미래 |

- 공시 표 범위 밖은 `calendarKnown: false` 다.
- 지난날 역산과 매일 대조해 다르면 경고하고, 표 끝 31일 전에도 경고한다.

---

### 장 상태

| 항목 | 값 |
|---|---|
| 상태 | `pre_open`, `regular`, `closing_auction`, `after_hours_close`, `after_hours_single`, `closed`, `holiday` |
| 함께 | `lastCloseAt`, `nextOpenAt`, `calendarKnown`, `holidayName` |
| `holidayName` | 평일 휴장일의 공시 이름. 주말, 장날, 표에 없는 휴장은 `null` |

---

### 날마다 다른 장 시간

| 날 | 정규장 |
|---|---|
| 보통 | 09:00 ~ 15:30 |
| 수능일 | 10:00 ~ 16:30, 시세 수집은 17:00 까지 |
| 새해 첫 개장일 | 10:00 개장 |

- 장 상태, 시세 수집 시간, 5분봉 보정, 실시간 집계가 모두 그날 값을 쓴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-14, FR-26 (SRV-REQ-040 에서 나눔)
- **2026-11-21**: 수능일과 새해 첫날 장 시간
- **2026-10-30**: 미래 휴장일(공시 표)과 `holidayName`
