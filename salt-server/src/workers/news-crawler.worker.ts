import { contextUseCases } from "../composition";
import { logger } from "../shared/config/logger";
import { onWake, startWakeWatch } from "../shared/infrastructure/wake";
import { recordRun, startRunLedger } from "../shared/infrastructure/runLedger";
import { prismaRunLedgerDeps } from "../shared/infrastructure/runLedgerStore";
import { reportRun } from "../shared/lib/runReport";

/** 회차 하나를 실행 원장에 남기며 돌고 결과를 돌려준다(`SRV-REQ-066`) — 실패는 원장에 남긴 뒤 다시 던진다 */
const recorded = async <T>(name: string, task: () => Promise<T>): Promise<T> => {
  let out!: T;
  await recordRun(name, async () => {
    out = await task();
  });
  return out;
};

/**
 * 워커는 **스케줄만** 갖는다 (FR-5). 수집 절차는 `news` 컨텍스트의 유스케이스이고,
 * 같은 유스케이스를 관리자 HTTP(`POST /api/news/admin/crawl`)도 부른다.
 *
 * 잠든 동안 빈 날 메우기(`SRV-REQ-057` FR-8)는 정기 회차(기동 · 매시 · 깸)가 같이 부른다 — 판정은 정기 수집 **전**, 메우기는 뒤에
 * 기다리지 않고(최대 150요청 ≈ 2분 반 — 깸 구독 다음 순서인 AI 본문 회차를 막지 않게).
 */
const crawlNewsUseCase = contextUseCases.news.crawlNews;
const refillNewsGap = contextUseCases.news.refillNewsGap;
const collectAiBodies = contextUseCases.news.collectAiBodies;
const collectDartDisclosures = contextUseCases.news.collectDartDisclosures;
const collectDartEarnings = contextUseCases.news.collectDartEarnings;
const refetchDartBodies = contextUseCases.news.refetchDartBodies;

/** AI 경로 본문 회차 간격(`SRV-REQ-058` FR-2 — 매체 RSS 5분) */
const AI_BODY_INTERVAL_MS = 5 * 60 * 1000;

class NewsCrawlerWorker {
  private crawlInterval: NodeJS.Timeout | null = null;
  private aiBodyInterval: NodeJS.Timeout | null = null;
  private aiBodyRunning = false;
  private crawling = false;
  stopLedger: (() => Promise<void>) | null = null;

  async start() {
    logger.info('📰 News Crawler Worker started');
    // 실행 원장 — 회차 행을 30초마다 모아 쓴다(`SRV-REQ-066`). 서버와 같은 표, process = news
    this.stopLedger = startRunLedger(prismaRunLedgerDeps, 'news');

    // 시작 시 한번 실행
    await this.crawlNews();

    // 1시간마다 크롤링
    this.crawlInterval = setInterval(
      async () => {
        await this.crawlNews();
      },
      60 * 60 * 1000 // 1시간
    );

    // AI 경로 본문 — 첫 회차는 기사 수집 뒤(오늘 코인 제목이 들어온 다음). 앞 회차가 길면 겹쳐 돌지 않는다
    void this.collectAiBodies();
    this.aiBodyInterval = setInterval(() => void this.collectAiBodies(), AI_BODY_INTERVAL_MS);

    // 깨면 바로 한 번(SRV-REQ-057 FR-6) — 1시간 타이머는 자는 동안 멈춰 깬 뒤 최대 1시간 비었다(11-11 04:27 → 08:27 깸 뒤 무수집)
    onWake('news-crawl', () => this.crawlNews());
    onWake('news-ai-body', () => this.collectAiBodies());
    startWakeWatch();

    logger.info('✅ News Crawler Worker running (interval: 1 hour)');
  }

  /** 1시간 타이머와 깸이 같은 순간에 부른다 — 하나만 돈다(겹치면 검색 요청이 두 배가 되고 저장이 서로 부딪힌다, 2026-12-21) */
  private async crawlNews() {
    if (this.crawling) return;
    this.crawling = true;
    try {
      await this.crawlOnce();
    } finally {
      this.crawling = false;
    }
  }

  private async crawlOnce() {
    const startedAt = new Date();
    const gapDays = await refillNewsGap.due(startedAt).catch((error: any) => {
      logger.warn('[news] 빈 날 판정 실패 — 다음 회차에 다시', { message: String(error?.message ?? '').slice(0, 120) });
      return [] as string[];
    });
    try {
      logger.info('🔄 Starting news crawling...');
      const result = await recorded('news-crawl', async () => {
        const r = await crawlNewsUseCase.execute();
        reportRun({ rows: r.savedCount, note: `한글 ${r.korean} · 영문 ${r.english} · 새로 ${r.savedCount}` });
        // 한글 검색어 열이 모두 빈손이면 수집이 막힌 것이다(차단 · 끊김) — 성공 0건으로 적지 않는다(12-18 16:38 ~ 17:09 네 회차)
        if (r.korean === 0) throw new Error(`한글 기사 0건 — 검색이 전부 실패(영문 ${r.english})`);
        return r;
      });
      logger.info(
        `✅ News crawling completed: ${result.savedCount} saved, ${result.skippedCount} skipped`
      );
      if (gapDays.length === 0 && result.korean > 0) refillNewsGap.markLive(startedAt);
    } catch (error: any) {
      logger.error('❌ News crawling failed:', error.message);
    }
    if (gapDays.length > 0) void this.fillGap(gapDays, startedAt);
  }

  private async fillGap(days: string[], startedAt: Date) {
    try {
      const result = await recorded('news-gap-refill', () => refillNewsGap.fill(days, startedAt));
      if (result) logger.info('[news] 빈 날 메우기 끝', result);
    } catch (error: any) {
      logger.error('[news] 빈 날 메우기 실패 — 다음 회차에 다시', { message: String(error?.message ?? '').slice(0, 200) });
    }
  }

  private async collectAiBodies() {
    if (this.aiBodyRunning) return;
    this.aiBodyRunning = true;
    try {
      // 공시 먼저(1차 원천) — 실패해도 기사 회차는 간다
      const dart = await recorded('news-dart', () => collectDartDisclosures.execute()).catch((error: any) => {
        logger.warn('[news] dart tick failed', { code: error?.code ?? null, message: String(error?.message ?? '').slice(0, 120) });
        return null;
      });
      if (dart?.enabled) logger.info('[news] dart tick', dart);
      // 실적 이력 · 일정(F008 슬라이스 24 2단계) — 실패해도 기사 회차는 간다
      const earnings = await recorded('news-dart-earnings', () => collectDartEarnings.execute()).catch((error: any) => {
        logger.warn('[news] dart earnings tick failed', { code: error?.code ?? null, message: String(error?.message ?? '').slice(0, 120) });
        return null;
      });
      if (earnings?.enabled) logger.info('[news] dart earnings tick', earnings);
      // 깨진 DART 본문 다시 받기(2026-11-17 디코더 고침) — 남은 것이 없으면 호출 0
      const refetch = await recorded('news-dart-refetch', () => refetchDartBodies.execute()).catch((error: any) => {
        logger.warn('[news] dart refetch tick failed', { message: String(error?.message ?? '').slice(0, 120) });
        return null;
      });
      if (refetch && refetch.refetched + refetch.failed > 0) logger.info('[news] dart refetch tick', refetch);
      const tick = await recorded('news-ai-body', async () => {
        const r = await collectAiBodies.execute();
        const failed = r.feeds.failed + r.official.failed;
        reportRun({ rows: r.fetched.ok + r.official.newRows, note: `피드 ${r.feeds.polled} · 본문 ${r.fetched.ok} · 원문 실패 ${r.fetched.failed} · 피드 실패 ${failed}` });
        return r;
      });
      logger.info('[news] ai-body tick', tick);
    } catch (error: any) {
      logger.error('[news] ai-body tick failed', { message: String(error?.message ?? '').slice(0, 200) });
    } finally {
      this.aiBodyRunning = false;
    }
  }

  stop() {
    if (this.aiBodyInterval) clearInterval(this.aiBodyInterval);
    if (this.crawlInterval) {
      clearInterval(this.crawlInterval);
      logger.info('News Crawler Worker stopped');
    }
  }
}

const worker = new NewsCrawlerWorker();

// 시작
worker.start();

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM: Stopping News Crawler Worker');
  worker.stop();
  // 남은 원장 행을 쓰고 나간다 — 2초 넘으면 버린다
  void Promise.race([worker.stopLedger?.() ?? Promise.resolve(), new Promise((r) => setTimeout(r, 2000))]).finally(() => process.exit(0));
});

process.on('SIGINT', () => {
  logger.info('SIGINT: Stopping News Crawler Worker');
  worker.stop();
  // 남은 원장 행을 쓰고 나간다 — 2초 넘으면 버린다
  void Promise.race([worker.stopLedger?.() ?? Promise.resolve(), new Promise((r) => setTimeout(r, 2000))]).finally(() => process.exit(0));
});
