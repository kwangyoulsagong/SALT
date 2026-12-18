import type { NewsApi } from "../../news/application/api";
import type { CompanySourceProbe } from "../domain";

/**
 * 회사 사정 원천 유무 ACL(`SRV-REQ-261`) — `news` 공개 API 의 "쓸 수 있는 원천이 있는 종목"을 coach 의 집합으로.
 * coach 는 뉴스 표를 읽지 않는다 — 무엇이 쓸 수 있는 원천인지(켜진 매체 · DART)는 news 가 정한다
 */
export class CompanySourceAdapter implements CompanySourceProbe {
  constructor(private readonly news: Pick<NewsApi, "symbolsWithAllowedSource">) {}

  async withAllowedSource(symbols: readonly string[], since: Date): Promise<Set<string>> {
    if (symbols.length === 0) return new Set();
    return new Set(await this.news.symbolsWithAllowedSource(symbols, since));
  }
}
