---
id: SLICE-F011-7F-KR-MONTHLY-REVIEW
title: "투자 > 코치 리포트 > 국내 주식 월간 복기 슬라이스"
priority: medium
labels: [슬라이스, 투자]
created: 2026-10-26
revised: 2026-12-03
---

## Summary

국내 주식 월간 복기의 슬라이스를 정의한다.

`/coach/report` 의 코인 복기 아래에 `국내 주식 월간 복기` 섹션을 두고, 코인과 같은 복기 엔진과 카드에 국내 데이터와 거래일 축을 쓴다.

---

## 범위

### 동작

| 항목 | 동작 |
|---|---|
| 저장 | `monthly_reviews.asset_type`(기본 `crypto`), 유니크 `(user_id, asset_type, month)`. 만든 뒤 고치지 않는다 |
| 시간 축 | 거래, 결과, 계획 시각을 KST 벽시계로 옮겨 계산하고 저장 시각은 실제 시각 |
| 거래일 | IPS 이탈 날, 보유 대비, 보유 기간은 거래일만. 휴장일 매도 장부 손익은 직전 거래일 종가 |
| 계획 자산군 | 종목 시세의 자산군. 모르면 코인 |
| IPS 이탈 | 코인과 국내 거래가 모두 있는 달은 두 판에 같은 합산 값 |
| 배치 | 월초에 모든 사용자의 두 자산군. 국내 거래가 없으면 `no_ledger` |
| 조회 | `GET /api/coach/review/monthly/kr-stock`. 소유자가 아니면 404 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FR-48 (SRV-REQ-040) · FR-11 (DB-REQ-031) · FR-26 (BFF-REQ-040) · FR-30 (FE-REQ-041) 이 파일
- **2026-10-26**: 신규. 관련 F009 FR-28, SRV-REQ-024 · 025 · 038, BFF-REQ-023 · 038, FE-REQ-027 · 028 · 039 · 040
