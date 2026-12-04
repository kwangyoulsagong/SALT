---
id: F000-watchlist-add-race-slice
title: 루트 > 투자 > 관심 종목 동시 추가 슬라이스
labels: [슬라이스, 투자]
created: 2026-12-04
---

## Summary

같은 종목을 관심 종목에 동시에 추가할 때의 응답을 고치는 슬라이스를 정의한다.

서버는 확인과 넣기를 한 문장으로 해서, 겹친 요청도 이미 있는 종목을 다시 추가한 것과 같은 `409 MARKET_WATCHLIST_DUPLICATE` 로 답한다. BFF 는 그 응답을 그대로 옮기고, 화면은 응답 뒤 목록을 다시 읽어 별이 채워진다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 관심 종목 동시 추가 (SRV-REQ-249) |
| BFF | 바꾸지 않음 — 서버의 `409` 를 상태 · 코드 그대로 옮긴다 |
| 프론트 | 바꾸지 않음 — 별은 응답 뒤 목록을 다시 읽고, 상한 `409` 만 안내한다 |

---

## Changelog

- **2026-12-04**: 처음 작성 · done. 검증 `requirements/reports/checklists/F000-watchlist-add-race.md`, 회고 `requirements/reports/retrospects/F000-watchlist-add-race.md`
