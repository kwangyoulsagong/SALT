---
id: SRV-REQ-179
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "시장 > 국내 주식 > 목록 · 검색 · 관심 종목 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

국내 종목 목록, 검색, 관심 종목의 동작을 정의한다.

저장된 값만 읽어 코인 목록과 같은 정렬과 기간을 제공한다.

---

## Feature Description

### 목록 `GET /api/market/kr/assets`

| 항목 | 값 |
|---|---|
| `sort` | `""`, `all`, `trade_value`, `change`, `price`, `name` |
| `order` | `asc`, `desc` |
| `period` | `""`, `realtime`, `1d`, `7d`, `1m`, `3m`, `6m`, `1y` |
| `codes` | 쉼표로 100개까지. 보유 요약의 이름과 로고 |

- 정렬은 페이지를 자르기 전에 대상 전체에 한다.
- `periodChange` 는 현재가를 1, 5, 21, 63, 126, 250거래일 전 종가로 나눈 값이다. 없으면 `null`.
- `change` 정렬은 `null` 이 마지막이다.

---

### 검색 `GET /api/market/kr/search`

- 마스터 전체에서 코드 앞부분과 이름 일부로 찾아 시가총액 순 20개를 준다.

---

### 관심 종목

| 항목 | 동작 |
|---|---|
| `assetType` | `kr_stock`. 마스터에 있는 코드만, 이름은 마스터 값 |
| 없는 코드 | 404 |
| 중복 | 409 |
| 가격 | 국내 시세 표에서 읽는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-13, FR-30, FR-31, FR-35 (SRV-REQ-040 에서 나눔)
- **2026-11-10**: 소유자 제한 해제
- **2026-10-08**: 정렬, 기간, 관심 종목, `codes`
