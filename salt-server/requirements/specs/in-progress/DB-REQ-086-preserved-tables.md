---
id: DB-REQ-086
split_from: DB-REQ-001
feature: F000
area: db
kind: SCHEMA
title: "정리·편집 > 보존 표 스키마 정의"
priority: high
labels: [스키마 정의, 정리·편집]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (FR-1, FR-34, FR-41, FR-44), FEATURE-005 (InviteCode), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

화면이 없어도 지우지 않는 표를 정의한다.

동면한 미션과 포인트, 시장 심리와 대량 체결, 뉴스, 거래 기록과 가격 이력은 마이그레이션에서 행을 잃지 않는다.

---

## Data Definition

| 모델 | 이유 |
|---|---|
| `DailyMission`, `UserMissionProgress`, `UserAchievement`, `PointTransaction` | 경로만 끄고 보존한다(동면) |
| `MarketSentiment`, `WhaleTransaction`, `SentimentAlert`, `SmartMoneyAlert` | 시장 화면이 읽는다 |
| `NewsArticle`, `NewsBookmark` | 뉴스 화면이 읽는다 |
| `PortfolioTransaction`, `PortfolioHolding`, `PriceHistory` | 보유 기록과 가격 이력. 어떤 마이그레이션에서도 행을 잃지 않는다. 원장은 넓히지 않는다(ADR-002) |
| `ExecutionLog`, `UserInvestmentProfile`, `InvestmentInsight`, `MarketAsset`, `TechnicalIndicator` | 코치와 시장 기능이 쓴다 |

- 컬럼 이름은 snake_case 로 `@map` 한다.
- 사용자의 `total_points`, `user_level` 은 `identity.users` 에 남아 있다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30~36 (DB-REQ-001 에서 나눔)
- **2026-11-12**: `users` 를 Kotlin `identity` 로 옮김
- **2026-11-06**: 알림 표를 Kotlin `notification` 으로 옮김(`20261106120000_drop_legacy_notification`)
- **2026-11-03**: `Goal`, `SavingTransaction` 삭제
- **2026-09-21**: 스토리보드 갭 감사 반영, `ADR-002` 로 자산군 근거 변경
- **2026-09-09**: 신규
