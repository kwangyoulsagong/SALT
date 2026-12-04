import { z } from "zod";

import {
  EXPLANATION_HISTORY_DEFAULT,
  EXPLANATION_HISTORY_MAX,
  JUDGMENT_FEEDBACK_REASON_CODES,
  JUDGMENT_FEEDBACK_VERDICTS,
  PreflightMode,
} from "../../domain";

/**
 * `coach` 의 요청 스키마.
 *
 * 다섯 경로(`/ai-coach` · `/behavior-coach` · `/profit-plan` · `/trade-preflight` ·
 * `/signal-performance`)가 한 컨텍스트로 합쳐지면서 DTO 도 한 파일이 됐다.
 * 원문에서는 모듈마다 `*.dto.ts` 가 있었고 `mode` enum 이 **세 곳에 복사**돼 있었다.
 */

export const coachModeSchema = z.enum(["scalp", "long_term"]);

export const getCoachQuerySchema = z.object({
  mode: coachModeSchema.optional(),
  symbol: z.string().trim().min(1).max(20).optional(),
  preview: z
    .string()
    .optional()
    .transform((value) => value === "true"),
});

export const generateCoachSchema = z.object({
  mode: coachModeSchema.optional(),
  symbol: z.string().trim().min(1).max(20).optional(),
});

export const updateCoachProfileSchema = z.object({
  riskTolerance: z.enum(["low", "medium", "high"]).optional(),
  maxSingleAssetWeight: z.number().min(0.05).max(1).optional(),
  rebalanceBand: z.number().min(0.01).max(0.5).optional(),
  panicSellWindowHours: z.number().int().min(1).max(168).optional(),
  defaultMode: coachModeSchema.optional(),
  notificationLevel: z.enum(["low", "medium", "high"]).optional(),
  /** FEATURE-009 FR-27 매입가 숨김 */
  hidePurchasePrice: z.boolean().optional(),
});

/**
 * 코치 피드백 — 따랐는지(`action`) 또는 판단이 도움됐는지(`verdict`, `SRV-REQ-250`) 둘 중 하나는 있어야 한다.
 * 이유(`reason`)는 "아니에요"에만 붙고 서버가 정한 코드만 받는다(`JUDGMENT_FEEDBACK_REASONS`)
 */
export const coachFeedbackSchema = z
  .object({
    insightId: z.string().min(1).optional(),
    symbol: z.string().trim().min(1).max(20),
    mode: coachModeSchema,
    action: z.enum(["followed", "ignored", "saved", "dismissed"]).optional(),
    verdict: z.enum(JUDGMENT_FEEDBACK_VERDICTS).optional(),
    reason: z.enum(JUDGMENT_FEEDBACK_REASON_CODES).optional(),
    outcome: z
      .enum(["unknown", "profit", "loss", "breakeven"])
      .optional()
      .default("unknown"),
    note: z.string().max(500).optional(),
  })
  .refine((body) => body.action !== undefined || body.verdict !== undefined, {
    message: "action 이나 verdict 중 하나는 있어야 합니다",
    path: ["verdict"],
  })
  .refine((body) => body.reason === undefined || body.verdict === "not_helpful", {
    message: "reason 은 verdict 가 not_helpful 일 때만 받습니다",
    path: ["reason"],
  });

/**
 * 해설 읽기 — **종목과 관점뿐이다**(C01). 사실은 서버가 조립하고, 문장은 배치가 미리 만들어 둔 것이다(F017 v2 단계 3)
 */
export const explanationQuerySchema = z.object({
  symbol: z.string().trim().min(1).max(20),
  mode: coachModeSchema,
});

/** 지난 날 해설(`SRV-REQ-063` FR-4) — 날 수 기본 7 · 상한 14(`EXPLANATION_HISTORY_DEFAULT` · `_MAX`) */
export const explanationHistoryQuerySchema = explanationQuerySchema.extend({
  days: z.coerce.number().int().min(1).max(EXPLANATION_HISTORY_MAX).default(EXPLANATION_HISTORY_DEFAULT),
});

/**
 * 주문 전 계산 입력.
 *
 * `mode` 를 도메인 enum 으로 바로 검증한다 — 문자열 리터럴을 한 번 더 적으면
 * 도메인이 값을 늘렸을 때 여기가 조용히 뒤처진다.
 */
export const tradePreflightSchema = z.object({
  symbol: z.string().trim().min(1).max(20),
  entryPrice: z.number().positive(),
  stopPrice: z.number().positive().optional(),
  /** 음수 소수(−1.5% → -0.015). 칩은 −1.5 ~ −12% 이고 상한은 −50% */
  stopLossRate: z.number().gte(-0.5).lt(0).optional(),
  takeProfitPrices: z.array(z.number().positive()).max(5).optional().default([]),
  amount: z.number().positive(),
  mode: z.nativeEnum(PreflightMode).optional().default(PreflightMode.Scalp),
});

export const profitPlanQuerySchema = z.object({
  symbol: z.string().trim().min(1).max(20).optional(),
});

export const signalPerformanceQuerySchema = z.object({
  symbol: z.string().trim().min(1).max(20).optional(),
  signalKey: z.string().trim().min(1).max(80).optional(),
  /**
   * 있으면 **판단 스냅샷 기반 성적표 그룹**을 준다(`SRV-REQ-025` FR-15 · FR-53).
   * 없으면 기존 응답 그대로다 — 무인자 호출이 하위 호환이어야 한다.
   */
  groupBy: z.literal("signalType").optional(),
});

export type CoachModeDto = z.infer<typeof coachModeSchema>;
export type GetCoachQueryDto = z.infer<typeof getCoachQuerySchema>;
export type GenerateCoachDto = z.infer<typeof generateCoachSchema>;
export type UpdateCoachProfileDto = z.infer<typeof updateCoachProfileSchema>;
export type CoachFeedbackDto = z.infer<typeof coachFeedbackSchema>;
/** 오늘 등락 한 줄(F016 단계 D) — 국내 6자리 코드 · 코인 심볼 */
export const moveSummaryQuerySchema = z
  .object({
    asset: z.enum(["kr", "crypto"]),
    symbol: z.string().trim().min(1).max(20),
  })
  .refine((q) => q.asset !== "kr" || /^\d{6}$/.test(q.symbol), { message: "국내 종목 코드는 6자리 숫자", path: ["symbol"] });

export type ExplanationQueryDto = z.infer<typeof explanationQuerySchema>;
export type ExplanationHistoryQueryDto = z.infer<typeof explanationHistoryQuerySchema>;
export type TradePreflightDto = z.infer<typeof tradePreflightSchema>;
export type ProfitPlanQueryDto = z.infer<typeof profitPlanQuerySchema>;
export type SignalPerformanceQueryDto = z.infer<
  typeof signalPerformanceQuerySchema
>;

/** 종목 조회(시나리오 — 누구나 · 주요 사건 · 쏠림 — 소유자 전용)의 심볼 — 코치 모양(`BTC`). 옛 `/forecast` 는 2026-11-12 삭제 */
export const forecastQuerySchema = z.object({
  symbol: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9]+$/),
});

// ==================== F009 슬라이스 1 — 사이즈 · 계획 · 리스크 예산 (`SRV-REQ-038`) ====================

const coachSymbolSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(/^[A-Za-z0-9]+$/);

/** 금액 · 수량 입력. NaN · 무한대 · 0 이하를 여기서 막는다(FR-8) */
const positiveAmount = z.number().finite().positive();

/** `POST /api/coach/size-check`. 금액은 원(코인 KRW 마켓) */
export const sizeCheckSchema = z
  .object({
    symbol: coachSymbolSchema,
    side: z.enum(["buy", "sell"]),
    quantity: positiveAmount,
    price: positiveAmount,
    stopPrice: positiveAmount.optional(),
    /** FR-6 — 사용자가 적은 승률(0~1 배타) · 손익비. 둘 다 있을 때만 켈리를 계산한다 */
    winRate: z.number().finite().gt(0).lt(1).optional(),
    payoffRatio: positiveAmount.optional(),
    /** FR-12 — 폼에 계획(손절가 또는 이유)이 있는가. 계획 외 후보 판정에 쓴다. 없으면 `stopPrice` 유무 */
    hasPlan: z.boolean().optional(),
  })
  .refine((body) => (body.winRate === undefined) === (body.payoffRatio === undefined), {
    message: "winRate 와 payoffRatio 는 함께 보낸다",
    path: ["payoffRatio"],
  });

/** 예산 하나. `percent` 는 비율(0.05 = 5%)이라 1 이하 */
const budgetSettingSchema = z
  .object({
    amount: positiveAmount,
    unit: z.enum(["krw", "percent"]),
  })
  .refine((budget) => budget.unit === "krw" || budget.amount <= 1, {
    message: "percent 예산은 0~1 비율이다(0.05 = 5%)",
    path: ["amount"],
  });

/** `PUT /api/coach/risk-budget`. 빠진 필드는 그대로, `null` 은 지운다 */
export const updateRiskBudgetSchema = z.object({
  monthlyLossBudget: budgetSettingSchema.nullable().optional(),
  perTradeMaxLoss: budgetSettingSchema.nullable().optional(),
  /** 연 변동성 비율(0.15 = 15%). 0 초과 2 이하 */
  targetVolatility: z.number().finite().gt(0).lte(2).nullable().optional(),
  /** 한 종목 상한 비율(0.6 = 60%) — IPS 3문항의 셋째(슬라이스 6). `null` 이면 기본 60% 로 */
  maxSingleAssetWeight: z.number().finite().min(0.05).max(1).nullable().optional(),
  /** 투자금(현금 포함, 원) — 목표 비중 안내의 전체(F010 슬라이스 5). `null` 이면 지운다. 상한 1조 원 */
  investableCapital: z.number().finite().gt(0).lte(1e12).nullable().optional(),
});

const planText = z.string().trim().min(1).max(200);

/** `POST /api/coach/plans` — 종목 · 방향 말고는 전부 선택(FR-10) */
export const createTradePlanSchema = z.object({
  symbol: coachSymbolSchema,
  side: z.enum(["buy", "sell"]),
  transactionId: z.string().uuid().optional(),
  stopPrice: positiveAmount.optional(),
  targetPrice: positiveAmount.optional(),
  plannedQuantity: positiveAmount.optional(),
  thesis: planText.optional(),
  invalidation: planText.optional(),
  reviewAt: z.string().datetime({ offset: true }).optional(),
  probabilityUp: z.number().finite().min(0).max(1).optional(),
  /**
   * 진입 전 체크리스트 기록(FR-30, 슬라이스 6) — 보인 질문 태그 · 체크한 태그. 체크한 것은 보인 것 안에 있어야 한다.
   * 만든 뒤 고치지 않는다(PATCH 에 없다)
   */
  checklist: z
    .object({
      shown: z.array(z.string().trim().min(1).max(20)).max(5),
      checked: z.array(z.string().trim().min(1).max(20)).max(5),
    })
    .refine((list) => list.checked.every((tag) => list.shown.includes(tag)), {
      message: "checked 는 shown 안에 있어야 한다",
      path: ["checked"],
    })
    .optional(),
});

/** `PATCH /api/coach/plans/:id` — `null` 은 지운다. 거래 연결은 한 번뿐이라 `transactionId` 는 `null` 을 받지 않는다 */
export const updateTradePlanSchema = z.object({
  transactionId: z.string().uuid().optional(),
  stopPrice: positiveAmount.nullable().optional(),
  targetPrice: positiveAmount.nullable().optional(),
  plannedQuantity: positiveAmount.nullable().optional(),
  thesis: planText.nullable().optional(),
  invalidation: planText.nullable().optional(),
  reviewAt: z.string().datetime({ offset: true }).nullable().optional(),
  probabilityUp: z.number().finite().min(0).max(1).nullable().optional(),
  /** 사용자의 판정 수정(FR-11). `null` 은 수정을 지우고 원본 판정으로 돌아간다 */
  userAdherenceLabel: z
    .enum(["honored", "stop_not_honored", "stop_slipped", "size_exceeded"])
    .nullable()
    .optional(),
});

export const tradePlanParamsSchema = z.object({ id: z.string().uuid() });

export const listTradePlansQuerySchema = z.object({
  symbol: coachSymbolSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

/** `GET /api/coach/outcomes` */
export const listDecisionOutcomesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  // 청산 거래의 자산군(F011 FR-47). 없으면 코인 — 기존 화면 그대로
  assetType: z.enum(["crypto", "kr_stock"]).optional().default("crypto"),
});

export const decisionOutcomeParamsSchema = z.object({ id: z.string().uuid() });

/**
 * `PUT /api/coach/outcomes/:id/tags` — 확정할 태그 전체(덮어쓰기). 빈 배열 = "실수 없음"으로 확정.
 * 기본 태그(`chasing` · `averaging_down` · `revenge` · `off_plan` · `late_night`) 밖의 문자열은 사용자 정의 태그다
 */
export const confirmOutcomeTagsSchema = z.object({
  tags: z.array(z.string().trim().min(1).max(20)).max(8),
});

/** `GET /api/coach/review/monthly` — 없으면 KST 지난달 */
export const monthlyReviewQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
});

export type SizeCheckDto = z.infer<typeof sizeCheckSchema>;
export type UpdateRiskBudgetDto = z.infer<typeof updateRiskBudgetSchema>;
export type CreateTradePlanDto = z.infer<typeof createTradePlanSchema>;
export type UpdateTradePlanDto = z.infer<typeof updateTradePlanSchema>;

/** 사기 전 · 팔기 전 점검(F017 v2 단계 2) — `GET /api/coach/check?symbol&side` */
export const tradeCheckQuerySchema = z.object({
  symbol: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9]+$/),
  side: z.enum(["buy", "sell"]).default("buy"),
});
export type TradeCheckQueryDto = z.infer<typeof tradeCheckQuerySchema>;
