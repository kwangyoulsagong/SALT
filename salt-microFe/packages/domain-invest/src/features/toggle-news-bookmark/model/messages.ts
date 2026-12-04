/** 뉴스 북마크 버튼 문구(`FE-REQ-428`). 해요체 */
export const NEWS_BOOKMARK_MESSAGES = {
  add: (title: string) => `${title} 저장하기`,
  remove: (title: string) => `${title} 저장 해제하기`,
  addFailed: "뉴스를 저장하지 못했어요",
  removeFailed: "저장을 해제하지 못했어요",
} as const;
