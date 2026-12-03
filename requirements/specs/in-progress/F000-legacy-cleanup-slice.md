---
id: SLICE-F000-LEGACY-CLEANUP
title: 서버 > 레거시 AI 분석 표 삭제 슬라이스
priority: medium
labels: [슬라이스, 서버]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

쓰지 않는 AI 분석 모델을 삭제하는 슬라이스를 정의한다.

`AIAnalysisSession`, `AIAnalysis`, enum `AnalysisStatus`, `PredictionType` 을 마이그레이션 `20261030160000_drop_legacy_ai_analysis` 로 지운다. 시세 워커 두 개는 중복이 아니라 그대로 둔다.

---

## 범위

| 경로 | 쓰는 표 | 읽는 쪽 |
|---|---|---|
| 서버 `market-price-update`(매분) | `market_assets` | 코치 판정, 주문 전 가격 신선도, 판정 원장 진입가, 시장 표, 고래 신호 |
| BFF `price-updater.worker`(5초) | `investment_watchlist`, `portfolio_holdings` | 관심 목록, 보유 평가 |

- 서버 작업을 지우면 판정이 오래된 가격으로 막힌다.
- 삭제 전 `pg_dump -Fc` 와 복원 확인을 한 번 한다.

### 제외

- 관심 목록의 현재가 사본 정리(`market` 서비스 이전 때)

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FEATURE-000 FR-1, 2, 5, 14, SRV-REQ-007 FR-1, 2, DB-REQ-001 FR-1~3, DB-REQ-003 M4 FR-4, 5, SRV-REQ-010 FR-30, 33, 34, BFF-REQ-010 FR-14, BFF-REQ-009 FR-33, SRV-REQ-011 FR-10, 11, DB-REQ-004 FR-30, 31, ADR-006 은 이 파일
- **2026-10-30**: 슬라이스 작성. "중복 워커 제거"는 전제가 틀려 정정으로 닫음
