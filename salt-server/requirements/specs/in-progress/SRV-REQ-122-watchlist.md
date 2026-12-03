---
id: SRV-REQ-122
split_from: SRV-REQ-008
feature: F000
area: srv
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md, pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
title: "투자 > 관심 종목 · 추적 상한 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

관심 종목을 담고 빼는 동작과 추적 종목 수 상한을 정의한다.

추적 종목은 관심 종목과 보유 종목(수량 0 초과)을 합친 것이다. 보유하지 않은 관심 종목은 설정한 수(기본 10)까지만 담긴다.

---

## Feature Description

### 담기 · 빼기

| 항목 | 동작 |
|---|---|
| 자산 종류 | `crypto`, `kr_stock`. 국내 종목 코드는 6자리 |
| 중복 | 사용자, 자산 종류, 종목 조합이 유일. 중복 검사가 상한 검사보다 먼저다 |
| 목록 | 현재가와 변동률을 함께 준다 |

---

### 상한

| 상태 | 결과 |
|---|---|
| 보유하지 않은 관심 종목 수가 상한 미만 | 담긴다 |
| 이미 보유한 종목 | 상한과 상관없이 담긴다 |
| 상한 초과 | 409 `TRACKED_ASSET_LIMIT`, 응답 본문에 `trackedCount`, `trackedLimit` |
| 보유를 팔아 상한을 넘게 됨 | 자동으로 지우지 않는다. 새 등록만 막는다 |

- 상한은 설정값 `TRACKED_ASSET_LIMIT`(기본 10)이다.
- 보유 여부는 포트폴리오 영역의 공개 API 로 읽는다.
- 요청마다 관심과 보유 목록을 한 번씩만 읽는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-008 의 Changelog 에 대응표가 있다
