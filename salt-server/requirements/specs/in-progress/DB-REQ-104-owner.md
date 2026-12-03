---
id: DB-REQ-104
split_from: DB-REQ-036
area: db
kind: ARCH
source: requirements/decisions/ADR-006-server-msa-kotlin.md
title: "플랫폼 > 테이블 주인 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

어느 표를 어느 서비스가 갖는지 정의한다.

표 하나에 주인 하나다. 주인 없는 표와 주인이 둘인 표는 없다.

---

## Data Definition

### 주인 표

| 서비스 | 단계 | 표(모델) |
|---|---|---|
| `identity` | S3 | 사용자, 초대 코드, 초대 시도(`users`, `invite_codes`, `invite_code_attempts`), `user_domain_pref` |
| `savings` | S1 | `goals`, `saving_transactions` |
| `notification` | S2 | `notification`, `notification_pref` |
| `portfolio` | S4 | `portfolio_transactions`, `portfolio_holdings`, `plan_settings`, `weekly_plan_executions` |
| `market` | S5 | 관심 목록, 뉴스, 북마크, 시장 자산, 심리, 대형 체결, 가격 이력, 기술 지표, 국내 종목 · 시세 · 지수 · 수급 · 업종 · 제목, 외부 토큰, 휴장일, `news_article_body`(`DB-REQ-042`), `market_universe_snapshot`, `price_fill_mark`(`DB-REQ-044`) |
| `coach` | S6 | 투자 성향, 매매 계획, 월간 복기, 판단 결과, 생성 기록, LLM 호출 기록, 추천, 추천 사본, 종목 판단 사본, 판단 원장, 게이지 기록, `explanation_snapshot`(`DB-REQ-043`) |
| 옮기지 않음(꺼 둔 기능) | | `daily_missions`, `user_mission_progress`, `user_achievements`, `point_transactions` |
| 옮기지 않음(사용처 0, 삭제 후보) | | `sentiment_alerts`, `smart_money_alerts`, `execution_logs` |

- 삭제 후보는 백업과 원장 행 수 대조를 거쳐 따로 지운다(`DB-REQ-003` 과 같은 절차).
- 새 표를 만들면 이 표에 주인을 적는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-036 의 Changelog 에 대응표가 있다
