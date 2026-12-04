import { InvestSide, INVEST_SIDE_LABEL } from "@/widgets/judgment-overview";
import { BlockBoundary, PageFrame } from "@repo/web-shared/ui";

import { NEWS_BOOKMARKS_PAGE_META } from "../model";
import { NewsBookmarksBody } from "./NewsBookmarksBody";

/**
 * 저장한 뉴스(`/investments/bookmarks`, `FE-REQ-428`) — 서버 컴포넌트. 투자 zone 머리 메뉴 "저장한 뉴스"가 여기로 온다.
 * 본문을 놓는 것까지만 한다(`fsd-pages.md`)
 */
export const NewsBookmarksPage = () => (
  <PageFrame title={NEWS_BOOKMARKS_PAGE_META.title} side={<InvestSide />} sideLabel={INVEST_SIDE_LABEL}>
    <BlockBoundary name={NEWS_BOOKMARKS_PAGE_META.blockName} minHeight={NEWS_BOOKMARKS_PAGE_META.blockMinHeight}>
      <NewsBookmarksBody />
    </BlockBoundary>
  </PageFrame>
);
