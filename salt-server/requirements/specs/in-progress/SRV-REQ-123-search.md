---
id: SRV-REQ-123
split_from: SRV-REQ-008
feature: F000
area: srv
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
title: "투자 > 종목 검색 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목을 심볼과 이름으로 찾는 동작을 정의한다.

결과마다 이미 추적 중인지와 보유 중인지가 붙고, 지금 추적 수와 상한이 함께 온다.

---

## Feature Description

### 검색

| 항목 | 동작 |
|---|---|
| 요청 | `GET /api/investment/search` 의 `q`(30자 이하), `assetType`(`crypto`, `kr_stock`), `limit`(기본 20) |
| 대상 | 코인 활성 종목과 국내 종목 마스터. 미국 주식은 시세가 없어 제외 |
| 일치 | 심볼, 한글명, 영문명 부분 일치 |
| 결과 | `isTracked`, `isHeld`, `tracked { count, limit }` |
| 빈 검색어 | 결과 대신 추적 목록(관심 + 보유) |
| 로그 | 검색어를 남기지 않는다(`q=*`) |

- 계정 없이도 시세를 볼 수 있는 범위는 `ADR-011` 을 따른다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-008 의 Changelog 에 대응표가 있다
