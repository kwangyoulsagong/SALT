---
id: SRV-REQ-259
feature: F017
area: server
kind: FIX
title: "시세 > 국내 제목 1년 백필 > 시세 창 밖에서만 돌기 기능 정의"
priority: medium
labels: [기능 정의, 국내 주식, 수집, KIS 한도]
created: 2026-12-10
---

## Summary

국내 시황 제목 1년 백필이 장중에 국내 현재가 폴링과 KIS 한도를 다투지 않게, 시세 창(개장일 08:30~16:00 KST)엔 KIS 를 부르지 않고 그 밖에서만 돌도록 정의한다.

쉬는 회차도 지금 위치를 실행 원장에 적어 수집 모니터가 위치를 잃지 않는다. 모니터 B1 은 그 창을 대기로 본다.

---

## Background

- `SRV-REQ-257` 머지 뒤 12-09 오후(13:23 ~ 15:30)에도 국내 현재가 폴링(`kr-quote-poll`)이 9번 건너뛰었다. 남은 겹침은 같은 KIS 한도(모의 키 1건/s)를 쓰는 작업들 — 1년 제목 백필(매분 :30, 장중 2쪽 · 26 ~ 85초) · 슬롯 밖 5분봉(:x0) · 프로그램 매매(:x3). 가장 잦은 겹침이 백필이었다
- 백필은 장중에 하루 약 900쪽(2쪽 × 450분)을 KIS 에 부른다. 채우는 것은 1년 전 제목이라 급하지 않다 — 전 종목 일봉 · 5분봉 큰 백필은 이미 시세 창 밖에서만 돈다(`krBackfillWindow`, 2026-11-16)
- 사용자 결정(2026-12-10): 장중엔 멈추고 장 마감 뒤에 돈다

---

## 범위 · 결정

| 대안 | 판단 |
|---|---|
| 장중 쪽 수를 2 → 1 | 버림 — 겹침이 줄 뿐 남는다 |
| 백필 회차 시각을 다른 KIS 작업과 안 겹치는 초로 옮기기 | 버림 — 회차 길이가 26 ~ 85초로 흔들려 어느 초든 겹친다 |
| **시세 창엔 0쪽 · 창 밖은 30쪽(다른 큰 백필과 같은 창 판정)** | 채택 — 장중 백필 KIS 호출 0 · 창 판정은 휴장 달력을 따라 휴장 평일 · 주말은 하루 종일 돈다 |

- 판정은 유스케이스 안(`BackfillKrNewsTitles`) — cron 어느 회차로 불려도 같다. 워커 일정 무변경
- 구멍 메우기(`FillKrNewsTitleGaps` — 매분 수집이 남긴 최근 구간)는 장중에도 2쪽 그대로 — 오늘 소식에 쓰이는 최근 제목이라
- BFF · 화면 · DB 스키마 무변경. 수집 모니터 B1 설정에 대기 창(`krx_session` 08:30-16:00)을 더한다 — B3 · B4 와 같다

---

## Requirements

- FR-1: 1년 제목 백필은 시세 창(`krBackfillWindow` 가 닫힘 — 개장일 08:30 ~ 장후 시간외 종가 끝)이면 KIS 를 부르지 않고 위치도 저장하지 않는다
- FR-2: 쉬는 회차는 실행 원장에 지금 위치(시작 = 끝)와 `시세 창 쉼 · HH:MM 재개 · 목표 YYYY-MM-DD` 를 적는다
- FR-3: 창 밖 회차는 30쪽까지 — 회차 도중 창이 열리는 시각(`stopAt`, 다음 개장일 08:30)에 닿으면 다음 쪽을 부르지 않는다
- FR-4: 수집 모니터 B1 은 시세 창을 대기로 판정하고, 창 밖에서 위치가 30분(활동 시간) 넘게 그대로면 멈춤

## Acceptance Criteria

- 시세 창 경계: 개장일 08:29 · 16:00 · 주말 · 휴장 평일은 30쪽, 08:30 · 11:00 · 15:59 는 0쪽(시험)
- 쉬는 회차가 위치를 원장에 그대로 적고 위치 저장 0(시험 · 실 DB 달력 · 위치로 장중 KIS 0)
- 창 밖에서 시작한 회차가 08:30 에 닿으면 접는다(시험)
- 모니터 B1: 장중 같은 위치 → 대기 · 16:10 진행 · 16:40 까지 그대로면 멈춤(시험 · 실데이터 사본 4091)
- 머지 · 재기동 뒤 다음 개장일 장중 백필 로그 `국내 제목 백필: N쪽` 0 · 16:00 뒤 30쪽 회차 재개 · `kr-quote-poll` 건너뜀을 12-09 오후(9)와 비교

---

## Out of Scope

- 남은 건너뜀 원인 둘(슬롯 밖 5분봉 :x0 · 프로그램 매매 :x3) — 머지 뒤 실측에서 남은 수를 보고 정한다
- 맥 수면 중 백필 0 — 수면 = 멈춤은 사용자 결정(2026-12-02)

---

## Changelog

- **2026-12-10**: 새로 씀 · 구현 · done — 사용자 결정(장중 멈춤 · 장 마감 뒤)
- 구현: `salt-server/src/market/application/SyncKrMoveSources.ts` · `salt-server/src/market/domain/KrMoveSources.ts` · `salt-server/src/market/application/api/index.ts` · `salt-server/src/workers/kr-stock.worker.ts` · `salt-server/src/market/application/__tests__/krMoveSources.test.ts` · `ops/collect-monitor/collectors.json` · `ops/collect-monitor/test/judge.test.mjs`
  - 검증: `salt-server/requirements/reports/checklists/SRV-REQ-259.md`
