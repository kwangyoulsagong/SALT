import { InvestmentInsightService } from "../modules/investment-insight/investment-insight.service";
import { WhaleSignalService } from "../modules/investment-insight/whale-signal.service";
import { PortfolioRebalanceService } from "../modules/investment-insight/portfolio-rebalance.service";
import { RiskAlertService } from "../modules/investment-insight/risk-alert.service";

// 이관된 컨텍스트의 유스케이스는 조립 지점에서 온다 (`composition.ts`).
// 워커는 **스케줄과 락만** 갖고 절차는 유스케이스에 있다 (`server-architecture.md` §7).
import { contextUseCases } from "../composition";
import { runGuarded, schedule } from "../shared/infrastructure/scheduler";
import { reportRun } from "../shared/lib/runReport";

export class InvestmentInsightWorker {
  private insightService = new InvestmentInsightService();
  private whaleService = new WhaleSignalService();
  private portfolioRebalanceService = new PortfolioRebalanceService();
  private riskService = new RiskAlertService();
  private coach = contextUseCases.coach;

  private running = false;
  /** 이 회차에서 건너뛴 단계. 부분 성공을 성공으로 적지 않기 위한 것이다. */
  private failures: string[] = [];

  start() {
    console.log("🚀 Investment Insight Worker started");

    // 10분마다 · 부팅 때 한 번. 공용 스케줄러로(SRV-REQ-271) — 맨 cron 이라 실행 원장에 없었고, 덮개를 닫은 하루(12-19) 내내
    // 정각에 깨어 있지 않아 한 번도 안 돌아 판단 원장이 통째로 비었다. 깨면 놓친 회차를 한 번 돈다(단계마다 멱등)
    schedule("investment-insight", "*/10 * * * *", () => this.run(), { catchUp: true });
    void runGuarded("investment-insight", () => this.run());

    // 해설 스냅샷 (F017 v2 단계 3 · SRV-REQ-053 FR-3). LLM 을 부르는 작업이라 DB 만 훑는 10분 회차와 **따로** 돈다
    // (performance-server.md §6 — 앞의 것이 수십 초를 잡으면 뒤가 기다린다). :05 · :15 … — 판단 스냅샷 회차(:00 …) 뒤.
    // 지문이 바뀐 종목만 만들고 회차 상한이 있다. 부팅 때 한 번 — 재기동 직후 화면이 템플릿에 오래 머물지 않게(15초 뒤 startWorkers)
    // 오늘 등락 한 줄(③ — F016 단계 D · SRV-REQ-052)도 같은 LLM 회차에서 해설 **뒤에** 순서대로 — 두 배치가 로컬 CLI · 상한을 동시에 쓰지 않는다
    const generateExplanations = async () => {
      const r = await this.coach.generateExplanationSnapshots.execute();
      console.log(
        `🗒️ Explanation snapshots — 후보 ${r.candidates} · 생성 ${r.generated} · 같음 ${r.unchanged} · 실패 ${r.failed}` +
          ` · 사실 없음 ${r.noFacts} · 다음 회차 ${r.deferred}`
      );
      const m = await this.coach.generateMoveSummaries.execute();
      console.log(
        `🧾 Move summaries — 후보 ${m.candidates} · 생성 ${m.generated} · 검사 막음 ${m.blocked} · 건너뜀 ${m.skipped}` +
          ` · 실패 ${m.failed} · 다음 회차 ${m.deferred}`
      );
      // 사실 추출(F017 v4 2c · SRV-REQ-053 FR-14) — 같은 LLM 회차에서 한 줄 뒤에. 상한은 앞 두 배치가 남겨 둔 몫까지
      const f = await this.coach.extractArticleFacts.execute();
      console.log(
        `🧩 Article facts — 후보 ${f.candidates} · 추출 ${f.extracted} · 사실 ${f.facts} · 버림 ${f.dropped} · 실패 ${f.failed} · 다음 회차 ${f.deferred}`
      );
    };
    schedule("explanation-snapshots", "5-59/10 * * * *", generateExplanations);
    void runGuarded("explanation-snapshots", generateExplanations);

    // 게이지 적중률 (F004 · B9). 입력이 일봉이라 **일 1회**면 된다 — 10분 회차에 넣지 않는다.
    // 부팅 때도 한 번 돈다: 서버가 매일 그 시각 전에 재기동되면 영영 비어 있게 된다
    // 패널 칸 채움 실측(OPS-004 FR-3) — 장중 한 번 · 장 뒤 한 번(KST). 놓치면 깨어난 자리에서 한 번
    const measurePanelCells = async () => {
      const r = await this.coach.measurePanelCells.execute();
      console.log(
        `🧮 Panel cells — 종목 ${r.symbols} · 칸 ${r.rows} · 결함 ${r.defects} · 멈춘 종목 ${r.stale} · 새 종목 ${r.newSymbols} · 패널 실패 ${r.failed}`
      );
    };
    schedule("panel-cell-check", "30 12,16 * * *", measurePanelCells, { timezone: "Asia/Seoul", catchUp: true });

    // 원인 스냅샷(F017 v4 5a · SRV-REQ-053 FR-18) — 코인 하루 끝 직전(08:40) · 국내 장 뒤(16:40) KST. 찍는 창 밖이면 유스케이스가
    // 아무것도 안 한다(놓친 날은 빈 날 — 다른 시각 값으로 메우지 않는다). 깨어난 자리 한 번도 같은 창 규칙
    const recordMoveCauses = async () => {
      const r = await this.coach.recordMoveCauses.execute();
      const open = Object.entries(r.markets).map(([m, d]) => `${m} ${d}`).join(" · ") || "창 닫힘";
      console.log(`🧭 Move causes — ${open} · 종목 ${r.symbols} · 새 행 ${r.recorded} · 같음 ${r.unchanged} · 없음 ${r.skipped} · 실패 ${r.failed}`);
    };
    schedule("move-cause-snapshot", "40 8,16 * * *", recordMoveCauses, { timezone: "Asia/Seoul", catchUp: true });

    const refreshGauges = async () => {
      const result = await this.coach.refreshGaugeTrackRecords.execute();
      console.log(`📏 Gauge track records refreshed — ${result.records}줄`);
    };
    schedule("gauge-track-records", "20 0 * * *", refreshGauges);
    refreshGauges().catch((error) =>
      console.error("❌ Gauge track records 부팅 실행 실패:", error)
    );

    // 준수 판정 · 결정 결과 (F009 슬라이스 4). 입력이 일봉 종가 + 수동 입력 거래라 하루 4번이면 충분하다.
    // 6시간마다 :35 — 전망 러너(매시 :05)가 새 일봉을 넣은 뒤이고, 서버 TZ 가 KST 든 UTC 든 하루 안에 새 봉을 본다.
    // 멱등이라 부팅 때도 돈다
    const evaluateDecisions = async () => {
      const users = (await this.coach.listCoachedUsers.execute()).map((id) => ({ id }));
      const totals = { outcomes: 0, removed: 0, truncated: 0, failed: 0, unmatchedSells: 0, chasingUnknown: 0 };
      const labels: Record<string, number> = {};
      for (const { id } of users) {
        try {
          const result = await this.coach.evaluateTradeDecisions.execute(id);
          if (result.status === "truncated") totals.truncated += 1;
          totals.outcomes += result.outcomes;
          totals.removed += result.removed;
          totals.unmatchedSells += result.unmatchedSells;
          totals.chasingUnknown += result.chasingUnknown;
          for (const [label, count] of Object.entries(result.labels)) labels[label] = (labels[label] ?? 0) + count;
        } catch (error) {
          // 한 사용자의 실패가 다른 사용자를 막지 않는다. 그 사용자는 직전 결과가 남는다
          totals.failed += 1;
          console.error(`❌ Trade decisions 판정 실패 — user ${id}:`, error);
        }
      }
      console.log(`⚖️ Trade decisions evaluated — ${JSON.stringify({ users: users.length, ...totals, labels })}`);
    };
    schedule("coach-trade-decisions", "35 */6 * * *", evaluateDecisions);
    evaluateDecisions().catch((error) =>
      console.error("❌ Trade decisions 부팅 실행 실패:", error)
    );

    // 월간 복기 (F009 슬라이스 6). 지난달(KST) 것이 없는 사용자만 만든다 — 있으면 읽고 끝이라 매일 돌아도 한 벌이다.
    // 월초 하루가 아니라 매일 도는 이유: 서버가 1일에 내려가 있었으면 그달 복기가 첫 조회 때까지 비기 때문이다.
    // 06:40 — 준수 판정(:35, 6시간마다)의 새 결과 뒤. 부팅 때도 돈다
    // 자산군마다 한 벌(F011 FR-48) — 국내 거래가 없는 사용자는 국내판이 `no_ledger` 로 끝난다
    const buildMonthlyReviews = async () => {
      const users = (await this.coach.listCoachedUsers.execute()).map((id) => ({ id }));
      const counts: Record<string, number> = { failed: 0 };
      for (const { id } of users) {
        for (const assetType of ["crypto", "kr_stock"] as const) {
          try {
            // 달을 주지 않으면 KST 지난달이다
            const result = await this.coach.buildMonthlyReview.execute(id, undefined, assetType);
            const status = result.status === "ok" ? (result.created ? "created" : "existing") : result.status;
            const key = `${assetType}.${status}`;
            counts[key] = (counts[key] ?? 0) + 1;
          } catch (error) {
            counts.failed += 1;
            console.error(`❌ Monthly review 생성 실패 — user ${id} · ${assetType}:`, error);
          }
        }
      }
      console.log(`🗓️ Monthly reviews (지난달) — ${JSON.stringify({ users: users.length, ...counts })}`);
    };
    schedule("coach-monthly-reviews", "40 6 * * *", buildMonthlyReviews);
    buildMonthlyReviews().catch((error) =>
      console.error("❌ Monthly reviews 부팅 실행 실패:", error)
    );
  }

  /**
   * 단계 하나. **실패해도 회차를 중단시키지 않는다.**
   *
   * 원문은 여섯 단계를 `try` 하나로 감쌌다. 그래서 2단계(고래 신호)가 던지면
   * 3~6단계가 **한 번도 실행되지 않았다** — 실측으로 확인했다(`SRV-REQ-006` §14).
   * 단계들은 서로 독립이고 각자 upsert 로 멱등하다. 한 단계의 실패가 나머지를
   * 날리는 것은 `workers-external.md`("반복 작업은 실패해도 다음 실행 가능성을
   * 남긴다")가 금지하는 모양이다.
   */
  private async step(label: string, run: () => Promise<unknown>) {
    console.log(label);

    try {
      await run();
    } catch (error) {
      console.error(`❌ ${label} 실패 — 이 단계만 건너뛴다:`, error);
      this.failures.push(label);
    }
  }

  /**
   * 사용자별 작업. **한 사용자의 실패가 다른 사용자를 막지 않는다.**
   *
   * `Promise.all` 은 첫 실패에서 거부되므로 나머지 사용자의 결과가 버려진다.
   */
  private async forEachUser(
    label: string,
    userIds: string[],
    run: (userId: string) => Promise<unknown>
  ) {
    console.log(label);

    const results = await Promise.allSettled(userIds.map(run));
    const failed = results.filter((r) => r.status === "rejected");

    if (failed.length > 0) {
      console.error(
        `❌ ${label} — ${failed.length}/${userIds.length}명 실패:`,
        (failed[0] as PromiseRejectedResult).reason
      );
      this.failures.push(`${label} (${failed.length}명)`);
    }
  }

  private async run() {
    if (this.running) {
      console.log("⚠️ Insight worker already running, skipping...");
      return;
    }

    this.running = true;
    this.failures = [];

    try {
      await this.step("📊 Generating Smart Buy Zones...", () =>
        this.insightService.generateSmartBuyZone()
      );

      await this.step("🐋 Generating Whale Signals...", () =>
        this.whaleService.generateWhaleSignals()
      );

      await this.step("📰 Analyzing news sentiment...", () =>
        this.coach.analyzeNewsSentiment.execute()
      );

      // 종목 판단 스냅샷 (F004 · D11). 10분마다 돌지만 **관찰 기간이 지난 조합만** 쓴다 —
      // 단타는 종목당 하루 1건, 장기는 30일에 1건(B39). 사후 판정도 만기가 된 것만 본다.
      await this.step("🎯 Snapshotting symbol judgments...", async () => {
        const result = await this.coach.snapshotSymbolJudgments.execute();
        console.log(
          `   추적 ${result.tracked} · 기록 ${result.written}` +
            (result.skippedNoPrice.length
              ? ` · 현재가 없음 ${result.skippedNoPrice.join(",")}`
              : "")
        );
      });

      // 예측 원장 (F010 슬라이스 1). 추적 종목 × 두 모드를 **하루 한 번** 전부 — 규칙 항목별 IC 의 표본이다.
      // 그날 이미 발행한 조합은 재료도 다시 모으지 않는다
      await this.step("📒 Publishing judgment ledger...", async () => {
        const result = await this.coach.publishJudgmentLedger.execute();
        console.log(
          `   추적 ${result.tracked} · 발행 ${result.written}` +
            (result.skippedNoPrice.length
              ? ` · 현재가 없음 ${result.skippedNoPrice.join(",")}`
              : "")
        );
      });

      await this.step("🧾 Evaluating matured judgments...", async () => {
        const result = await this.coach.evaluateSymbolJudgments.execute();
        console.log(
          `   판정 ${result.evaluated} · 종가 대기 ${result.waitingForPrice}`
        );
      });

      // 저장 추천 스냅샷 채점 (F010 슬라이스 0). 스냅샷은 추천 생성이 남기고, 30일 지난 것만 여기서 매긴다
      await this.step("🧾 Evaluating matured recommendations...", async () => {
        const result = await this.coach.evaluateCoachRecommendations.execute();
        console.log(
          `   판정 ${result.evaluated} · 종가 대기 ${result.waitingForPrice}`
        );
      });

      // 대상 = 거래 · 계획 · 결과가 있는 사람(서버 S3b — `users` 는 identity). 보유 0 인 사람의 리밸런스는 빈 목록이었다
      const userIds = await this.coach.listCoachedUsers.execute();

      await this.forEachUser(
        "⚖️ Generating Rebalance Insights...",
        userIds,
        (userId) => this.portfolioRebalanceService.generateRebalance(userId)
      );

      // 행동 분석(과매매 · 패닉 · 추격)은 여기서 돌지 않는다 — 알림이 아니라 측정이다(FEATURE-009 FR-21).
      // 행동 코치 · 코치 상세 · 추천 점수가 요청 때 센다(`AnalyzeTradingBehavior`).

      await this.forEachUser("⚠️ Generating Risk Alerts...", userIds, (userId) =>
        this.riskService.generateRiskAlerts(userId)
      );

      // 코치는 앞 단계가 만든 인사이트를 읽으므로 마지막이다.
      await this.forEachUser("🤖 Generating AI Coach...", userIds, (userId) =>
        this.coach.generateRecommendation.execute(userId)
      );

      if (this.failures.length === 0) {
        console.log("✅ Investment insights generated successfully");
      } else {
        // **부분 성공을 성공으로 적지 않는다.** 무엇이 빠졌는지 남긴다.
        reportRun({ note: `건너뛴 단계 ${this.failures.length} — ${this.failures.join(", ").slice(0, 200)}` });
        console.warn(
          `⚠️ Investment insights 부분 완료 — 건너뛴 단계: ${this.failures.join(", ")}`
        );
      }
    } catch (error) {
      // 여기 오는 것은 단계 밖의 실패(사용자 목록 조회)뿐이다.
      console.error("❌ Investment insight worker error:", error);
      throw error;
    } finally {
      this.running = false;
    }
  }
}
