---
id: SRV-REQ-111
split_from: SRV-REQ-054
feature: F016
area: backend
kind: API
title: "뉴스 > 국내 시황 본문 API 정의"
priority: medium
labels: [API 정의, 뉴스]
created: 2026-11-09
revised: 2026-12-03
source: "ADR-009 개정"
---

## Summary

국내 시황 제목 한 건의 본문 문단을 주는 API를 정의한다.

그 종목에 걸린 제목만 받고, 공시는 검색하지 않고 못 찾음을 준다.

---

## API Specs

### GET /api/market/kr/:code/news/:serial/body

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | string | O | 6자리 영문 대문자와 숫자 |
| `serial` | string | O | 원천 일련번호. 숫자 8~24자리 |

#### Response — 200

- 코인 본문 응답과 같은 모양이다. 공시는 `status: not_found`.

#### Error

| 코드 | 경우 |
|---|---|
| 404 | 그 종목의 일련번호가 아니거나 형식이 틀렸다 |
| 503 `NEWS_BODY_UNAVAILABLE` | 포털 검색 키가 없다 |
| 503 `KR_STOCK_DISABLED` | KIS 키가 없다 |

---

## API Integration

### 1. 요청 조건

- 로그인하면 누구나 읽는다.

### 2. 검증

- 실데이터: 25건 중 13건을 찾았다. 못 찾은 12건 중 9건은 자동 생성 시황이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5, FR-7 의 국내 경로
