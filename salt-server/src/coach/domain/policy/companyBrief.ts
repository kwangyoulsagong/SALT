/**
 * 회사 사정 칸(F017 v4 2d · `SRV-REQ-053` FR-12) — 추출 사실(`extracted_fact`)과 원인 칸의 업종 근거로 네 칸을 조립한다. 순수 · LLM 0.
 *
 * - 칸: 한 줄(가장 최근 중요한 사실) · 실적 · 오늘 · 업계 · **걸리는 점**. 좋은 점만 싣지 않는다 — 걸리는 사실이 창 안에 있으면 늘 싣는다
 * - 숫자 · 단위는 원문 그대로(추출 검사가 대조했다) — 여기서 계산 · 환산 0. 칸마다 출처 이름 · 시각
 * - **한 사실은 한 칸에만** — 걸리는 점이 먼저 갖고(늘 보이게), 남은 것에서 실적 · 오늘. 한 줄로 올린 사실은 실적 · 오늘에 다시 싣지 않는다
 *   (걸리는 점이면 그 칸에도 — 걸리는 점은 빠지지 않는다). 2026-11-14 실측: 같은 사실이 네 칸 중 셋에 반복됐다
 * - '오늘' 칸은 **게시 시각**이 KST 오늘인 사실 — 우리가 오늘 받은 어제 기사는 오늘 일이 아니다(실측 결함 2026-11-14)
 * - 단(`tier`): 게시 7일 안 사실 = now · 90일 = usual · 365일 = longer. 365일 안 사실이 없으면 둘로 가른다(`SRV-REQ-261`, 2026-12-18):
 *   - 쓸 수 있는 원천(켜진 매체 제목 · DART 공시)이 창 안에 있는데 사실이 없다 = defect("확인된 공시 · 기사 사실이 아직 없어요" — 추출 길의 결함)
 *   - 쓸 수 있는 원천이 창 안에 하나도 없다 = none(소식 없음 — 길은 멀쩡하고 뽑을 재료가 없다. 결함으로 세지 않는다)
 *   - 원천을 못 읽었으면(`null`) 결함 쪽 — 모르는 것을 "없음"으로 접지 않는다
 * - `available_at` 이 지금보다 뒤인 사실은 쓰지 않는다
 */

export interface CompanyFact {
  who: string;
  what: string;
  /** 원문 숫자(쉼표 없는 10진 문자열) */
  amount: string | null;
  unit: string | null;
  comparedTo: string | null;
  whenText: string | null;
  eventKind: string;
  sourceKind: "article" | "disclosure";
  sourceName: string;
  sourceUrl: string;
  publishedAt: Date;
  availableAt: Date;
}

export interface CompanyFactView {
  /** 화면 한 줄 — `누가 무엇 숫자단위 (비교)` 사실 나열(문장 아님) */
  text: string;
  who: string;
  what: string;
  amount: string | null;
  unit: string | null;
  comparedTo: string | null;
  whenText: string | null;
  kind: string;
  source: { kind: "article" | "disclosure"; name: string; url: string; at: string };
}

export interface CompanySectorLine {
  text: string;
  source: string;
  at: string | null;
}

export interface CompanyBriefView {
  headline: CompanyFactView | null;
  earnings: CompanyFactView[];
  today: CompanyFactView[];
  /** 오늘이 아닌 창 안 사실(실적 · 걸리는 점에 없는 것) — 배당 · 계약 · IR 같은 사건이 칸 밖으로 사라지지 않게 */
  recent: CompanyFactView[];
  sector: CompanySectorLine[];
  concern: CompanyFactView[];
  /** 고른 창(일) — 7 · 90 · 365. 사실이 없으면 null */
  windowDays: number | null;
  /** 창 안 사실 수(칸에 다 싣지 못해도 센다) */
  factCount: number;
}

export type CompanyTier = "now" | "usual" | "longer" | "defect" | "none";

const DAY_MS = 24 * 60 * 60 * 1000;
export const COMPANY_WINDOWS: ReadonlyArray<{ days: number; tier: Exclude<CompanyTier, "defect" | "none"> }> = [
  { days: 7, tier: "now" },
  { days: 90, tier: "usual" },
  { days: 365, tier: "longer" },
];
/** 리더가 읽을 만큼 — 가장 긴 창 */
export const COMPANY_LOOKBACK_DAYS = 365;
export const COMPANY_CELL_MAX = 3;

/** 걸리는 점 — 사건 종류(예측 사전 id) */
const CONCERN_KINDS = new Set(["legal", "delisting_risk", "rights_offering", "convertible", "hack"]);
/** 걸리는 점 — 사실 낱말(무엇 · 비교에 있으면) */
const CONCERN_WORDS = /감소|적자|손실|하락|하향|소송|제재|과징금|연체|부채|횡령|배임|거래정지|정지|유출|해킹|철회|취소|지연|불성실|관리종목|상장폐지|감사의견|순유출|최저/;
/** 실적 — 사건 종류 또는 무엇 낱말 */
const EARNINGS_WORDS = /매출|영업이익|영업익|영업손실|순이익|순손실|당기순|실적|EPS|ROE/i;

export const isConcernFact = (f: Pick<CompanyFact, "eventKind" | "what" | "comparedTo">): boolean =>
  CONCERN_KINDS.has(f.eventKind) || CONCERN_WORDS.test(`${f.what} ${f.comparedTo ?? ""}`);

export const isEarningsFact = (f: Pick<CompanyFact, "eventKind" | "what">): boolean =>
  f.eventKind === "earnings" || EARNINGS_WORDS.test(f.what);

/** 원문 숫자를 읽기 좋게 — 정수부 세 자리 쉼표만(값은 그대로) */
export const formatFactAmount = (amount: string): string => {
  const [int, frac] = amount.replace(/^-/, "").split(".");
  const grouped = int!.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${amount.startsWith("-") ? "-" : ""}${grouped}${frac ? `.${frac}` : ""}`;
};

export const companyFactText = (f: CompanyFact): string => {
  const number = f.amount !== null && f.unit ? ` ${formatFactAmount(f.amount)}${f.unit}` : "";
  const compared = f.comparedTo ? ` (${f.comparedTo})` : "";
  const who = f.what.startsWith(f.who) ? "" : `${f.who} `;
  return `${who}${f.what}${number}${compared}`;
};

/**
 * 공시 목록 사실 + 추출 사실 — 같은 공시에서 숫자 사실을 이미 뽑았으면 목록 줄은 뺀다(같은 원문 주소). 목록 줄은
 * 원문을 받기 전에도 칸이 서게 하는 몫(2026-11-14 사용자 "국내는 적어도 다 나와야지")
 */
export const mergeFilingFacts = (extracted: readonly CompanyFact[], filings: readonly CompanyFact[]): CompanyFact[] => {
  const covered = new Set(extracted.map((f) => f.sourceUrl));
  return [...extracted, ...filings.filter((f) => !covered.has(f.sourceUrl))];
};

const toView = (f: CompanyFact): CompanyFactView => ({
  text: companyFactText(f),
  who: f.who,
  what: f.what,
  amount: f.amount,
  unit: f.unit,
  comparedTo: f.comparedTo,
  whenText: f.whenText,
  kind: f.eventKind,
  source: { kind: f.sourceKind, name: f.sourceName, url: f.sourceUrl, at: f.publishedAt.toISOString() },
});

/** 사건 종류가 사전에 걸린 사실(실적 · 배당 · 계약 …)이 앞 · 공시가 기사보다 앞(1차 원천) · 숫자가 있는 사실 · 최근.
 * 종류가 먼저인 이유: 공시 본문엔 '사외이사 참석 7명' 같은 절차 숫자가 많다(2026-11-14 실측 — 그것이 한 줄로 올라왔다) */
const rank = (a: CompanyFact, b: CompanyFact) =>
  (a.eventKind === "other" ? 1 : 0) - (b.eventKind === "other" ? 1 : 0) ||
  (a.sourceKind === "disclosure" ? 0 : 1) - (b.sourceKind === "disclosure" ? 0 : 1) ||
  (a.amount === null ? 1 : 0) - (b.amount === null ? 1 : 0) ||
  b.publishedAt.getTime() - a.publishedAt.getTime();

/** 같은 사실(누가 · 무엇 · 숫자)이 여러 기사에 나오면 한 번 — 가장 앞 순위만 */
const dedupe = (facts: CompanyFact[]) => {
  const seen = new Set<string>();
  return facts.filter((f) => {
    const k = `${f.who}|${f.what}|${f.amount ?? ""}|${f.unit ?? ""}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/** 창 고르기 — 알게 된(`available_at` ≤ 지금) 사실 중 게시 시각이 가장 짧은 창 안. 없으면 null */
const pickWindow = (facts: readonly CompanyFact[], now: Date) => {
  const known = facts.filter((f) => f.availableAt.getTime() <= now.getTime());
  // 창 · 최근은 **게시 시각**으로 — 1년 백필한 작년 공시가 받은 시각(오늘) 때문에 "7일 안"이 되지 않게. 아직 몰랐던 사실은 위에서 뺐다
  const window = COMPANY_WINDOWS.find((w) => known.some((f) => now.getTime() - f.publishedAt.getTime() <= w.days * DAY_MS));
  return window ? { window, known } : null;
};

/** 창(365일) 안에 칸에 실을 사실이 있나 — 없을 때만 원천 유무를 묻는다(`SRV-REQ-261` — 사실이 있는 종목은 쿼리 0) */
export const hasCompanyWindow = (facts: readonly CompanyFact[], now: Date): boolean => pickWindow(facts, now) !== null;

/** 사실이 없을 때의 단 — 원천이 없다고 **확인된** 때만 none. 모르면(`null`) 결함 */
export const emptyCompanyTier = (allowedSource: boolean | null): "defect" | "none" => (allowedSource === false ? "none" : "defect");

export const assembleCompanyBrief = (
  facts: readonly CompanyFact[],
  sector: readonly CompanySectorLine[],
  now: Date,
  todayStart: Date,
  /** 창 안에 쓸 수 있는 원천(켜진 매체 제목 · DART 공시)이 있나 — 사실이 없을 때 결함 · 소식 없음을 가른다. 모르면 null(결함 쪽) */
  allowedSource: boolean | null = null,
): { tier: CompanyTier; brief: CompanyBriefView } => {
  const picked = pickWindow(facts, now);
  if (!picked) {
    return {
      tier: emptyCompanyTier(allowedSource),
      brief: { headline: null, earnings: [], today: [], recent: [], sector: [...sector], concern: [], windowDays: null, factCount: 0 },
    };
  }
  const { window, known } = picked;
  const inWindow = known.filter((f) => now.getTime() - f.publishedAt.getTime() <= window.days * DAY_MS);
  // 최근 순(오늘 칸 · 한 줄) · 순위 순(실적 · 걸리는 점)
  const recent = dedupe([...inWindow].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()));
  const ranked = dedupe([...inWindow].sort(rank));
  // 한 줄 = 가장 최근 날의 사실 중 순위가 가장 앞(숫자 있는 공시 → 숫자 있는 기사 → …)
  const latestDay = recent[0]!.publishedAt.getTime() - DAY_MS;
  const headline = [...recent].filter((f) => f.publishedAt.getTime() > latestDay).sort(rank)[0] ?? recent[0]!;
  const taken = new Set<CompanyFact>([headline]);
  const take = (list: CompanyFact[]) => {
    const out = list.filter((f) => !taken.has(f)).slice(0, COMPANY_CELL_MAX);
    out.forEach((f) => taken.add(f));
    return out;
  };
  // 걸리는 점은 한 줄과 겹쳐도 싣는다(빠지지 않게) — 그다음 실적 · 오늘은 이미 실은 사실을 건너뛴다
  const concern = ranked.filter(isConcernFact).slice(0, COMPANY_CELL_MAX);
  concern.forEach((f) => taken.add(f));
  const earnings = take(ranked.filter(isEarningsFact));
  const today = take(recent.filter((f) => f.publishedAt.getTime() >= todayStart.getTime()));
  // 최근 = 남은 사실 중 순위 앞(종류 · 공시 · 숫자) — 오늘이 아닌 것도 칸 밖으로 사라지지 않게
  const recentCell = take(ranked);
  return {
    tier: window.tier,
    brief: {
      headline: toView(headline),
      earnings: earnings.map(toView),
      today: today.map(toView),
      recent: recentCell.map(toView),
      sector: [...sector],
      concern: concern.map(toView),
      windowDays: window.days,
      factCount: recent.length,
    },
  };
};
