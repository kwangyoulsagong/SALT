---
id: SRV-REQ-185
split_from: SRV-REQ-040
feature: F011
area: server
kind: FUNC
title: "코치 > 국내 주식 > 거래 습관 · 월간 복기 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md
---

## Summary

국내 주식 거래 습관과 월간 복기를 만드는 동작을 정의한다.

코인과 따로 계산하고 거래일을 기준으로 센다.

---

## Feature Description

### 거래 습관 `GET /api/coach/mirror/kr-stock`

| 값 | 계산 |
|---|---|
| 회전율 | 최근 250거래일 매수와 매도 금액의 절반을 평가금 합으로 나눈 값 |
| 이익 · 손실 실현 | 이익과 손실 종목을 판 비율, 보유 거래일, 매수 다음 날 매도율 |
| 추격 매수 | 매수 전 40거래일 상승률의 평균과 중앙값 |
| 복권형 비중 | 최근 1년 매수 금액 가운데 낮은 가격, 큰 변동성, 큰 왜도 종목의 몫 |

- 국내 거래 시각은 KST 날짜로 일봉에 붙인다.
- 계획 지킴, 태그별 손익, 연속 이익, 시간대, 손실 비대칭, `outcomeCount` 도 준다.
- 청산 목록은 `GET /api/coach/outcomes?assetType=kr_stock`.
- 판정 배치는 코인과 국내를 따로 계산한다.

---

### 월간 복기 `GET /api/coach/review/monthly/kr-stock`

| 항목 | 동작 |
|---|---|
| 모양 | 코인판과 같다. `assetType` 으로 가른다 |
| 저장 | 자산군마다 한 벌. 고치지 않는다 (DB-REQ-031) |
| 날짜 | 거래일만. 휴장일 매도는 직전 거래일 종가 |
| 투자 원칙 이탈 | 두 자산군 거래가 다 있으면 합산하고 `ipsDeviation.scope: all_assets`, 아니면 `asset_type` |
| 빗나간 예측 | `brier.recentMisses[].name` |
| 시각 | 매월 초 06:40 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-47, FR-48 (SRV-REQ-040 에서 나눔)
- **2026-11-10**: 소유자 제한 해제
- **2026-10-26**: 국내 거래 습관과 월간 복기, 투자 원칙 이탈 합산
