import { MARKET_ENDPOINTS } from "@/entities/market";
import { apiFetch, readApiError } from "@repo/web-shared/api";
import { INVESTMENTS_BASE_URL } from "@repo/web-shared/config";

const send = async (endpoint: string, id: string, method: "POST" | "DELETE"): Promise<void> => {
  const response = await apiFetch(`${INVESTMENTS_BASE_URL}${MARKET_ENDPOINTS.newsBookmark(id)}`, { method });
  if (!response.ok) throw await readApiError(response, `news ${endpoint}`);
};

/** 기사 저장 · 해제(`BFF-REQ-148`) — 둘 다 본문 없이 `204`. 실패해도 다시 시도하지 않는다 */
export const toggleNewsBookmarkApi = {
  add: (id: string): Promise<void> => send("bookmark.add", id, "POST"),
  remove: (id: string): Promise<void> => send("bookmark.remove", id, "DELETE"),
};
