---
id: DB-REQ-098
split_from: DB-REQ-021
feature: F006
area: db
kind: SCHEMA
source: pm/requirements/specs/in-progress/FEATURE-006-coach-conversation-ia-feature.md
title: "코치 > 포지션 화면 데이터 스키마 정의"
priority: critical
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

포지션 화면이 읽는 데이터를 정의한다.

새 표 없이 기존 거래, 보유, 일봉, 뉴스를 읽어 조회할 때 계산한다.

---

## Data Definition

### 읽는 표

| 표 | 쓰임 |
|---|---|
| `PortfolioTransaction`, `PortfolioHolding` | 평가금, 흐름 |
| `PriceHistory` | 평가금 흐름, 최대 낙폭 |
| `NewsArticle` | 위험 레이더의 뉴스 축 |

---

### 규칙

| 항목 | 규칙 |
|---|---|
| 계산 결과 | 저장하지 않는다. 느리면 측정한 뒤 사본 저장을 검토한다 |
| 거래 표 | 결제일, 환율, 가정 계산 칼럼을 더하지 않는다(`ADR-002`) |
| 거래 수정 | 거래일도 고칠 수 있다. 칼럼은 이미 있다 |
| 레이더 축과 상한 | DB 에 두지 않고 서버 규칙이 가진다 |
| 코치 설정 칼럼 | `defaultMode`, `notificationLevel` 은 F004 데이터 정의가 더한다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: DB-REQ-021 의 Changelog 에 대응표가 있다
