import { startLoopWatch } from "./shared/infrastructure/loopWatch";
import { runAsBatch } from "./shared/infrastructure/prisma";
import { startRunLedger } from "./shared/infrastructure/runLedger";
import { prismaRunLedgerDeps } from "./shared/infrastructure/runLedgerStore";
import express, { Application, Request, Response, NextFunction } from "express";
import { createDataClassificationRouter, createMyDataRouter } from "./composition.mydata";
import cors from "cors";
import helmet from "helmet";
import { errorMiddleware } from "./shared/presentation/errorMiddleware";
import { healthRouter } from "./shared/presentation/healthRouter";
import { loggerMiddleware } from "./shared/presentation/loggerMiddleware";
import { setupSwagger } from "./shared/config/swagger";
import { NotFoundError } from "./shared/presentation/httpErrors";
import { DORMANT_PATHS, goneMiddleware } from "./shared/presentation/goneMiddleware";
import { InvestmentInsightWorker } from "./workers/investment-insight.worker";
import { startMarketWorkers } from "./workers/market.worker";
import { startKrStockWorkers } from "./workers/kr-stock.worker";
import { ForecastRunnerWorker } from "./workers/forecast-runner.worker";

// 이관된 컨텍스트의 라우터는 조립 지점에서 온다 (`composition.ts`)
import { contextRouters, contextUseCases } from "./composition";
import { runGuarded, schedule } from "./shared/infrastructure/scheduler";
import { onWake, startWakeWatch } from "./shared/infrastructure/wake";

// Routes (이관 전 모듈)
import investmentInsightRoutes from "./modules/investment-insight/investment-insight.routes";

const app: Application = express();

/**
 * 주기 작업 등록 — **HTTP 가 열린 뒤 `server.ts` 가 부른다**. 예전엔 이 파일을 import 하는 순간(DB 연결 · listen 전) 부팅 회차가 한꺼번에
 * 돌아 첫 요청들이 줄을 섰다(재기동 직후 판단 상세 504, 2026-11-09 `DB-REQ-017`). 스케줄과 락은 워커가, 절차는 유스케이스가 갖는다
 * (`server-architecture.md` §7)
 */
export const startWorkers = () =>
  // 배치 풀로 — 여기서 등록한 cron · 타이머 · 부팅 실행은 전부 배치 맥락을 물려받아 화면 요청과 연결 풀을 나눈다(2026-11-17 재기동 뒤 504)
  runAsBatch(() => {
    // 실행 원장(SRV-REQ-066) — 회차 행을 30초마다 모아 배치 풀로 쓴다. 등록보다 먼저 붙여 부팅 회차도 남긴다
    const stopLedger = startRunLedger(prismaRunLedgerDeps, "server");
    process.once("SIGTERM", () => void stopLedger());
    process.once("SIGINT", () => void stopLedger());
    // 이벤트 루프 막힘 감시 — 막힌 창마다 그때 돌던 작업 이름을 남긴다(2026-11-17 재기동 뒤 504)
    startLoopWatch();
    // `market` 의 주기 작업 넷
    startMarketWorkers();
    // 국내 주식(F011) — 키가 없으면 등록하지 않는다
    startKrStockWorkers();
    // 깸 따라잡기(SRV-REQ-057 FR-6) — 지표는 맨 뒤 한 번(코인 · 국내 봉이 다 들어온 뒤). 구독 순서 = 실행 순서
    onWake("technical-indicators", () =>
      runGuarded("technical-indicators", () => contextUseCases.market.refreshTechnicalIndicators.execute())
    );
    startWakeWatch();
    // 3종 결함 10분 줄(SRV-REQ-053 FR-8) — 상태 점검(OPS-003)이 읽는다
    schedule("coach-triad-gaps", "*/10 * * * *", () => {
      contextUseCases.coach.reportTriadGaps.execute();
    });

    const insightsWorker = new InvestmentInsightWorker();
    insightsWorker.start();

    // F008 전망 배치 — 부팅 · 매시 트리거만(판단은 배치가 한다). 개발 환경 기본 켬
    const forecastRunner = new ForecastRunnerWorker();
    forecastRunner.start();
    process.once("SIGTERM", () => forecastRunner.stop());
    process.once("SIGINT", () => forecastRunner.stop());
  });

// Security
app.use(helmet());
app.use(cors());

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Custom middleware
app.use(loggerMiddleware);

// Swagger Documentation
setupSwagger(app);

// Health check — 서버 자신의 상태만 답한다 (`ddd-shared.md` §5)
app.use(healthRouter);

// 동면 경로 — 404 가 아니라 410 (`SRV-REQ-009` FR-7 · 8). 살아 있는 라우터 안의 경로
// (`/api/users/points` 등)를 가리려면 라우터보다 먼저 와야 한다
app.use([...DORMANT_PATHS], goneMiddleware);

// API Routes
// 내 데이터(서버 S3c) — `/api/investment` 라우터보다 먼저(같은 머리)
app.use("/api/investment/me/data", createMyDataRouter());
app.use("/api/investment/me/data-classification", createDataClassificationRouter());
app.use("/api/investment", contextRouters.investment);
app.use("/api/portfolio", contextRouters.portfolio);
app.use("/api/news", contextRouters.news);
app.use("/api/market-intelligence", contextRouters.marketIntelligence);
app.use("/api/market/kr", contextRouters.krStock);
app.use("/api/investment-insight", investmentInsightRoutes);
app.use("/api/ai-coach", contextRouters.aiCoach);
app.use("/api/trade-preflight", contextRouters.tradePreflight);
app.use("/api/behavior-coach", contextRouters.behaviorCoach);
app.use("/api/profit-plan", contextRouters.profitPlan);
app.use("/api/signal-performance", contextRouters.signalPerformance);
app.use("/api/coach", contextRouters.coachReport);
// 코치 대화(F006 C절) — 같은 접두사, 경로가 겹치지 않는다(`/messages` · `/conversations`)
app.use("/api/coach", contextRouters.coachConversation);

// 404 handler
app.use((req: Request, res: Response, next: NextFunction) => {
  next(new NotFoundError(`Route ${req.originalUrl} not found`));
});

// Error handler (must be last)
app.use(errorMiddleware);

export default app;
