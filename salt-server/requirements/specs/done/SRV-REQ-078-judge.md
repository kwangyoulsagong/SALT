---
id: SRV-REQ-078
split_from: SRV-REQ-011
feature: F000
area: srv
kind: PERF
title: "투자 > 검색 · 추적 · 북마크 판정 성능 정의"
priority: medium
labels: [성능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

검색, 추적 여부, 보유 여부, 북마크 여부를 붙일 때의 성능 조건을 정의한다.

결과가 몇 줄이든 사용자별 판정 조회 횟수는 같고, 검색어는 로그에 남지 않는다.

---

## Requirements

| 항목 | 요구 |
|---|---|
| 조회 횟수 | `isTracked`, `isHeld`, `isBookmarked`, `currentQuantity` 는 요청마다 정해진 횟수만 조회한다. 결과 행 수에 비례하는 쿼리 0 |
| 검색 p95 | 150ms 이하. 넘으면 측정값을 붙여 `pg_trgm` 인덱스를 제안한다 |
| 로그 | 검색어와 북마크 대상은 남기지 않는다. 건수와 지연만 |
| 캐시 | 검색 결과를 캐시하지 않는다 |
| 기록 | 성능을 고친 커밋에는 전후 수치를 남긴다 |

- 실측: 국내 종목을 포함한 검색 11~27ms.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-011 의 Changelog 에 대응표가 있다
