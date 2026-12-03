---
id: SRV-REQ-219
split_from: SRV-REQ-051
feature: F016
area: server
kind: FUNC
title: "투자 > 국내 종목 > 오늘 소식 · 장중 수급 조회 API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

국내 종목의 오늘 소식과 장중 프로그램 매매 API를 정의한다.

저장된 값만 읽으며, 오늘 소식이 없으면 최근 7일 소식을 준다.

---

## API Specs

### GET /api/market/kr/{code}/news

#### Response — 200

| 필드 | 설명 |
|---|---|
| `code`, `date` | 종목, 오늘(한국) |
| `scope` | `today` 또는 `recent`(7일) |
| `collectedAt` | 마지막 수집 시각 |
| `items[]` | `id`, `kind`, `provider`, `title`, `publishedAt`, `related[]`(이름, 등락률), `tag`. 최대 30 |

### GET /api/market/kr/{code}/flows/intraday

#### Response — 200

| 필드 | 설명 |
|---|---|
| `code`, `date` | 종목, 날짜 |
| `program` | `at`, `netQuantity`(문자열), `netValue`, `buyValue`, `sellValue`(원), `collectedAt`. 오늘 값이 없으면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 404 | 코드 형식 오류, 없는 종목 |

---

## API Integration

### 1. Empty / Error

| 상황 | 결과 |
|---|---|
| 장 전, 휴장, 수집 전 | `program: null`. 0으로 채우지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-051` 첫 파일의 대응 줄 참고
