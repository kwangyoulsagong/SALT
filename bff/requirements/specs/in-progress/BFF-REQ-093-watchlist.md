---
id: BFF-REQ-093
split_from: BFF-REQ-007
feature: F000
area: bff
kind: FUNC
title: "투자 > 관심 종목 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

관심 종목 목록, 추가, 삭제의 동작을 정의한다.

종목마다 현재가와 등락률, 보유 여부, 값이 오래됐는지를 보여 주고, 추적 개수를 `n / 상한`으로 표시할 값을 준다.

---

## Feature Description

### 현재가

| 상황 | 결과 |
|---|---|
| 서버 값 | 기본으로 쓴다 |
| 서버 값이 비었거나 BFF 값이 더 새로움 | BFF 값 |
| 값이 60초보다 오래됨 | `priceStale: true` |

- 캐시에 값이 없어도 서버를 다시 부르지 않는다.

---

### 목록

| 항목 | 동작 |
|---|---|
| 쪽 | 100개씩 끝까지 읽는다. 최대 10쪽 |
| `tracked` | `{ count, limit }`. 서버 값 그대로, 없으면 `null` |
| `isHeld` | 보유 중인지 |
| 신호 값 | 싣지 않는다 |

---

### 추가와 삭제

| 상황 | 결과 |
|---|---|
| 추적 상한 초과 | 409 `TRACKED_ASSET_LIMIT`과 `trackedCount` · `trackedLimit` |
| 중복, 검증 실패 | 서버 상태 그대로 |
| 삭제 | 목록을 다시 읽는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40~43 · FR-73 · FR-74 이 파일
- **2026-10-30**: `tracked`와 `isHeld`
- **2026-09-18**: 구현
