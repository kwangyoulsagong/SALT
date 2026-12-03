import prisma from "../../shared/infrastructure/prisma";
import type { ArticleSummary, BookmarkRepository } from "../domain";

export class PrismaBookmarkRepository implements BookmarkRepository {
  /** ON CONFLICT DO NOTHING — 넣은 행 수로 새로 담았는지 안다(`prisma-database.md` 경합 규칙) */
  async add(userId: string, newsId: string): Promise<boolean> {
    const { count } = await prisma.newsBookmark.createMany({ data: [{ userId, newsId }], skipDuplicates: true });
    return count > 0;
  }

  /**
   * 유니크 키로 바로 지운다.
   *
   * 원문은 `findUnique` → `delete({ id })` 두 번 왕복했다. `deleteMany` 는 지운 행 수를
   * 주므로 **없었다는 사실을 왕복 한 번으로 알 수 있다.**
   */
  async remove(userId: string, newsId: string): Promise<boolean> {
    const { count } = await prisma.newsBookmark.deleteMany({
      where: { userId, newsId },
    });
    return count > 0;
  }

  async listArticles(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [bookmarks, total] = await Promise.all([
      prisma.newsBookmark.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          news: {
            select: {
              id: true,
              title: true,
              summary: true,
              url: true,
              imageUrl: true,
              source: true,
              author: true,
              symbols: true,
              sentiment: true,
              publishedAt: true,
            },
          },
        },
      }),
      prisma.newsBookmark.count({ where: { userId } }),
    ]);

    return {
      articles: bookmarks.map((b) => b.news) as ArticleSummary[],
      total,
    };
  }
}
