/**
 * 코인 기사 → 종목 태그(`SRV-REQ-072`) — 순수 규칙 한 곳. 수집기(한글 · 영문 RSS)는 태그를 달지 않고 유스케이스가 이 규칙을 댄다.
 *
 * ## 왜 고쳤나 (2026-12-02 실측)
 *
 * 옛 규칙은 수집기 둘에 따로 있었다 — 한글은 손으로 적은 17개 이름 + `\b[A-Z]{3,5}\b`(아무 대문자 낱말), 영문은 10개 이름 +
 * `substring(0, 3)`. 그래서 추적 100종목 중 50종목이 30일 동안 태그 0이었고(PIEVERSE 같은 6자 이상 · 사전에 없는 한글명),
 * 태그 상위에는 `ETF` 390 · `BIT` 311(영문 "Bitcoin" → 앞 세 글자) · `IPO` · `CEO` 가 있었다 — 종목이 아닌 낱말이 "종목 1~2개" 칸을 먹었다.
 *
 * ## 규칙
 *
 * - 사전 = 우리 코인 마스터(`market_assets` 활성 코인)의 한글명 · 영문명 · 심볼 + 아래 보탬 이름. **마스터에 없는 낱말은 태그가 아니다**
 * - 한글명: 괄호 안팎 둘 다("엑스알피(리플)"), 두 글자 이상, 일상어 목록(`AMBIGUOUS_KO`) 밖.
 *   앞 글자가 한글 · 영숫자 · `-` 이면 잇지 않는다("시니어"의 "니어" · "e-트론"). 세 글자 이하 이름은 뒤도 본다 — 한글이 이어지면
 *   조사 · 코인 낱말(`KO_FOLLOWERS`)일 때만("셀로맥스사이언스" · "세이프머니" · "메탈슬러그" 는 코인이 아니다)
 * - 영문명: 네 글자 이상, 흔한 낱말 목록(`COMMON_EN`) 밖, **적힌 대소문자 그대로** · 낱말 경계
 * - 심볼: 대문자 그대로 · 영숫자 경계 · 세 글자 이상 · 흔한 약어 · 다른 회사 이름 목록(`AMBIGUOUS_TICKERS`) 밖
 * - 목록에 걸린 심볼도 괄호 표기 `(MON)` 은 잇는다 — 세 글자 이상만("아이디(ID)" 는 코인이 아니다). `$META` 같은 달러 표기는
 *   미국 주식 표기와 겹쳐(2026-12-02 표본 — 메타 주식 4건) 쓰지 않는다
 * - 긴 이름이 먼저 자리를 잡는다 — "비트코인캐시"가 "비트코인"보다 먼저
 *
 * 일상어 · 약어 목록은 예측 쪽 별칭(`salt-forecast` `domain/news_text.py`)을 바탕으로 우리 마스터 이름을 실측 표본으로 더했다.
 * 목록에 넣는 기준: 30일 제목 · 14일 매체 RSS 표본에서 그 이름으로 걸린 제목의 절반 이상이 코인이 아니었다.
 */

export interface CoinName {
  symbol: string;
  koreanName: string;
  englishName: string;
}

export type CoinAliasKind = "ko" | "en" | "ticker" | "paren";

export interface CoinAlias {
  symbol: string;
  name: string;
  kind: CoinAliasKind;
}

/** 규칙 판 — 태그 규칙을 바꾸면 올린다(체크리스트 · 회고가 이 값으로 전후를 가른다) */
export const COIN_TAG_RULE = "coin-tag@3";

/** 심볼이 흔한 낱말 · 약어 · 다른 회사 이름과 같다 — 그대로는 잇지 않는다(괄호 표기만) */
export const AMBIGUOUS_TICKERS: ReadonlySet<string> = new Set([
  // 예측 쪽 목록
  "ONE", "SUN", "FLOW", "SAND", "GAS", "MASK", "STORJ", "POWER", "WAVES", "HUNT", "META", "BORA", "ANKR", "MOVE", "BLUR",
  "PUNDIX", "GO", "AUCTION", "BOUNTY", "ORCA", "BIGTIME", "UNI", "ARK", "COMP", "CHZ", "RAY", "BEAM", "BLAST", "ZETA", "PYTH",
  "JUP", "AERGO", "IOST", "CARV", "MOCA", "ATH", "SOON", "DRIFT", "LAYER", "WALK", "ALT", "SEI", "ICX", "XEC",
  // 우리 마스터에서 더한 것(2026-12-02 표본) — 영어 낱말 · 국내외 회사(STX · SNT · NCT) · 행사(GTC) · 모델(GLM)
  "NEO", "MON", "STX", "SNT", "NCT", "GTC", "GLM", "CAP", "DATA", "CHIP", "TRUST", "MEGA", "FOLD", "POD", "ERA", "PROM", "CYBER",
  "SKY", "RED", "SAFE", "OPEN", "ACT", "ZERO", "MAJOR", "STORY", "HYPER", "SOLV", "VANA", "DOS", "TRUMP", "VIRTUAL",
  "API", "NFT", "DAO", "CEO", "ETF", "IPO",
  // 2026-12-21 — 제도 이름(STABLE Act) · 사모펀드(CVC 캐피탈)
  "STABLE", "CVC",
]);

/** 영문명이 흔한 낱말 — 제목 머리글자 대문자로 늘 걸린다 */
export const COMMON_EN: ReadonlySet<string> = new Set([
  "flow", "sand", "mask", "power", "waves", "hunt", "near", "move", "blur", "beam", "blast", "layer", "walk", "drift", "soon",
  "orca", "bounty", "auction", "status", "civic", "loom", "theta", "kava", "safe", "edge", "open", "zero", "pundi", "magic",
  "vana", "hyper", "story", "major", "solv",
  // 우리 마스터에서 더한 것
  "momentum", "movement", "concrete", "plasma", "intuition", "solstice", "fluent", "dolphin", "canton", "cosmos", "stacks",
  "lumen", "prom", "pons", "puffer", "perle", "pharos", "enso", "big time", "data network", "cash cat", "derive", "sanctum",
  "tron", "cap", "gas", "squid", "pepe", "cyber", "trust", "threshold", "seeker", "gravity", "spark", "steem", "hive", "risk", "stable", "meme", "memecoin",
]);

/** 한글명이 일상어 · 다른 뜻으로 더 자주 쓰인다 */
export const AMBIGUOUS_KO: ReadonlySet<string> = new Set([
  // 예측 쪽 목록
  "가스", "세이프", "스톰", "웨이브", "웨이브즈", "파워", "무브", "블러", "썬", "엣지", "플로우", "샌드", "마스크", "헌트", "보라", "메타",
  "아크", "레이어", "오픈", "매직", "스토리", "메이저", "제로", "옴니", "하이퍼", "체인", "카바", "스택스",
  // 우리 마스터에서 더한 것(2026-12-02 표본) — 일상어 · 국내 회사(하이브) · 제품(스팀 · 스파크) · 매체(저스트 이코노믹스)
  "모멘텀", "프롬", "퀀텀", "네오", "바나", "시빅", "콘크리트", "플라즈마", "인튜이션", "파로스", "아이리스", "코스모스", "돌핀", "캔톤", "칼데라",
  "폰즈", "엔소", "플록", "무브먼트", "퍼퍼", "스퀴드", "페페", "생텀", "오일러", "스카이", "사이버", "트러스트", "데이터", "메가", "에라",
  "트럼프", "버추얼", "샌드박스", "리스크", "저스트", "하이브", "스팀", "스파크", "그래비티", "레이", "텔러",
  // 상장명이 시장 전체를 가리키는 낱말(2026-12-21, SRV-REQ-269) — STABLE(스테이블) · MEME2(밈코인). 12-04 상장 뒤 "스테이블코인" 일반
  // 기사가 전부 STABLE 로 붙었다(사실 541건 중 534건이 남의 얘기). 괄호 표기 (STABLE)은 그대로 잇는다
  "스테이블", "스테이블코인", "밈", "밈코인", "알트코인", "가상자산", "디지털자산", "코인", "토큰",
]);

/**
 * 세 글자 이하 한글명 뒤에 한글이 이어져도 되는 것 — 조사 · 코인 기사에서 이름에 바로 붙는 낱말.
 * 이름 뒤에 바로 붙은 한글이 이 목록으로 시작하지 않으면 다른 낱말의 앞부분이다
 */
export const KO_FOLLOWERS: readonly string[] = [
  "은", "는", "이", "가", "을", "를", "의", "에", "와", "과", "도", "로", "만", "측", "보다", "까지", "부터", "처럼", "엔", "랑",
  "재단", "랩스", "네트워크", "체인", "코인", "토큰", "생태계", "가격", "현물", "선물", "지갑", "메인넷", "기반", "시세", "거래",
  "급등", "급락", "상승", "하락", "프로토콜", "블록체인", "스테이킹", "커뮤니티", "개발", "창업", "고래", "보유", "투자", "매수",
  "매도", "다오", "진영", "공동", "레저", "월렛", "파이낸스", "익스체인지",
];

/**
 * 마스터 이름에 없지만 기사에 쓰이는 이름 — 옛 한글 사전 17개 중 마스터명과 다른 것 + 흔한 영문 · 띄어 쓴 표기.
 * 마스터에 그 심볼이 있을 때만 쓴다(없는 코인을 태그하지 않는다)
 */
export const EXTRA_ALIASES: readonly CoinAlias[] = [
  { symbol: "XRP", name: "Ripple", kind: "en" },
  { symbol: "ADA", name: "카르다노", kind: "ko" },
  { symbol: "ADA", name: "Cardano", kind: "en" },
  { symbol: "DOT", name: "Polkadot", kind: "en" },
  { symbol: "NEAR", name: "니어", kind: "ko" },
  { symbol: "TIA", name: "Celestia", kind: "en" },
  { symbol: "HYPE", name: "Hyperliquid", kind: "en" },
  { symbol: "PENGU", name: "펏지 펭귄", kind: "ko" },
  { symbol: "PENGU", name: "퍼지펭귄", kind: "ko" },
  { symbol: "PENGU", name: "퍼지 펭귄", kind: "ko" },
  { symbol: "PENGU", name: "Pudgy Penguins", kind: "en" },
  { symbol: "VIRTUAL", name: "버추얼 프로토콜", kind: "ko" },
  { symbol: "VIRTUAL", name: "버추얼즈", kind: "ko" },
  { symbol: "VIRTUAL", name: "Virtuals", kind: "en" },
  { symbol: "MON", name: "모나드", kind: "ko" },
  { symbol: "TRUMP", name: "트럼프 밈코인", kind: "ko" },
  { symbol: "TRUMP", name: "트럼프 코인", kind: "ko" },
  { symbol: "TRUMP", name: "트럼프코인", kind: "ko" },
  { symbol: "TRUMP", name: "오피셜 트럼프", kind: "ko" },
];

const PAREN = /^(.*?)\s*\((.*?)\)\s*$/;

/** "엑스알피(리플)" → ["엑스알피", "리플"] */
export const koreanNames = (name: string): string[] => {
  const m = name.trim().match(PAREN);
  return (m ? [m[1].trim(), m[2].trim()] : [name.trim()]).filter((n) => n.length > 0);
};

/** 마스터 이름 → 별칭(긴 이름 먼저). 같은 (심볼, 이름, 종류)는 한 번 */
export const buildCoinAliases = (names: readonly CoinName[]): CoinAlias[] => {
  const out = new Map<string, CoinAlias>();
  const add = (a: CoinAlias) => out.set(`${a.kind}\u0000${a.name}\u0000${a.symbol}`, a);
  const known = new Set<string>();
  for (const n of names) {
    const symbol = n.symbol.trim().toUpperCase();
    if (!symbol) continue;
    known.add(symbol);
    for (const ko of koreanNames(n.koreanName ?? "")) {
      if (ko.length >= 2 && !AMBIGUOUS_KO.has(ko)) add({ symbol, name: ko, kind: "ko" });
    }
    const en = (n.englishName ?? "").trim();
    if (en.length >= 4 && !COMMON_EN.has(en.toLowerCase())) add({ symbol, name: en, kind: "en" });
    if (symbol.length >= 3 && !AMBIGUOUS_TICKERS.has(symbol)) add({ symbol, name: symbol, kind: "ticker" });
    if (symbol.length >= 3) add({ symbol, name: `(${symbol})`, kind: "paren" });
  }
  for (const a of EXTRA_ALIASES) if (known.has(a.symbol)) add(a);
  return [...out.values()].sort((a, b) => b.name.length - a.name.length || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
};

const HANGUL = /[가-힣]/;
const ALNUM = /[A-Za-z0-9]/;
/** 짧은 한글명 — 뒤에 붙은 한글을 본다 */
const SHORT_KO = 3;

/** `alias` 가 `text` 의 `at` 에서 시작할 때 경계가 맞나 */
const boundaryOk = (text: string, at: number, alias: CoinAlias): boolean => {
  const before = at > 0 ? text[at - 1] : "";
  const end = at + alias.name.length;
  const after = text[end] ?? "";
  switch (alias.kind) {
    case "ko": {
      if (HANGUL.test(before) || ALNUM.test(before) || before === "-") return false;
      if (alias.name.length > SHORT_KO || !HANGUL.test(after)) return true;
      return KO_FOLLOWERS.some((f) => text.startsWith(f, end));
    }
    case "en":
    case "ticker":
      return !ALNUM.test(before) && !ALNUM.test(after);
    case "paren":
      return true;
  }
};

/** 텍스트에 걸린 심볼(알파벳 순). 이미 긴 이름이 잡은 자리는 다시 잡지 않는다 */
export const tagCoinSymbols = (text: string, aliases: readonly CoinAlias[]): string[] => {
  const taken: Array<[number, number]> = [];
  const symbols = new Set<string>();
  for (const alias of aliases) {
    for (let at = text.indexOf(alias.name); at >= 0; at = text.indexOf(alias.name, at + 1)) {
      const end = at + alias.name.length;
      if (!boundaryOk(text, at, alias)) continue;
      if (taken.some(([s, e]) => at < e && end > s)) continue;
      taken.push([at, end]);
      symbols.add(alias.symbol);
    }
  }
  return [...symbols].sort();
};
