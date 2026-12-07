---
id: SRV-REQ-253
feature: F011
area: server
kind: FIX
title: "시장 > 국내 일봉 > 장 전 오늘 행 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-12-07
source: salt-server/requirements/specs/in-progress/SRV-REQ-040-kis-connection-token-rate-limit.md
---

## Summary

장이 열리기 전에 받은 오늘 날짜 일봉을 어떻게 다루는지 정의한다.

KIS 일봉 차트는 장 전에도 오늘 날짜 행을 준다 — 시가 = 고가 = 저가 = 종가 = 전일 종가, 거래량 0. 지금은 이 행을 봉으로 저장해, 장 마감 뒤 확정 회차(15:45)가 덮을 때까지 하루 종일 남는다. 2026-12-07 05:39 ~ 08:31 깸 · 새 종목 · 전 종목 백필 회차가 유니버스 153종목에 이 행을 썼고, 장중 상세 차트가 LG 를 `103,800원 +7.79%` 옆에 `종가 96,300 · 0.00% · 거래량 0` 으로 그렸다. 지표는 이 행으로 오늘 d1 을 만들었다(3종목). 장 전에 받은 오늘 행은 봉이 아니므로 저장하지 않는다.

---

## Feature Description

| 항목 | 동작 |
|---|---|
| 뺄 행 | 날짜가 오늘(KST)인 행, 받은 때가 그날 정규장 시작 전(평상일 09:00 — 그날 장 시간 `krRegularHoursOn`) |
| 그대로 둘 행 | 지난 날 행 전부 · 장이 열린 뒤 받은 오늘 행(미확정 — 확정 회차가 덮는다) |
| 적용 길 | 일봉을 받아 저장하는 길 전부 — 시세 유니버스 일봉(부팅 · 깸 · 15:45 · 새 종목) · 겹침 재작성 · 전 종목 백필(증분 · 앞쪽 대조 · 거꾸로 넘기기) |
| 적용하지 않는 길 | 오늘 개장 탐침(09:10 뒤 오늘 행이 있는지 — 장이 열린 뒤에만 부른다) |
| 이미 저장된 장 전 행 | 그날 15:45 확정 회차가 덮는다(그대로) |

- 장중 상세 차트의 마지막 봉은 오늘 장 마감 전까지 지난 개장일이다 — 시세(머리 가격)가 오늘 값을 보인다. 오늘 행이 처음부터 없던 종목(005930 등)이 이미 그렇게 그려진다.

---

## Changelog

- **2026-12-07**: 새로 씀 · 구현 · done. 수집 점검(`OPS-003`) "국내 지표 밀린 종목 50" 오판을 쫓다가 찾았다. 검증 `salt-server/requirements/reports/checklists/SRV-REQ-253.md`
- 구현: 서버 `salt-server/src/market/domain/KrStock.ts`(`dropUnopenedKrDay`) · `salt-server/src/market/application/SyncKrStock.ts`, 테스트 `salt-server/src/market/domain/__tests__/krStock.test.ts` · `salt-server/src/market/application/__tests__/syncKrFullDailyCandles.test.ts`
  - 관련 문서: 루트 `requirements/specs/done/F011-slice0-1-kis-foundation-slice.md` · `salt-server/requirements/specs/in-progress/SRV-REQ-040-kis-connection-token-rate-limit.md`
