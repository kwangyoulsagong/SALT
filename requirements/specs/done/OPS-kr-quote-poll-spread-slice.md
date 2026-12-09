---
id: OPS-kr-quote-poll-spread-slice
title: 루트 > 운영 > 국내 현재가 5분 회차 건너뜀 슬라이스
labels: [슬라이스, 운영]
created: 2026-12-09
---

## Summary

국내 현재가 1분 폴링이 5분마다 한 회차를 건너뛰던 것을 고치는 슬라이스를 정의한다.

서버는 실시간 종목의 나머지 칸 채우기를 종목마다 정해진 분에 나눠 받는다. 5분에 받는 총량은 같고, 어느 회차도 1분을 넘기지 않게 한다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 실시간 종목 칸 채우기 나누기 (SRV-REQ-257) |
| BFF | 바꾸지 않음 — 응답 모양 그대로 |
| 프론트 | 바꾸지 않음 — 폴링 종목 현재가가 5분마다 약 2분 묵던 것이 풀린다 |
| 운영 | 수집 모니터 D5 경고의 원인(장중 시간당 약 12회 건너뜀) |

---

## Changelog

- **2026-12-09**: 처음 작성 · done. 같은 날 FR-4 — 재기동 뒤 :x0 이 슬롯 밖 5분봉과 겹쳐 아직 건너뛰어 칸 채우기를 1 ~ 4분에만 · FR-5 — 칸 채우기에 35초 마감(폴링 종목 먼저, 넘친 칸은 다음 분). 검증 `requirements/reports/checklists/OPS-kr-quote-poll-spread.md`, 회고 `requirements/reports/retrospects/OPS-kr-quote-poll-spread.md`
