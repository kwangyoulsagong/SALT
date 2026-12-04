---
id: FE-REQ-428
feature: F000
area: frontend
kind: UI
title: "투자 > 뉴스 > 북마크 UI 정의"
priority: low
labels: [UI 정의, 뉴스]
created: 2026-12-03
---

## Summary

뉴스 줄과 뉴스 모달의 북마크 버튼, 저장한 뉴스 화면의 UI를 정의한다.

뉴스 줄 오른쪽 끝과 모달 머리에 북마크 아이콘 버튼을 두고, 저장한 기사는 채운 아이콘으로 보여 준다. 저장한 기사는 투자 머리 메뉴 "저장한 뉴스" 화면에서 다시 본다. API는 `BFF-REQ-148`이 정한다.

---

## Layout Explanation

### 북마크 버튼

| Property | Value |
|---|---|
| 위치 | 뉴스 줄 오른쪽 끝(썸네일 다음), 뉴스 모달 머리 줄 오른쪽 끝(출처 · 시각과 같은 줄) |
| Size | 누르는 영역 40 x 40px, 아이콘 20px |
| 저장 안 함 | 빈 아이콘, `text.tertiary` |
| 저장함 | 채운 아이콘, `text.primary` |
| 로그인 안 함 | 버튼을 그리지 않음 |
| 저장할 수 없는 기사 | 버튼을 그리지 않음. 코인 기사만 저장할 수 있고 국내 제목과 공시에는 버튼이 없다 |
| 놓이는 화면 | 시세 화면 미리보기 뉴스와 그 모달, 검색 모달에서 연 뉴스 모달, 저장한 뉴스 화면 |

### 저장한 뉴스 화면

| Property | Value |
|---|---|
| 주소 | `/investments/bookmarks` |
| 들어오는 곳 | 투자 머리 메뉴 맨 끝 "저장한 뉴스" |
| 틀 | 다른 투자 화면과 같은 틀. 제목 `저장한 뉴스`, 오른쪽에 투자 사이드 |
| 구성 | 뉴스 줄과 같은 모양, 최근 저장 순, 한 번에 20개 |
| 더 보기 | 다음 쪽이 있을 때 목록 아래 가운데 |
| 기사 누름 | 뉴스 모달이 열린다. 모달 아래에는 `다른 저장한 뉴스` 다섯 개 |
| 로그인 안 함 | 로그인하고 보라는 가림막 |

| 상태 | 표시 |
|---|---|
| 불러오는 중 | 뉴스 줄 네 개 높이의 스켈레톤 |
| 저장한 기사 없음 | `저장한 뉴스가 없어요` |
| 불러오기 실패 | `저장한 뉴스를 불러오지 못했어요`, `다시 시도` |
| 저장 실패 | 아이콘을 누르기 전으로 되돌리고 버튼 위에 `뉴스를 저장하지 못했어요` 알림 |
| 해제 실패 | 아이콘을 누르기 전으로 되돌리고 버튼 위에 `저장을 해제하지 못했어요` 알림 |
| 목록에서 해제 | 바로 빈 아이콘이 되고, 목록을 다시 받으면 그 기사가 빠진다 |

---

## Changelog

- **2026-12-04**: 재확인에서 둘을 고쳤다. 게스트도 뉴스 줄이 버튼 있는 모양(빈 칸 8px)이던 것, 1024 에서 투자 머리 메뉴 글자가 세로로 꺾이고 화면이 가로로 넘치던 것(main 7개에서도 36px, "저장한 뉴스"로 53px). 머리 메뉴 이름은 한 줄로 두고 모자라면 메뉴 줄만 가로로 밀며 지금 메뉴가 보이게 민다(사용자 결정)
- 구현: 머리 `salt-microFe/packages/ui/src/AppNavigation/AppNavigation.css.ts` · `salt-microFe/packages/domain-invest/src/pages/investments/ui/InvestHeaderNav.tsx` · `salt-microFe/.claude/rules/screen-desktop.md`
- **2026-12-04**: 구현 · done. 저장한 뉴스 화면의 자리를 정했다(`/investments/bookmarks`, 투자 머리 메뉴 "저장한 뉴스"). 저장할 수 있는 기사를 코인 기사로 좁혔다(BFF가 코인 기사 id만 받는다). 버튼 크기를 36에서 40으로(디자인 시스템 아이콘 버튼 기본 크기). 실패 알림 문구와 불러오는 중 상태를 더했다. 검증 `salt-microFe/requirements/reports/checklists/FE-REQ-428.md`
- 구현: 엔티티 `salt-microFe/packages/domain-invest/src/entities/market/api/endpoints.ts` · `salt-microFe/packages/domain-invest/src/entities/market/api/index.ts` · `salt-microFe/packages/domain-invest/src/entities/market/api/marketApi.ts` · `salt-microFe/packages/domain-invest/src/entities/market/api/queryKeys.ts` · `salt-microFe/packages/domain-invest/src/entities/market/api/useNewsBookmarks.ts` · `salt-microFe/packages/domain-invest/src/entities/market/lib/index.ts` · `salt-microFe/packages/domain-invest/src/entities/market/lib/newsAction.tsx` · `salt-microFe/packages/domain-invest/src/entities/market/model/newsMessages.ts` · `salt-microFe/packages/domain-invest/src/entities/market/model/types.ts` · `salt-microFe/packages/domain-invest/src/entities/market/ui/News/News.css.ts` · `salt-microFe/packages/domain-invest/src/entities/market/ui/News/NewsModal.tsx` · `salt-microFe/packages/domain-invest/src/entities/market/ui/News/NewsRow.tsx`
- 구현: 기능 `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/index.ts` · `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/api/index.ts` · `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/api/toggleNewsBookmarkApi.ts` · `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/api/useToggleNewsBookmark.ts` · `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/model/index.ts` · `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/model/messages.ts` · `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/ui/index.ts` · `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/ui/NewsBookmarkButton.tsx` · `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/ui/newsBookmarkButton.css.ts` · `salt-microFe/packages/domain-invest/src/features/toggle-news-bookmark/ui/NewsBookmarkProvider.tsx`
- 구현: 위젯 · 화면 `salt-microFe/packages/domain-invest/src/widgets/market-board/ui/MarketBoard.tsx` · `salt-microFe/packages/domain-invest/src/widgets/market-board/ui/RealtimeMarketTable.tsx` · `salt-microFe/packages/domain-invest/src/widgets/market-board/ui/WatchlistTab.tsx` · `salt-microFe/packages/domain-invest/src/widgets/market-board/ui/BookmarkableNewsModalHost.tsx` · `salt-microFe/packages/domain-invest/src/pages/search/ui/SearchLauncher.tsx` · `salt-microFe/packages/domain-invest/src/pages/news-bookmarks/index.ts` · `salt-microFe/packages/domain-invest/src/pages/news-bookmarks/model/index.ts` · `salt-microFe/packages/domain-invest/src/pages/news-bookmarks/ui/NewsBookmarksPage.tsx` · `salt-microFe/packages/domain-invest/src/pages/news-bookmarks/ui/NewsBookmarksBody.tsx` · `salt-microFe/packages/domain-invest/src/pages/news-bookmarks/ui/NewsBookmarksBody.css.ts` · `salt-microFe/apps/web-investment/app/investments/bookmarks/page.tsx`
- 구현: 공용 `salt-microFe/packages/core/src/navigation/investMenu.ts` · `salt-microFe/packages/core/src/navigation/navigation.test.ts` · `salt-microFe/packages/core/src/zones/registry.json`(휴대폰 이동 예외) · `salt-microFe/packages/core/src/mobile/redirect.test.ts` · `salt-microFe/packages/eslint-plugin-fsd/layer-rules.cjs`(페이지 `news-bookmarks`) · `salt-microFe/.claude/rules/fsd-pages.md`
- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `BFF-REQ-148` · `FE-REQ-065` · `FEATURE-000`
