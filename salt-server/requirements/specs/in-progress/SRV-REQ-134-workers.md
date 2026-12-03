---
id: SRV-REQ-134
split_from: SRV-REQ-010
feature: F000
area: srv
kind: DATA
title: "플랫폼 > 서버 워커 구조 정의"
priority: high
labels: [구조 정의, 플랫폼]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

서버 워커의 등록 방식과 남기는 작업을 정의한다.

워커는 스케줄과 락만 맡고, 일은 유스케이스가 한다.

---

## Requirements

### 워커 파일

| 파일 | 몫 |
|---|---|
| `market.worker.ts` | 코인 시세, 봉, 지표 |
| `kr-stock.worker.ts` | 국내 주식 |
| `investment-insight.worker.ts` | 코치 생성 |
| `forecast-runner.worker.ts` | 예측 실행 |
| `news-crawler.worker.ts` | 뉴스. 별도 프로세스로 상시 실행 |

### 규칙

| 항목 | 요구 |
|---|---|
| 등록 | `shared/infrastructure/scheduler.ts` 를 거친다 |
| `market_assets` | 서버 `market-price-update` 잡이 유일한 정기 쓰기. BFF 워커는 관심과 보유 가격만 쓴다 |
| 잡 삭제 | 지우면 코치의 가격 신선도 검사가 막힌다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30~34 이 파일
