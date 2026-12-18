/**
 * AI 경로 매체 목록(`SRV-REQ-058` FR-1) — 원본은 이 코드 한 곳이고 `news_outlet` 표는 기동 때 이 목록 + robots 판정으로 다시 쓴다.
 *
 * 켜짐 = 약관 판정이 `ok` 이고 robots 가 AI 토큰 전부에 허락(`Robots.ts`). 약관 판정은 사람이 원문을 읽고 적는다 — 그 매체 자신의
 * 이용약관 · 저작권 정책에서 **자동 수집이나 AI 이용을 명시적으로 막으면 `blocks`**(사용자 결정 "약관 위반 원천은 쓰지 않는다").
 * 막힌 매체도 목록에 남긴다 — 덮임률 리포트가 "막혀서 못 덮는 몫"을 따로 센다(FR-6).
 *
 * `aliases` = 우리 원장이 그 매체를 부르는 이름들: 국내 시황 제목의 제공처 이름(KIS) · 구글 뉴스 제목 꼬리(" - 매체") · 코인 원장 `source`.
 * **이름이 같아도 같은 원천이 아니다** — 여러 매체 기사 · 자동 속보를 한 이름으로 섞어 내는 제공처는 매체가 아니라 `AGGREGATE_SOURCES` 에 둔다(`SRV-REQ-070`).
 */

/**
 * AI 경로 본문이 어디서 왔나 — `portal` 행은 AI 가 읽지 않는다(`isAiReadable`).
 * `official` = 프로젝트 공식 원천(블로그 피드 · GitHub 릴리스 — 종목이 원천으로 정해진다, `OfficialSources.ts` · `SRV-REQ-264`)
 */
export type AiBodyVia = "rss_direct" | "dart" | "coin_rss" | "outlet_list" | "official" | "portal";

/** AI 가 읽어도 되는 원천 — 허용 목록(`portal` · 모르는 값은 빠진다) */
const AI_VIAS: readonly AiBodyVia[] = ["rss_direct", "dart", "coin_rss", "outlet_list", "official"];
export const isAiReadable = (via: string): boolean => AI_VIAS.includes(via as AiBodyVia);

export type OutletTermsVerdict = "ok" | "blocks" | "unchecked";

export interface OutletDef {
  id: string;
  name: string;
  market: "kr" | "coin";
  aliases: string[];
  /** 매체가 직접 내는 RSS — 비어 있으면 잇기 없이 원장 주소가 곧 원문(`directSources`) */
  feeds: string[];
  /** 원장 기사 주소가 이미 이 매체 원문인 원천(코인 영문 RSS) — 잇기 없이 그 주소를 받는다 */
  directSources?: string[];
  via: Exclude<AiBodyVia, "portal" | "dart" | "official">;
  terms: { verdict: OutletTermsVerdict; note: string; checkedOn: string | null };
}

const KR_BLOCKED_ROBOTS = "robots — AI 봇(ClaudeBot · GPTBot 등) 전부 막음";

export const OUTLETS: readonly OutletDef[] = [
  // ── 국내 — 켜짐(약관에 자동 수집 · AI 금지 명시 없음, 2026-11-14 원문 확인)
  {
    id: "infostock", name: "인포스탁데일리", market: "kr", aliases: ["인포스탁데일리"],
    feeds: ["https://www.infostockdaily.co.kr/rss/allArticle.xml"], via: "rss_direct",
    terms: { verdict: "ok", note: "service.html · copy.html — 일반 저작권 조항뿐, 자동 수집 · AI 금지 없음", checkedOn: "2026-11-14" },
  },
  {
    id: "fnnews", name: "파이낸셜뉴스", market: "kr", aliases: ["파이낸셜", "파이낸셜뉴스"],
    feeds: ["https://www.fnnews.com/rss/r20/fn_realnews_all.xml", "https://www.fnnews.com/rss/r20/fn_realnews_stock.xml"], via: "rss_direct",
    terms: { verdict: "ok", note: "userinfo/copyright — '개인적 참조나 교육 목적등 비영리적 사용에는 예외적으로 허용'(출처 명시). 재사용 저장 불허 → 문단은 추출 뒤 지움 · 사실만 · 매체 이름 · 원문 링크", checkedOn: "2026-11-14" },
  },
  {
    id: "cstimes", name: "컨슈머타임스", market: "kr", aliases: ["컨슈머타임스"],
    feeds: ["https://www.cstimes.com/rss/allArticle.xml"], via: "rss_direct",
    terms: { verdict: "ok", note: "service.html · copy.html — 일반 저작권 조항뿐", checkedOn: "2026-11-14" },
  },
  // ── 국내 — 꺼짐(약관이 막음)
  { id: "hankyung", name: "한국경제", market: "kr", aliases: ["한국경제신문", "한국경제"], feeds: ["https://www.hankyung.com/feed/all-news"], via: "rss_direct",
    terms: { verdict: "blocks", note: "운영정책 제19조 데이터 크롤링 및 생성형 AI 학습 데이터 이용 — 사전 서면 허락 없이 수집 금지", checkedOn: "2026-11-14" } },
  { id: "etoday", name: "이투데이", market: "kr", aliases: ["이투데이"], feeds: ["https://rss.etoday.co.kr/eto/etoday_news_all.xml"], via: "rss_direct",
    terms: { verdict: "blocks", note: "이용약관 제15조 인공지능 학습 및 대량 크롤링", checkedOn: "2026-11-14" } },
  { id: "newspim", name: "뉴스핌", market: "kr", aliases: ["뉴스핌"], feeds: ["https://rss.newspim.com/news/category/105"], via: "rss_direct",
    terms: { verdict: "blocks", note: "저작권 정책 — AI 학습 · 크롤링 · 자동수집 · 기사 요약 서비스 금지", checkedOn: "2026-11-14" } },
  { id: "mt", name: "머니투데이", market: "kr", aliases: ["머니투데이"], feeds: ["https://rss.mt.co.kr/mt_news.xml"], via: "rss_direct",
    terms: { verdict: "blocks", note: "이용약관 제18조 인공지능 학습 및 크롤링 제한 — 비상업도 사전 합의", checkedOn: "2026-11-14" } },
  { id: "edaily", name: "이데일리", market: "kr", aliases: ["이데일리"], feeds: ["http://rss.edaily.co.kr/edaily_news.xml"], via: "rss_direct",
    terms: { verdict: "blocks", note: "E04_04 — 비영리 목적이라도 사전 서면 허가 없이 사용 불가", checkedOn: "2026-11-14" } },
  { id: "dealsite", name: "딜사이트", market: "kr", aliases: ["딜사이트"], feeds: [], via: "rss_direct",
    terms: { verdict: "blocks", note: "policy/agree — 크롤링 · 스크래핑 · AI 학습데이터 이용 금지", checkedOn: "2026-11-14" } },
  // ── 국내 — 꺼짐(robots 가 AI 봇을 막음 — 약관은 읽지 않았다)
  ...(
    [
      ["yna", "연합뉴스", ["연합뉴스"]],
      ["mk", "매일경제", ["매일경제"]],
      ["sedaily", "서울경제", ["서울경제"]],
      ["herald", "헤럴드경제", ["헤럴드경제"]],
      ["chosunbiz", "조선비즈", ["조선경제i", "Chosunbiz", "조선비즈"]],
      ["nspna", "NSP통신", ["NSP통신"]],
      ["asiae", "아시아경제", ["아시아 경제", "아시아경제"]],
    ] as const
  ).map(([id, name, aliases]): OutletDef => ({
    id, name, market: "kr", aliases: [...aliases], feeds: [], via: "rss_direct",
    terms: { verdict: "blocks", note: KR_BLOCKED_ROBOTS, checkedOn: "2026-11-14" },
  })),

  // ── 코인 — 2026-11-14 원문 확인(`unchecked` = 꺼짐 — 새 매체는 읽고 켠다)
  { id: "tokenpost", name: "토큰포스트", market: "coin", aliases: ["토큰포스트"], feeds: ["https://www.tokenpost.kr/rss"], via: "rss_direct",
    terms: { verdict: "ok", note: "policy/terms — 일반 조항뿐 · robots 가 ClaudeBot 을 명시 허락", checkedOn: "2026-11-14" } },
  { id: "bloomingbit", name: "블루밍비트", market: "coin", aliases: ["블루밍비트"], feeds: ["https://bloomingbit.io/rss.xml"], via: "rss_direct",
    terms: { verdict: "ok", note: "terms/service — 자동 수집 · AI 금지 없음(AI 언급은 자기 서비스 정의뿐)", checkedOn: "2026-11-14" } },
  { id: "digitaltoday", name: "디지털투데이", market: "coin", aliases: ["디지털투데이"], feeds: ["https://www.digitaltoday.co.kr/rss/allArticle.xml"], via: "rss_direct",
    terms: { verdict: "ok", note: "copyright · service — 승낙 없는 복제 · 전송 금지뿐, 수집 · AI 금지 없음. 문장 저장 · 표시 0", checkedOn: "2026-11-14" } },
  { id: "digitalasset", name: "디지털애셋", market: "coin", aliases: ["디지털애셋"], feeds: ["https://www.digitalasset.works/rss/allArticle.xml"], via: "rss_direct",
    // 2026-12-18 막음 — 약관 페이지는 일반 조항뿐이지만 기사마다 하단에 "무단전재 및 재배포, AI학습 및 활용 금지"(idxno=45048 · 45050 원문 확인).
    // 매체가 기사에 직접 적은 AI 금지도 그 매체의 저작권 정책이다(SRV-REQ-262)
    terms: { verdict: "blocks", note: "기사 하단 저작권 표기 — AI학습 및 활용 금지", checkedOn: "2026-12-18" } },
  // 2026-12-18 켬(SRV-REQ-263) — 넷 다 같은 기사 관리 솔루션 표준 약관 · 저작권보호정책. 원문을 사람이 읽었다: 이용약관 제10조 "사전 승낙 없이
  // 복제, 출판, 전송, 배포, 방송 기타 방법에 의하여 이용하거나 제3자에게 이용하게 할 수 없으며" · 저작권보호정책 제2조 "회사의 승낙 없이 복제, 출판,
  // 전송, 배포, 판매, 변형, 방송 등의 행위를 금지" — 자동 수집 · AI 금지 없음. 기사 2건씩 하단 "무단전재 및 재배포 금지"뿐(AI 문구 없음 · noai 메타 없음).
  // 우리는 문장을 싣지 않는다(사실만 · 매체 이름 · 원문 링크) — 디지털투데이와 같은 판정. robots 는 `*` 에 /admin/ · /bbs 만 막는다
  { id: "pinpointnews", name: "핀포인트뉴스", market: "coin", aliases: ["핀포인트뉴스"], feeds: ["https://www.pinpointnews.co.kr/rss/allArticle.xml"], via: "rss_direct",
    terms: { verdict: "ok", note: "com/service.html 제10조 · com/copyright.html 제2조 — 승낙 없는 복제 · 전송 · 배포 금지뿐, 자동 수집 · AI 금지 없음. 기사 하단 AI 문구 없음", checkedOn: "2026-12-18" } },
  { id: "jemin", name: "제민일보", market: "coin", aliases: ["제민일보"], feeds: ["https://www.jemin.com/rss/allArticle.xml"], via: "rss_direct",
    terms: { verdict: "ok", note: "com/service.html 제10조 · com/copyright.html 제2조 — 승낙 없는 복제 · 전송 · 배포 금지뿐, 자동 수집 · AI 금지 없음. 기사 하단 AI 문구 없음", checkedOn: "2026-12-18" } },
  { id: "gukjenews", name: "국제뉴스", market: "coin", aliases: ["국제뉴스"], feeds: ["https://www.gukjenews.com/rss/allArticle.xml"], via: "rss_direct",
    terms: { verdict: "ok", note: "com/service.html 제10조 · com/copyright.html 제2조 — 승낙 없는 복제 · 전송 · 배포 금지뿐, 자동 수집 · AI 금지 없음. 기사 하단 AI 문구 없음", checkedOn: "2026-12-18" } },
  // "Korea IT Times"(다른 매체)는 이름이 아니다 — 구글 뉴스 꼬리는 "IT타임스"
  { id: "ittimes", name: "IT타임스", market: "coin", aliases: ["IT타임스"], feeds: ["https://www.ittimes.com/rss/allArticle.xml"], via: "rss_direct",
    terms: { verdict: "ok", note: "com/service.html 제10조 · com/copyright.html 제2조 — 승낙 없는 복제 · 전송 · 배포 금지뿐, 자동 수집 · AI 금지 없음. 기사 하단 AI 문구 없음", checkedOn: "2026-12-18" } },
  { id: "coinreaders", name: "코인리더스", market: "coin", aliases: ["코인리더스"], feeds: ["https://www.coinreaders.com/rss/rss_news.php"], via: "rss_direct",
    terms: { verdict: "blocks", note: "robots — GPTBot 전부 막음", checkedOn: "2026-11-14" } },
  { id: "cointelegraph", name: "Cointelegraph", market: "coin", aliases: ["Cointelegraph"], feeds: [], directSources: ["cointelegraph"], via: "coin_rss",
    terms: { verdict: "blocks", note: "terms-and-privacy — automated scraping strictly prohibited", checkedOn: "2026-11-14" } },
  { id: "cryptoslate", name: "CryptoSlate", market: "coin", aliases: ["CryptoSlate"], feeds: [], directSources: ["cryptoslate"], via: "coin_rss",
    terms: { verdict: "blocks", note: "terms-and-conditions — bots · scripts · AI training pipelines 금지", checkedOn: "2026-11-14" } },
  { id: "coindesk", name: "CoinDesk", market: "coin", aliases: ["CoinDesk"], feeds: [], directSources: ["coindesk"], via: "coin_rss",
    terms: { verdict: "blocks", note: KR_BLOCKED_ROBOTS, checkedOn: "2026-11-14" } },
  { id: "blockmedia", name: "블록미디어", market: "coin", aliases: ["블록미디어"], feeds: [], via: "rss_direct",
    terms: { verdict: "blocks", note: KR_BLOCKED_ROBOTS, checkedOn: "2026-11-14" } },
  { id: "blockchaintoday", name: "블록체인투데이", market: "coin", aliases: ["블록체인투데이"], feeds: [], via: "rss_direct",
    terms: { verdict: "blocks", note: KR_BLOCKED_ROBOTS, checkedOn: "2026-11-14" } },
];

/**
 * 모음 원천(`SRV-REQ-070`) — 한 제공처 이름 아래 매체 기사 일부와 매체 RSS 에 영영 나오지 않는 자동 항목(순위표 · VI 발동 · 공시 요약 ·
 * 모닝 브리핑 · 다른 매체 기사)을 섞어 낸다. 이름표로 매체에 묶지 않고, **후보 매체 RSS 에서 같은 기사가 나올 때만** 그 매체 행이 된다.
 * 못 찾으면 매체 없음(`outlet_id` 비움) — 켜진 매체 덮임률의 분모에 들지 않는다.
 *
 * 근거(2026-12-02 실측): KIS 제공처 '인포스탁'(코드 7)은 하루 500~900건, 인포스탁데일리 RSS 는 하루 약 20건. 14일 동안 이어진 92건은
 * 전부 RSS 와 같은 제목이었고(잇기 판정 그대로), 나머지 6,354건은 RSS 에 없었다. 제공처 코드 · 분류 코드로는 둘을 가를 수 없다(둘 다 7 · 01/02).
 */
export interface AggregateSourceDef {
  id: string;
  name: string;
  market: "kr" | "coin";
  /** 원장이 부르는 이름 — 매체 `aliases` 와 겹치면 안 된다(시험이 본다) */
  aliases: string[];
  /** 같은 기사를 찾아볼 매체(그 RSS) */
  outletIds: string[];
  note: string;
}

export const AGGREGATE_SOURCES: readonly AggregateSourceDef[] = [
  {
    id: "kis_infostock", name: "인포스탁(KIS 제공처)", market: "kr", aliases: ["인포스탁"], outletIds: ["infostock"],
    note: "KIS 국내 시황 제공처 7 — 인포스탁데일리 기사(하루 약 10~15건)와 자동 속보 · 공시 요약 · 다른 매체 기사가 섞인다",
  },
];

/** 제목의 원천 — 매체 하나 · 모음(후보 매체들) · 모름 */
export type TitleSource =
  | { kind: "outlet"; outlet: OutletDef }
  | { kind: "aggregate"; source: AggregateSourceDef; outlets: OutletDef[] }
  | { kind: "unknown" };

/** 원장 이름 → 원천. 매체 이름이 먼저고, 모음 원천 이름은 매체 목록에 없을 때만(겹치면 목록이 틀린 것) */
export const titleSourceResolver = (
  outlets: readonly OutletDef[],
  aggregates: readonly AggregateSourceDef[] = AGGREGATE_SOURCES,
): ((name: string | null) => TitleSource) => {
  const byAlias = outletByAlias(outlets);
  const byId = new Map(outlets.map((o) => [o.id, o]));
  const byAggregate = new Map<string, AggregateSourceDef>();
  for (const a of aggregates) for (const n of a.aliases) byAggregate.set(n.toLowerCase(), a);
  return (name) => {
    if (!name) return { kind: "unknown" };
    const key = name.toLowerCase();
    const outlet = byAlias.get(key);
    if (outlet) return { kind: "outlet", outlet };
    const source = byAggregate.get(key);
    if (source) return { kind: "aggregate", source, outlets: source.outletIds.flatMap((id) => byId.get(id) ?? []) };
    return { kind: "unknown" };
  };
};

/** 이름 → 매체. 같은 이름이 두 매체에 있으면 목록이 틀린 것(시험이 본다) */
export const outletByAlias = (outlets: readonly OutletDef[]): Map<string, OutletDef> => {
  const map = new Map<string, OutletDef>();
  for (const o of outlets) {
    for (const a of [...o.aliases, ...(o.directSources ?? [])]) map.set(a.toLowerCase(), o);
  }
  return map;
};

/** 구글 뉴스 제목 꼬리(" - 매체")에서 매체 이름 — 없으면 `null` */
export const titleOutletSuffix = (title: string): string | null => title.match(/\s+-\s+([^-]+)$/)?.[1]?.trim() ?? null;
