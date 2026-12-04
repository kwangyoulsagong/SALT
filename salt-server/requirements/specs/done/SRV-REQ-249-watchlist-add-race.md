---
id: SRV-REQ-249
feature: F000
area: srv
kind: FIX
title: "시장 > 관심 종목 > 동시 추가 기능 정의"
priority: low
labels: [기능 정의, 투자]
created: 2026-12-03
---

## Summary

같은 종목을 관심 종목에 동시에 추가할 때의 동작을 정의한다.

지금은 이미 있는지 먼저 확인하고 넣는다. 두 요청이 그 사이에 겹치면 둘 다 확인을 통과하고, 늦은 쪽이 유니크 위반으로 `500`을 받는다. 겹친 요청도 이미 있는 종목을 다시 추가한 것과 같게 `409 MARKET_WATCHLIST_DUPLICATE`로 답한다.

---

## Feature Description

### 동시 추가

| 경우 | 응답 |
|---|---|
| 처음 추가 | 지금과 같다 |
| 이미 있는 종목 | `409 MARKET_WATCHLIST_DUPLICATE` (지금과 같다) |
| 같은 종목을 동시에 두 번 | 하나는 추가, 다른 하나는 `409 MARKET_WATCHLIST_DUPLICATE`. `500`은 없다 |

- 코인과 국내 주식 두 경로가 같다.
- 추적 상한 판정은 지금 순서 그대로 둔다.

---

## Changelog

- **2026-12-04**: 구현 · done. 저장소가 확인과 넣기를 한 문장으로 하고, 이미 있으면 넣지 않은 채 비어 있는 결과를 준다. 유스케이스는 그 결과를 이미 있던 종목과 같은 `409` 로 옮긴다. 앞의 "이미 있나" 확인은 상한보다 중복을 먼저 알리려고 남겼다. BFF 는 서버의 `409` 를 그대로 옮기고 화면은 응답 뒤 목록을 다시 읽어 둘 다 바꾸지 않았다. 검증 `salt-server/requirements/reports/checklists/SRV-REQ-249.md`
- 구현: 서버 `salt-server/src/market/infrastructure/PrismaWatchlistRepository.ts`(`createManyAndReturn` + `skipDuplicates`) · `salt-server/src/market/application/ManageWatchlist.ts`(`addOrConflict`) · `salt-server/src/market/domain/ports.ts`, 테스트 `salt-server/src/market/application/__tests__/watchlistAddRace.test.ts`
  - 관련 문서: 루트 `requirements/specs/done/F000-watchlist-add-race-slice.md`
- **2026-12-03**: 새로 씀. 뉴스 북마크 동시 저장 500(`BFF-REQ-148`)을 고치며 같은 모양을 찾았다. 확인과 넣기를 한 문장으로 하는 북마크 저장소가 본보기다
  - 관련 문서: `BFF-REQ-148` · `SRV-REQ-008`
  - 구현 대상: `salt-server/src/market/application/ManageWatchlist.ts` · `salt-server/src/market/infrastructure/PrismaWatchlistRepository.ts`
