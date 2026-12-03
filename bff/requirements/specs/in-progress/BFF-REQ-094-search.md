---
id: BFF-REQ-094
split_from: BFF-REQ-007
feature: F000
area: bff
kind: FUNC
title: "공통 > 종목 검색 기능 정의"
priority: high
labels: [기능 정의, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 검색의 동작을 정의한다.

`GET /api/app/search?q=삼성&assetType=kr_stock`으로 이름, 로고, 현재가, 관심과 보유 여부를 받는다.

---

## Feature Description

### 요청

| 항목 | 동작 |
|---|---|
| `q` | 30자 이하 |
| `assetType` | `crypto` · `kr_stock` |
| `limit` | 1~30, 기본 20 |
| 대기 | 0.4초, 한 번 다시 시도 |

---

### 결과

| 항목 | 동작 |
|---|---|
| 로그인 | 필요. 게스트는 `isTracked` · `isHeld`가 `null` |
| 가격이 없음 | `null` |
| `tracked` | 추적 개수와 상한 |
| 캐시 | 하지 않는다 |

- 서버 값을 그대로 옮긴다. 검색어는 로그에서 가린다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-70~72 · FR-75 이 파일
- **2026-11-10**: 게스트 `null`(`ADR-011`). 묶음과 업종은 `BFF-REQ-054`
- **2026-10-30**: 구현(`c6f310c5`)
