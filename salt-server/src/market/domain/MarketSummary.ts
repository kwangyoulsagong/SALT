/**
 * 시장 요약 띠 (`SRV-REQ-036` · `FEATURE-006` FR-64~67).
 *
 * **무엇을 보여 줄지는 서버가 정한다.** 종목 · 태그 · 등락 금액을 프론트가 정하면 화면을 배포해야
 * 바뀌고, 금액은 프론트가 계산하게 된다(공통 수용 기준 3).
 */

/**
 * 태그. **방향을 말하지 않는다** — "급등 · 급락"이 아니다(`FEATURE-006` FR-66). 오름 · 내림은
 * 변동률의 부호가 말한다. 문구는 프론트가 코드로 매핑한다(서버는 사용자 문구를 내보내지 않는다).
 */
export enum MarketSummaryTag {
  WideMove = "wide_move",
}

/** 무엇을 요약할지 — 값은 설정(`MARKET_SUMMARY_*`)에서 온다. 코드 상수가 아니다. */
export interface MarketSummaryPolicy {
  /** 첫 심볼이 큰 차트의 대표다. 순서가 화면 순서다. */
  symbols: string[];
  /** `wide_move` 임계(전일 대비 변동률 %, 절댓값) */
  wideMoveRate: number;
}

/**
 * 시장 분위기 — 활성 종목 중 전일 대비 변동률이 오른 · 내린 · 그대로인 수. **과거 사실**이고 전망이 아니다.
 * 세는 것은 DB 가 한다(행을 옮겨 오지 않는다).
 */
export interface MarketBreadth {
  up: number;
  down: number;
  flat: number;
  total: number;
}

/** 스파크라인 — 5분봉 30개 = 2시간 30분. 투자 화면 우측 차트와 같은 조회라 거래소 캐시를 같이 쓴다. */
export const SUMMARY_SPARKLINE = { unit: 5, count: 30 } as const;
export const SUMMARY_SPARKLINE_WINDOW_MINUTES =
  SUMMARY_SPARKLINE.unit * SUMMARY_SPARKLINE.count;

/** 저장 봉으로 그릴 때 끝점(현재가)이 이보다 오래면 거래소로 받는다 — 현재가 워커는 매분이라 2분이면 한 번 놓친 것까지 */
export const SPARKLINE_TIP_MAX_AGE_MS = 2 * 60 * 1000;

/**
 * 저장된 5분봉으로 스파크라인을 그린다 — **창이 빠짐없을 때만**, 아니면 `null`(→ 거래소에서 받는다, `SRV-REQ-256` FR-5).
 *
 * 거래소에서 받는 것과 같은 모양: 창의 앞 `count - 1` 봉은 마감된 종가, 끝점은 진행 중인 봉 = 지금 값(현재가).
 * 판정:
 * - 창의 봉 시작 시각 `count` 개(지금 봉 포함)가 **전부** 저장돼 있어야 한다. 맥이 잔 뒤 · 수집이 밀린 뒤 · 새 상장은 빈칸이 있다 — 거래소로
 * - **지금 봉이 있어야** 한다 — 정기 수집은 마감된 봉과 진행 중인 봉을 한 번에 쓴다. 지금 봉이 없으면 이번 5분 회차가 이 종목에 아직 안 와서
 *   직전 봉의 종가가 시작 무렵 값일 수 있다(5분 경계 뒤 약 2분)
 * - 끝점(현재가)이 `maxTipAgeMs` 안이어야 한다
 */
export const storedSparkline = (
  bars: ReadonlyArray<{ timestamp: Date; close: number }>,
  nowMs: number,
  tip: { price: number; updatedAt: Date | null } | null,
  spec: { unit: number; count: number } = SUMMARY_SPARKLINE,
  maxTipAgeMs: number = SPARKLINE_TIP_MAX_AGE_MS
): number[] | null => {
  const stepMs = spec.unit * 60 * 1000;
  if (!tip || !(tip.price > 0) || !tip.updatedAt) return null;
  const tipAge = nowMs - tip.updatedAt.getTime();
  if (tipAge > maxTipAgeMs || tipAge < -stepMs) return null;
  const current = Math.floor(nowMs / stepMs) * stepMs;
  const closeAt = new Map(bars.map((bar) => [bar.timestamp.getTime(), bar.close]));
  const closes: number[] = [];
  for (let i = spec.count - 1; i >= 1; i--) {
    const close = closeAt.get(current - i * stepMs);
    if (close === undefined || !(close > 0)) return null;
    closes.push(close);
  }
  if (!closeAt.has(current)) return null;
  closes.push(tip.price);
  return closes;
};

export const summaryTagsOf = (
  change24h: number,
  policy: Pick<MarketSummaryPolicy, "wideMoveRate">
): MarketSummaryTag[] =>
  Math.abs(change24h) >= policy.wideMoveRate ? [MarketSummaryTag.WideMove] : [];

/**
 * 전일 대비 등락 **금액** — 현재가와 변동률에서 기준가(전일 종가)를 되짚는다.
 *
 * 거래소 변동률은 `(현재가 - 기준가) / 기준가` 라 기준가 = 현재가 / (1 + 변동률). 저장 시세에 기준가
 * 컬럼이 없어 이렇게 구한다. **반올림하지 않는다** — 원 단위 반올림은 응답 직전 한 곳이다
 * (`ddd-presentation.md` §2). 값이 없거나 변동률이 -100% 면 `null`.
 */
export const change24hAmountOf = (
  currentPrice: number,
  change24h: number
): number | null => {
  if (!(currentPrice > 0) || !Number.isFinite(change24h) || change24h <= -100) {
    return null;
  }
  const base = currentPrice / (1 + change24h / 100);
  return currentPrice - base;
};

/** 요약 패널의 뉴스 한 줄 — 대표 종목의 최근 기사 */
export interface SummaryHeadline {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: Date;
}

/** 요약 패널 뉴스 수 — 참고 화면의 목록 세 줄 */
export const SUMMARY_HEADLINE_COUNT = 3;

/**
 * 모음 피드 제목 끝의 매체 표기(" - 동아일보")를 뗀다. 같은 기사가 매체만 바꿔 여러 번 오는 것을
 * 하나로 합치는 열쇠이기도 하다. 떼고 나서 비면 원문을 쓴다.
 */
export const headlineTitleOf = (raw: string): string => {
  const cut = raw.replace(/\s+-\s+[^-]+$/, "").trim();
  return cut || raw.trim();
};

/** 최신순을 유지하며 제목이 같은 기사는 첫 것만 남기고 `limit` 개로 자른다 */
export const pickHeadlines = <T extends { title: string }>(
  articles: T[],
  limit: number
): Array<T & { title: string }> => {
  const seen = new Set<string>();
  const picked: Array<T & { title: string }> = [];
  for (const article of articles) {
    const title = headlineTitleOf(article.title);
    if (seen.has(title)) continue;
    seen.add(title);
    picked.push({ ...article, title });
    if (picked.length >= limit) break;
  }
  return picked;
};
