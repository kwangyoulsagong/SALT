---
id: FC-REQ-025
title: 예측 > 스키마 소유 > forecast DDL 이전 구조 정의
area: forecast
kind: ARCH
priority: medium
created: 2026-10-30
source: requirements/decisions/ADR-007-forecast-ontology-schema-owner.md
labels: [구조 정의, forecast]
revised: 2026-12-03
---

## Summary

forecast 스키마의 DDL 주인을 salt-forecast 로 옮기는 구조를 정의한다.

서버 S5(SRV-REQ-049) 시점에 마이그레이션을 `salt-forecast/migrations/` 로 옮기고, 다른 스키마는 export 뷰로만 읽는다.

---

## Requirements

### 마이그레이션

- `salt-forecast/migrations/` 에 plain SQL 과 버전 표 `forecast.schema_version` 을 둔다.
- 서버 Prisma 의 forecast DDL 최종 상태를 baseline 으로 삼는다.
- 이전 뒤 서버 쪽에 forecast DDL 을 더하지 않는다.
- 이전 전까지 DDL 은 `salt-server/prisma` 에서만 바꾼다.

---

### 다른 스키마 읽기

| 지금 직접 읽는 대상 | 바꿀 대상 |
|---|---|
| `public.price_history`, `market_holidays`, `kr_stock_master` | `market.v_*_export` |
| `public.portfolio_holdings`, `investment_watchlist`(추적 종목) | `market.v_tracked_symbols_export` |
| `public.judgment_ledger` | `coach.v_judgment_ledger_export` |

- forecast 계정은 export 뷰의 SELECT 권한만 가진다(DB-REQ-036).
- `import-linter` 계약에 store 는 export 뷰 이름만 쓰는지 검사를 더한다.

---

### 일일 작업 구독

- `market.DailyCandleClosed` 를 가벼운 소비자 프로세스로 구독해 해당 시장 일일 작업을 당긴다.
- 매시 cron 확인과 놓친 회차 보정은 그대로 둔다. 이벤트가 끊겨도 작업이 돈다.
- 뷰 계약(`v_forecast_card` 등) 변경은 소비자와 같은 PR 에서 한다.

---

### 수용 조건

- forecast 계정으로 `public.*` 를 읽으면 권한 오류가 난다.
- 전체 작업이 export 뷰로 통과하고 최근 30일 결과가 이전과 같다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~6 이 파일
- **2026-11-03**: 직접 읽기 대상을 6개 표 7곳으로 정정, 추적 종목 뷰 추가
- **2026-10-30**: 작성
