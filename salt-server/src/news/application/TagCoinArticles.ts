import { logger } from "../../shared/config/logger";
import { type ArticleDraft, type CoinAlias, type CoinNameSource, buildCoinAliases, tagCoinSymbols } from "../domain";

/** 사전을 다시 읽는 주기 — 새 상장은 하루 몇 건 · 수집 회차는 매시 */
const ALIAS_TTL_MS = 60 * 60 * 1000;

/**
 * 수집한 기사에 종목 태그를 단다(`SRV-REQ-072`) — 규칙은 `domain/CoinTags.ts`, 사전은 코인 마스터(`market` 공개 API).
 * 수집기는 태그를 달지 않는다(옛 수집기별 사전 두 벌이 갈라져 47종목이 태그 0이었다).
 *
 * 사전을 못 읽으면 마지막으로 읽은 사전을 쓴다. 한 번도 못 읽었으면 던진다 — 태그 없이 저장하면 그 기사는 다시 태그되지 않는다
 * (저장은 주소로 한 번). 회차가 실패로 남고(실행 원장) 다음 회차가 같은 피드를 다시 받는다.
 */
export class TagCoinArticles {
  private aliases: CoinAlias[] | null = null;
  private loadedAt = 0;

  constructor(
    private readonly names: CoinNameSource,
    private readonly now: () => number = () => Date.now(),
  ) {}

  async execute(drafts: ArticleDraft[]): Promise<ArticleDraft[]> {
    const aliases = await this.dictionary();
    return drafts.map((d) => ({ ...d, symbols: tagCoinSymbols(textOf(d), aliases) }));
  }

  private async dictionary(): Promise<CoinAlias[]> {
    if (this.aliases && this.now() - this.loadedAt < ALIAS_TTL_MS) return this.aliases;
    try {
      const names = await this.names.coinNames();
      if (names.length === 0) throw new Error("코인 마스터가 비었다");
      this.aliases = buildCoinAliases(names);
      this.loadedAt = this.now();
    } catch (error) {
      if (!this.aliases) throw error;
      logger.warn("[news] 코인 이름 사전 갱신 실패 — 지난 사전으로", { message: String((error as Error).message ?? "").slice(0, 120) });
    }
    return this.aliases;
  }
}

/** 태그를 볼 글 — 제목 + 요약(요약이 제목과 같으면 제목만). 옛 수집기들과 같은 범위 */
const textOf = (d: ArticleDraft): string => {
  const summary = (d.summary ?? d.content ?? "").trim();
  return summary && summary !== d.title ? `${d.title} ${summary}` : d.title;
};
