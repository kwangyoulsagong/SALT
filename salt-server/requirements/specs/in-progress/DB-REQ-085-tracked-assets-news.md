---
id: DB-REQ-085
split_from: DB-REQ-001
feature: F000
area: db
kind: SCHEMA
title: "정리·편집 > 추적 자산 · 뉴스 북마크 스키마 정의"
priority: high
labels: [스키마 정의, 정리·편집]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (FR-1, FR-34, FR-41, FR-44), FEATURE-005 (InviteCode), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

추적 자산과 뉴스 북마크를 저장하는 방법을 정의한다.

추적 자산은 새 표 없이 관심 종목과 보유 종목을 합친 것이고, 뉴스는 기존 컬럼을 그대로 쓴다.

---

## Data Definition

| 항목 | 내용 |
|---|---|
| 추적 자산 | `investment_watchlist`(관심)와 `portfolio_holdings`(보유)의 합 |
| 관심 유니크 | `(user_id, asset_type, symbol)` |
| 추적 상한 | DB 제약이 아니다. 설정 `TRACKED_ASSET_LIMIT`, 기본 10 |
| `isTracked` | 컬럼이 없다. 사용자마다 달라 응답 때 서버가 계산한다 |
| 뉴스 | `news_bookmarks`, `news_articles` 의 `sentiment` 와 `symbols` 를 그대로 쓴다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-50~53 (DB-REQ-001 에서 나눔)
- **2026-09-21**: 스토리보드 갭 감사 반영, `ADR-002` 로 자산군 근거 변경
- **2026-09-09**: 신규
