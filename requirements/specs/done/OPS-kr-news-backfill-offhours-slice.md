---
id: OPS-kr-news-backfill-offhours-slice
title: 루트 > 운영 > 국내 제목 1년 백필 시세 창 밖 슬라이스
labels: [슬라이스, 운영]
created: 2026-12-10
---

## Summary

국내 시황 제목 1년 백필이 장중에 국내 현재가 폴링과 KIS 한도를 다투던 것을 없애는 슬라이스를 정의한다.

서버는 시세 창(개장일 08:30~16:00)에 백필을 쉬고, 수집 모니터는 그 창을 대기로 본다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 1년 제목 백필 시세 창 밖에서만 (SRV-REQ-259) |
| 운영 | 수집 모니터 B1 대기 창 — `ops/collect-monitor/collectors.json` |
| BFF · 프론트 | 바꾸지 않음 |

---

## Changelog

- **2026-12-10**: 처음 작성 · done. 검증 `requirements/reports/checklists/OPS-kr-news-backfill-offhours.md`, 회고 `requirements/reports/retrospects/OPS-kr-news-backfill-offhours.md`
