---
id: SLICE-F006-MARKET-SUMMARY
title: "투자 > 시장 요약 띠 슬라이스"
priority: high
labels: [슬라이스, 투자]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

투자 화면 시장 요약 띠의 슬라이스를 정의한다.

투자 화면 제목 아래에 대표 1개와 작은 항목 6개, 영역 스파크라인이 있는 띠를 둔다. 보여 줄 종목, 태그, 등락 금액은 서버가 정한다.

---

## 범위

### 산출물

| 대상 | 내용 |
|---|---|
| 서버 | `GET /api/investment/market/summary`, 5분봉 1분 캐시 (SRV-REQ-036) |
| BFF | `/api/app/market/summary`, 웹소켓 `price_update.change24hAmount` (BFF-REQ-035) |
| 웹 | 띠 화면, 스파크라인의 영역과 기준선 (FE-REQ-037) |

### 결정

| 항목 | 결정 |
|---|---|
| 요약 종목 | 서버 설정 `MARKET_SUMMARY_SYMBOLS`. 첫 종목이 대표. 거래대금이나 상승률 순위로 고르지 않는다 |
| 태그 | 방향을 말하지 않는다. `wide_move` 는 `변동 큼` (기준 `MARKET_SUMMARY_WIDE_MOVE_RATE` 기본 5) |
| 등락 금액 | 변동률로 기준가를 되짚어 서버가 계산한다. 첫 값은 저장 시세 기준이고 웹소켓 값이 덮는다 |
| 등락 기준 | 전일 대비 (MARKET-CHANGE-BASIS) |

### 범위 밖

- 사유 태그, 지수, 환율, 주요 일정
- 요약 전용 가격 갱신

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FEATURE-006 FR-64~67 · SRV-REQ-036 · BFF-REQ-035 · FE-REQ-037 이 파일
- **2026-09-22**: 신규
