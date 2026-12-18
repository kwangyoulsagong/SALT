import { logger } from "../../shared/config/logger";
import {
  COMPANY_CELL_MAX,
  COMPANY_LOOKBACK_DAYS,
  PANEL_CELL_KEYS_ALL,
  assembleCompanyBrief,
  hasCompanyWindow,
  mergeFilingFacts,
  PANEL_HORIZON_MODE,
  causeTier,
  explanationTier,
  panelMine,
  panelStatus,
  trackTier,
  verdictTier,
  type CoachMode,
  type CoachProfileStore,
  type CompanyBriefView,
  type CompanyFactReader,
  type CompanyFilingReader,
  type CompanySectorLine,
  type CompanySourceProbe,
  type MoveCauseReader,
  type PanelCellKey,
  type PanelCellState,
  type PanelHorizon,
  type PanelMineView,
  type PanelMoveCause,
  type PanelStatus,
  type PanelTier,
  type PortfolioProbe,
  type ScenarioCellView,
  type ScenarioMarket,
  type TradePlanStore,
} from "../domain";
import type { CheckTradeOdds, TradeCheckView } from "./CheckTradeOdds";
import type { GetSymbolCoach, SymbolModeView } from "./GetSymbolCoach";
import type { GetSymbolExplanation, SymbolExplanationView } from "./GetSymbolExplanation";
import type { GetSymbolScenario } from "./GetSymbolScenario";

interface CellBase {
  tier: PanelTier;
  status: PanelStatus;
}

export interface PanelScenarioCell extends ScenarioCellView {
  status: PanelStatus;
}

export interface PanelModeView {
  mode: CoachMode;
  /** 판단 한 줄 — 판단 블록과 같은 값. 판단 읽기가 실패하면 null(성적 칸도 같이 degraded) */
  judgment: {
    action: SymbolModeView["judgment"]["action"];
    label: string;
    headline: string;
    caveats: SymbolModeView["caveats"];
    grade: SymbolModeView["tier"];
    gradeBasis: SymbolModeView["tierBasis"];
  } | null;
  /** 성적 — 적중률 · 표본 · 기준 · 틀렸던 때. 판단 블록 · 해설 3종 문장과 같은 값(`attachJudgmentTrack`) */
  track: CellBase & {
    trackRecord: SymbolModeView["trackRecord"] | null;
    failureCases: SymbolModeView["failureCases"];
  };
  /** 해설 저장본(4단). 저장값 읽기 — 이전 AI 단이면 `asOf` 가 그 시각 */
  explanation: CellBase & { asOf: string | null; view: SymbolExplanationView | null };
}

export interface CoachPanelView {
  symbol: string;
  market: ScenarioMarket;
  generatedAt: string;
  /** 기간 탭 → 판단 모드(성적 · 해설 칸을 고르는 표) */
  horizonMode: Readonly<Record<PanelHorizon, CoachMode>>;
  /** 지평 넷 — 칸마다 `tier` · `status`. 비지 않는다 */
  scenario: { horizons: PanelScenarioCell[]; disclaimer: string };
  /** 점검 한 줄(사기 전) — 서버 문장 그대로 */
  verdict: CellBase & { check: TradeCheckView | null };
  cause: CellBase & { cause: PanelMoveCause | null };
  /**
   * 회사 사정(FR-12 · F017 v4 2d) — 추출 사실(공시 · 기사)과 원인 칸 업종 근거. 사실이 없으면 빈 칸들 + 단 둘 중 하나(`SRV-REQ-261`):
   * 쓸 수 있는 원천은 있는데 사실이 없으면 `defect` · `degraded`(화면은 "확인된 사실이 아직 없어요"), 원천이 365일 안에 하나도 없으면
   * `none` · `empty`(화면은 차분한 안내 — 결함 아님). 읽기 실패면 `brief: null` · `degraded`
   */
  company: CellBase & { brief: CompanyBriefView | null };
  modes: { scalp: PanelModeView; longTerm: PanelModeView };
  /**
   * 내 기준(FR-15) — 보유가 없으면 null. 나만 보인다(토큰의 사용자). 보유 · 계획을 못 읽었으면 `degraded` + `view: null` —
   * "보유 없음"으로 접지 않는다
   */
  mine: { status: PanelStatus; view: PanelMineView | null } | null;
  /** 상태 점검(`OPS-004`)이 세는 칸 표 — 위 칸들의 단을 한 줄씩 */
  cells: PanelCellState[];
}

export interface GetCoachPanelDeps {
  scenario: Pick<GetSymbolScenario, "execute">;
  check: Pick<CheckTradeOdds, "execute">;
  judgment: Pick<GetSymbolCoach, "execute">;
  explanation: Pick<GetSymbolExplanation, "executeModes">;
  causes: MoveCauseReader;
  profiles: Pick<CoachProfileStore, "findByUser">;
  portfolio: Pick<PortfolioProbe, "getHolding">;
  tradePlans: Pick<TradePlanStore, "listOwned">;
  companyFacts: CompanyFactReader;
  /** 공시 목록 사실(F017 v4 2b+) — 국내만 */
  companyFilings: CompanyFilingReader;
  /** 회사 사정 원천 유무(`SRV-REQ-261`) — 사실이 없을 때만 묻는다. 실패하면 모름(결함 쪽) */
  companySources: CompanySourceProbe;
  now?: () => Date;
}

/** 시세를 못 읽어 시장을 모를 때 — 6자리 숫자는 국내 종목 코드(검색 · 라벨과 같은 규칙) */
const guessMarket = (symbol: string): ScenarioMarket => (/^\d{6}$/.test(symbol) ? "kr" : "crypto");

/** 패널 한 번이 이보다 오래 걸리면 칸별 시간을 남긴다 — BFF 예산(400ms)의 절반. 재기동 뒤 504 를 칸까지 좁히려고(2026-11-17) */
export const PANEL_SLOW_MS = 200;

const settle = async <T>(
  what: string,
  symbol: string,
  run: () => Promise<T>,
  timings?: Record<string, number>,
): Promise<T | null> => {
  const started = performance.now();
  try {
    return await run();
  } catch (error) {
    logger.warn(`패널 ${what} 읽기 실패 — 그 칸만 결함`, { symbol, error: String(error) });
    return null;
  } finally {
    if (timings) timings[what] = Math.round(performance.now() - started);
  }
};

const cell = (tier: PanelTier): CellBase => ({ tier, status: panelStatus(tier) });

/** 한 종목이 읽을 사실 상한 — 창(365일) 안 칸 넷 · 같은 사실 겹침을 걸러도 남게 */
const COMPANY_FACT_LIMIT = 60;
/** KST 오늘 0시(UTC 시각) — '오늘' 칸 */
const kstTodayStart = (now: Date) => {
  const kst = new Date(now.getTime() + 9 * 3_600_000);
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - 9 * 3_600_000);
};
/** 원인 칸의 업종 근거(지수 · 폭)를 회사 사정 '업계' 줄로 — 새로 읽지 않는다 */
const sectorLines = (cause: PanelMoveCause | null): CompanySectorLine[] =>
  (cause?.causes ?? [])
    .flatMap((c) => c.evidence)
    .filter((e) => e.kind === "sector_index" || e.kind === "sector_breadth")
    .slice(0, COMPANY_CELL_MAX)
    .map((e) => ({ text: e.compare ? `${e.value} · ${e.compare}` : e.value, source: e.source, at: e.at }));

/**
 * 한 장 패널 한 번 응답(F017 v4 순서 1d · `SRV-REQ-053` FR-13).
 *
 * 화면이 칸마다 따로 부르던 다섯 경로(시나리오 · 점검 · 판단 · 해설 · 왜 움직였나)를 **같은 유스케이스 그대로** 한 번에 조립한다 —
 * 새 계산 0, 칸마다 어느 단을 썼는지(`coachPanel.ts`)만 더한다. 저장값만 읽는다(LLM · 외부 호출 0).
 *
 * - 한 칸 실패가 패널을 비우지 않는다 — 그 칸만 `defect` · `degraded`, 응답은 200
 * - 시장(코인 · 국내)은 시나리오가 시세로 정한다. 원인 · 내 기준은 그 뒤에 이어 읽고, 나머지는 같이 읽는다
 * - 해설은 두 모드 모두(기간 탭이 모드를 바꾼다 — 탭마다 다시 부르지 않게)
 */
export class GetCoachPanel {
  constructor(private readonly deps: GetCoachPanelDeps) {}

  async execute(user: { userId: string; email?: string }, rawSymbol: string): Promise<CoachPanelView> {
    const symbol = rawSymbol.trim().toUpperCase();
    const startedAt = performance.now();
    const timings: Record<string, number> = {};
    const now = this.deps.now?.() ?? new Date();

    const scenarioP = settle("시나리오", symbol, () => this.deps.scenario.execute(user, symbol), timings);
    const marketP = scenarioP.then((s) => s?.market ?? guessMarket(symbol));
    const since = new Date(now.getTime() - COMPANY_LOOKBACK_DAYS * 24 * 3_600_000);
    const [scenario, check, judgment, explanations, cause, mine, facts] = await Promise.all([
      scenarioP,
      settle("점검", symbol, () => this.deps.check.execute(user.userId, { symbol, side: "buy" }), timings),
      settle("판단", symbol, () => this.deps.judgment.execute(user.userId, { symbol, viewerEmail: user.email }), timings),
      settle("해설", symbol, () => this.deps.explanation.executeModes(symbol, ["scalp", "long_term"]), timings),
      marketP.then((market) => settle("원인", symbol, () => this.deps.causes.cause(market, symbol), timings)),
      marketP.then((market) => settle("내 기준", symbol, () => this.mine(user.userId, symbol, market), timings)),
      settle("회사 사정", symbol, async () => {
        const merged = mergeFilingFacts(
          await this.deps.companyFacts.recent(symbol, since, COMPANY_FACT_LIMIT),
          // 공시 목록 실패는 목록 몫만 — 추출 사실은 그대로 싣는다
          await this.deps.companyFilings.recent(symbol, since, COMPANY_FACT_LIMIT).catch((error: unknown) => {
            logger.warn("패널 공시 목록 읽기 실패 — 추출 사실만", { symbol, error: String(error) });
            return [];
          }),
        );
        // 창 안 사실이 없을 때만 원천 유무를 묻는다(사실이 있는 종목은 쿼리 0). 못 읽으면 모름 → 결함 쪽(없음으로 접지 않는다)
        const allowedSource = hasCompanyWindow(merged, now)
          ? true
          : await this.deps.companySources.withAllowedSource([symbol], since).then(
              (found) => found.has(symbol),
              (error: unknown) => {
                logger.warn("패널 회사 사정 원천 읽기 실패 — 결함으로", { symbol, error: String(error) });
                return null;
              },
            );
        return { facts: merged, allowedSource };
      }, timings),
    ]);
    const totalMs = Math.round(performance.now() - startedAt);
    if (totalMs >= PANEL_SLOW_MS) logger.warn("패널 느림", { symbol, totalMs, cells: timings });
    const market = await marketP;
    const [scalpExplain, longExplain] = explanations ?? [null, null];

    const horizons: PanelScenarioCell[] = scenario
      ? scenario.horizons.map((h) => ({ ...h, status: panelStatus(h.tier) }))
      : [];
    const verdict = { ...cell(check ? verdictTier(check.status) : "defect"), check };
    const causeCell = { ...cell(causeTier(cause ? (cause.causes[0]?.strength ?? "none") : null)), cause };
    const assembled = facts ? assembleCompanyBrief(facts.facts, sectorLines(cause), now, kstTodayStart(now), facts.allowedSource) : null;
    const company = assembled
      ? { ...cell(assembled.tier), brief: assembled.brief }
      : { tier: "defect" as const, status: "degraded" as const, brief: null };
    const modes = {
      scalp: this.modeView("scalp", judgment?.modes.scalp ?? null, scalpExplain),
      longTerm: this.modeView("long_term", judgment?.modes.longTerm ?? null, longExplain),
    };

    // 시나리오를 못 읽었으면 지평 넷 모두 결함으로 센다(칸 표가 줄지 않게)
    const scenarioTiers: Record<PanelHorizon, PanelTier> = { "1h": "defect", "4h": "defect", "1d": "defect", "5d": "defect" };
    for (const h of horizons) scenarioTiers[h.horizon] = h.tier;
    const tierOf: Record<PanelCellKey, PanelTier> = {
      "scenario.1h": scenarioTiers["1h"],
      "scenario.4h": scenarioTiers["4h"],
      "scenario.1d": scenarioTiers["1d"],
      "scenario.5d": scenarioTiers["5d"],
      verdict: verdict.tier,
      cause: causeCell.tier,
      company: company.tier,
      "track.scalp": modes.scalp.track.tier,
      "track.long_term": modes.longTerm.track.tier,
      "explanation.scalp": modes.scalp.explanation.tier,
      "explanation.long_term": modes.longTerm.explanation.tier,
    };

    return {
      symbol,
      market,
      generatedAt: now.toISOString(),
      horizonMode: PANEL_HORIZON_MODE,
      scenario: { horizons, disclaimer: scenario?.disclaimer ?? "" },
      verdict,
      cause: causeCell,
      company,
      modes,
      mine: mine === "none" ? null : mine === null ? { status: "degraded", view: null } : { status: "ok", view: mine },
      // 칸 표 순서는 한 곳(`PANEL_CELL_KEYS_ALL`) — 상태 점검(OPS-004)이 같은 줄을 센다
      cells: PANEL_CELL_KEYS_ALL.map((key) => ({ key, tier: tierOf[key], status: panelStatus(tierOf[key]) })),
    };
  }

  private modeView(mode: CoachMode, view: SymbolModeView | null, explanation: SymbolExplanationView | null): PanelModeView {
    const explainTier = explanation ? explanationTier(explanation.tier) : "defect";
    return {
      mode,
      judgment: view
        ? {
            action: view.judgment.action,
            label: view.judgment.label,
            headline: view.judgment.headline,
            caveats: view.caveats,
            grade: view.tier,
            gradeBasis: view.tierBasis,
          }
        : null,
      track: {
        ...cell(view ? trackTier(view.trackRecord) : "defect"),
        trackRecord: view?.trackRecord ?? null,
        failureCases: view?.failureCases ?? [],
      },
      explanation: {
        ...cell(explainTier),
        // 이전 AI 단만 멈춘 값 — 그 시각을 화면이 말한다
        asOf: explanation && explanation.tier === "previous" ? explanation.generatedAt : null,
        view: explanation,
      },
    };
  }

  /** 내 기준 — 보유 · 최근 매수 계획 · 매입가 숨김. 셋 다 이 사용자 것만(userId 조건) */
  private async mine(userId: string, symbol: string, market: ScenarioMarket): Promise<PanelMineView | "none"> {
    const holding = await this.deps.portfolio.getHolding(userId, symbol, market === "kr" ? "kr_stock" : "crypto");
    if (!holding || !(holding.totalQuantity > 0)) return "none";
    const [profile, plans] = await Promise.all([
      this.deps.profiles.findByUser(userId),
      this.deps.tradePlans.listOwned(userId, { symbol, limit: 5 }),
    ]);
    // 최신 매수 계획 — 손절 · 목표가를 적은 것만(빈 계획은 선이 아니다)
    const plan = plans.find((p) => p.side === "buy" && (p.stopPrice !== null || p.targetPrice !== null)) ?? null;
    return (
      panelMine({
      holding: {
        quantity: holding.totalQuantity,
        averageBuyPrice: holding.averageBuyPrice,
        unrealizedProfit: holding.unrealizedProfit,
        unrealizedProfitRate: holding.unrealizedProfitRate,
      },
      price: holding.currentPrice > 0 ? holding.currentPrice : null,
      plan: plan ? { stopPrice: plan.stopPrice?.toNumber() ?? null, targetPrice: plan.targetPrice?.toNumber() ?? null } : null,
      hidePurchasePrice: profile?.hidePurchasePrice === true,
      }) ?? "none"
    );
  }
}
