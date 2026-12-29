---
id: SRV-REQ-057
feature: F017
area: server
kind: FUNC
title: "시장 > 지표별 최소 봉 기능 정의"
priority: high
labels: [기능 정의, 시장]
created: 2026-11-10
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md (v2 FR-8)
---

## Summary

기술 지표를 만들 때 필요한 최소 봉 수를 정의한다.

지표마다 따로 판단해서 모자란 지표만 비운다.

---

## Feature Description

| 지표 | 최소 봉 |
|---|---|
| RSI14 | 15 |
| MA20, 20일 평균 거래량 | 20 |
| MACD(12,26,9) | 35 |
| MA50 | 50 |

| 항목 | 동작 |
|---|---|
| 대상 | 코인과 국내 |
| 전체 문턱 | 15 |
| 모자람 | 그 지표만 null |
| 장기 판단 | MA50 이 없으면 이력 꼬리표 |
| 코인 이력 꼬리표 | 일봉 수가 50 미만일 때. 50 이상인데 MA50 이 비면 신선도 문제로 본다 |

- 예: `일봉이 31/50거래일이라 짧은 기간 지표로 낸 판단이에요`

---

## Changelog

- **2026-12-29**: 장중 슬롯 밖 5분봉이 같은 분의 현재가 · 지수 · VI 뒤에 선다 — 10분 주기 · 받는 봉 무변경(`SRV-REQ-265`)
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일. FR-2 SRV-REQ-230. FR-3, 9 SRV-REQ-231. FR-4, 5 SRV-REQ-232. FR-6 SRV-REQ-233. FR-7 SRV-REQ-234. FR-8 SRV-REQ-235
- **2026-12-02**: FR-3 초과율 1% 이하를 `SRV-REQ-071` 로 넘김
- **2026-11-18**: FR-9 KIS 요청이 굶지 않게
- **2026-11-17**: FR-6 재시작 뒤 첫 회차를 놓치던 것 수정
- **2026-11-16**: FR-8 뉴스 잠든 날 메우기
- **2026-11-11**: FR-1~7 구현(`DB-REQ-044`)
- **2026-11-10**: 신규(`FEATURE-017` v2)
