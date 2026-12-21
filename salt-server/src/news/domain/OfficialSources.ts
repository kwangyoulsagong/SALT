import type { OutletTermsVerdict } from "./Outlets";

/**
 * 프로젝트 공식 원천(`SRV-REQ-264`) — 코인 회사 사정 칸에 쓸 수 있는 매체 기사가 365일 동안 0건인 종목이 있다(2026-12-18 41종목).
 * 그 프로젝트가 직접 내는 피드 · 릴리스는 원장 제목을 매체 RSS 에 잇는 길(`Outlets.ts`)과 모양이 다르다:
 *
 * - 종목이 **원천으로 정해진다** — 한 원천 = 한 종목. 제목 태그(`CoinTags`)를 거치지 않는다(동음 티커 문제도 없다)
 * - 원장에 제목이 없다 — 원천 항목이 곧 본문 행(`via: official`). 잇기 단계 없음
 * - 켜짐 판정은 매체와 같다: 약관 판정은 사람이 원문을 읽고 적는다(자동 수집 · AI 이용을 명시적으로 막거나 "개인적 · 비상업적 이용만"이면 넣지 않는다)
 *   + robots 가 AI 토큰 전부에 허락(`Robots.ts` — 피드 · API 주소로). 표(`news_outlet`)에 매체와 같이 올라가 추출 · 원천 유무 판정이 그대로 읽는다
 *
 * 종류:
 * - `rss` — 공식 블로그 · 변경 기록 피드. 항목 요약은 짧다 → 원문 페이지를 받는다(기존 받기 단계 · 항목 주소 robots 다시 봄)
 * - `github_releases` — GitHub REST API 릴리스 목록(github.com 의 `releases.atom` 은 robots 가 막는다). 본문(마크다운)이 응답에 있다 → 받은 채 `ok`.
 *   시험판(`prerelease` 표시 또는 이름 — `isTestRelease`) · 초안은 뺀다. 인증 없는 한도 시간당 60 — 6시간마다 저장소 하나 한 번(토큰은 선택)
 */

export type OfficialSourceKind = "rss" | "github_releases";

export interface OfficialSourceDef {
  /** `news_outlet.id` — 매체 id 와 겹치지 않게 `official_` 로 시작한다(시험이 본다) */
  id: string;
  /** 출처 칩 이름 */
  name: string;
  /** 제목 머리 — 원천 제목에 프로젝트 이름이 없으면 붙인다("v2.13.0" → "Polygon Bor v2.13.0") */
  project: string;
  /** 코인 심볼(마스터 그대로 대문자) */
  symbol: string;
  kind: OfficialSourceKind;
  /** 받는 주소 — rss = 피드, github_releases = `https://api.github.com/repos/{owner}/{repo}/releases` */
  url: string;
  terms: { verdict: OutletTermsVerdict; note: string; checkedOn: string | null };
}

/** 같은 원천을 다시 부르는 간격 — GitHub 인증 없는 한도(시간당 60)를 저장소 수 × 하루 4번으로 쓴다 */
export const OFFICIAL_POLL_MS: Readonly<Record<OfficialSourceKind, number>> = {
  rss: 60 * 60 * 1000,
  github_releases: 6 * 60 * 60 * 1000,
};
/** 실패한 원천을 다시 부르기까지 — 5분 회차마다 두드리지 않는다(한도 · 상대 서버) */
export const OFFICIAL_RETRY_MS = 30 * 60 * 1000;
/** 회사 사정 칸이 보는 가장 긴 창(365일)과 같다 — 그보다 오래된 항목은 칸에 오르지 않는다 */
export const OFFICIAL_LOOKBACK_MS = 365 * 24 * 60 * 60 * 1000;
/** 한 번 부를 때 원천 하나에서 넣는 항목 상한(최신순) — 첫 회차 백필이 하루 추출 상한을 다 쓰지 않게 */
export const OFFICIAL_ITEMS_PER_POLL = 10;
/** 릴리스 본문이 이보다 짧으면 뽑을 사실이 없다(버전 한 줄 · 커밋 목록 링크만) */
export const OFFICIAL_MIN_BODY_CHARS = 80;
/** 본문 행 키 머리 — 뒤는 원문 주소 해시(부르는 쪽이 만든다) */
export const OFFICIAL_KEY_PREFIX = "coin:official:";

const GITHUB_TERMS =
  "GitHub REST API — 이용 정책 'Scraping does not refer to the collection of information through our API' · 약관 D " +
  "'these Terms do not restrict lawful access to or use of the contents of public repositories by third parties'. api.github.com robots 404(허락)";
const github = (id: string, project: string, symbol: string, repo: string): OfficialSourceDef => ({
  id: `official_gh_${id}`,
  name: `${project} GitHub 릴리스`,
  project,
  symbol,
  kind: "github_releases",
  url: `https://api.github.com/repos/${repo}/releases`,
  terms: { verdict: "ok", note: GITHUB_TERMS, checkedOn: "2026-12-18" },
});

/**
 * 원천 목록 — 2026-12-18 원문을 읽고 robots 를 판정기로 다시 봤다. 회사 사정 칸이 비던(`none`) 종목만.
 * 넣지 않은 것(같은 날 확인): ENS 블로그(약관 "personal and non-commercial use only") · Hive API(hive.blog 약관 "for your personal use") ·
 * Livepeer 포럼(CC BY-NC-SA — 비영리) · numer.ai 블로그(서브도메인까지 자동 수집 금지) · openhive-network/hive(365일 릴리스 0) · numerapi(릴리스 0)
 */
export const OFFICIAL_SOURCES: readonly OfficialSourceDef[] = [
  {
    id: "official_kite_changelog", name: "Kite AI 변경 기록", project: "Kite", symbol: "KITE", kind: "rss",
    url: "https://docs.gokite.ai/changelog/rss.xml",
    terms: { verdict: "ok", note: "gokite.ai/terms(docs 서브도메인 포함) — 자동 수집 · AI 조항 없음. robots 가 GPTBot · ClaudeBot · CCBot · Google-Extended 를 명시 허락", checkedOn: "2026-12-18" },
  },
  {
    id: "official_livepeer_blog", name: "Livepeer 블로그", project: "Livepeer", symbol: "LPT", kind: "rss",
    url: "https://livepeer.org/blog/feed.xml",
    terms: { verdict: "ok", note: "livepeer.org/terms-of-service — 'don't use the site in a way that breaks the law, harms others, or disrupts or overloads the site'뿐, 수집 · AI 금지 없음", checkedOn: "2026-12-18" },
  },
  {
    id: "official_sia_blog", name: "Sia 블로그", project: "Sia", symbol: "SC", kind: "rss",
    url: "https://sia.tech/blog/feed.xml",
    terms: { verdict: "ok", note: "sia.tech/terms-of-service — 'material ... we have not intentionally made available ... through hacking, scraping' 만 금지(피드는 공개 제공물)", checkedOn: "2026-12-18" },
  },
  github("ensjs", "ENS", "ENS", "ensdomains/ensjs"),
  github("go_livepeer", "Livepeer", "LPT", "livepeer/go-livepeer"),
  github("sia_renterd", "Sia renterd", "SC", "SiaFoundation/renterd"),
  github("sia_hostd", "Sia hostd", "SC", "SiaFoundation/hostd"),
  github("sia_walletd", "Sia walletd", "SC", "SiaFoundation/walletd"),
  github("vechain_thor", "VeChain Thor", "VTHO", "vechain/thor"),
  github("centrifuge_protocol", "Centrifuge", "CFG", "centrifuge/protocol"),
  github("centrifuge_sdk", "Centrifuge SDK", "CFG", "centrifuge/sdk"),
  github("story", "Story(Data Network)", "DATA", "piplabs/story"),
  github("irys", "Irys", "IRYS", "Irys-xyz/irys"),
  github("mintclub_sdk", "Mint Club(Hunt Town)", "HUNT", "Steemhunt/mint.club-v2-sdk"),
  github("ark_core", "ARK Core", "ARK", "ArkEcosystem/core"),
  github("akash_node", "Akash", "AKT", "akash-network/node"),
  github("polygon_bor", "Polygon Bor", "POL", "0xPolygon/bor"),
  github("polygon_heimdall", "Polygon Heimdall", "POL", "0xPolygon/heimdall-v2"),
  github("etc_core_geth", "Ethereum Classic core-geth", "ETC", "etclabscore/core-geth"),
  github("firmachain", "FirmaChain", "FCT2", "FirmaChain/firmachain"),
];

/** 원천이 받아 온 항목 하나 — `body` 가 있으면 받은 채 본문, 없으면 원문 페이지를 받는다 */
export interface OfficialItem {
  url: string;
  title: string;
  publishedAt: Date;
  body: string | null;
  prerelease: boolean;
}

/** 저장할 본문 행 — `paragraphs` 가 있으면 `ok`, 없으면 `pending`(원문 받기) */
export interface OfficialBodyRow {
  url: string;
  outletId: string;
  title: string;
  publishedAt: Date;
  symbols: string[];
  paragraphs: string[] | null;
}

/**
 * 시험판 — GitHub 표시(`prerelease`)를 안 켠 저장소가 있어 이름도 본다(SRV-REQ-273: Polygon Bor `v2.10.2-beta5` · Story "Testnet ONLY").
 * 버전에 붙은 꼬리표만 — 숫자 뒤 `-beta` · `rc1` · `.alpha`. 제목에 그 낱말이 그냥 나오는 것("beta program")은 아니다
 */
export const isTestRelease = (title: string): boolean =>
  /\d[-.+_]?(alpha|beta|rc|preview|nightly|canary|snapshot|dev)([-.+_]?\d+)*(?![a-z])/i.test(title) || /\b(testnet|devnet)[ -]only\b/i.test(title);

/** 지금 부를 때인가 — 처음 · 간격이 지남 · 실패 뒤 `OFFICIAL_RETRY_MS` */
export const officialPollDue = (
  kind: OfficialSourceKind,
  last: { status: string; polledAt: Date } | null,
  now: Date,
): boolean => {
  if (!last) return true;
  const wait = last.status === "failed" ? OFFICIAL_RETRY_MS : OFFICIAL_POLL_MS[kind];
  return now.getTime() - last.polledAt.getTime() >= wait;
};

/** 제목에 프로젝트 이름이 없으면 머리에 붙인다(대소문자 무시) — 사실 추출 · 사건 종류가 제목을 읽는다 */
export const officialTitle = (project: string, raw: string): string => {
  const title = raw.replace(/\s+/g, " ").trim();
  const head = project.replace(/\(.*?\)/g, "").trim();
  if (title.length === 0) return head;
  return title.toLowerCase().includes(head.toLowerCase()) ? title : `${head} ${title}`;
};

/**
 * 마크다운 → 문단(글자만) — 줄 단위. 그림 · HTML 태그 · 코드 울타리 줄은 버리고, 링크는 글자만, 머리 · 목록 · 인용 기호 · 강조 · 코드 따옴표를 뗀다.
 * 표 줄은 칸을 " · " 로 잇는다(날짜 · 블록 높이 같은 사실이 표에 있다). 구분선 · 빈 줄은 버린다
 */
export const markdownParagraphs = (md: string): string[] => {
  const out: string[] = [];
  let fenced = false;
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (/^(```|~~~)/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    if (/^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/.test(line)) continue; // 표 구분 줄
    if (/^([-*_]\s*){3,}$/.test(line)) continue; // 구분선
    let text = line
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "") // 그림
      .replace(/<[^>]+>/g, " ") // HTML 태그
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // 링크 → 글자
      .replace(/^#{1,6}\s+/, "") // 머리
      .replace(/^>\s?/, "") // 인용
      .replace(/^([-*+]|\d+\.)\s+(\[[ xX]\]\s+)?/, "") // 목록 · 체크 상자
      .replace(/(\*\*|__)(.*?)\1/g, "$2") // 굵게
      .replace(/`([^`]*)`/g, "$1"); // 코드 따옴표
    if (text.startsWith("|") || text.endsWith("|")) {
      text = text.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()).filter(Boolean).join(" · ");
    }
    text = text.replace(/\s+/g, " ").trim();
    if (text.length > 0) out.push(text);
  }
  return out;
};

/**
 * 원천 항목 → 본문 행. 순수 — 고르는 규칙:
 * - 시험판 빼고(표시 · 이름) · 게시가 `now - OFFICIAL_LOOKBACK_MS` 뒤 · 미래 게시 시각은 지금으로(사실의 시각은 게시 · 받은 시각 중 늦은 쪽이다)
 * - 최신순 `OFFICIAL_ITEMS_PER_POLL` 개 · 같은 주소 한 번
 * - `body` 가 있는 종류(GitHub): 마크다운 문단이 `OFFICIAL_MIN_BODY_CHARS` 보다 짧으면 버린다. 없는 종류(rss): 문단 `null` = 원문을 받는다
 */
export const officialBodies = (def: OfficialSourceDef, items: readonly OfficialItem[], now: Date): OfficialBodyRow[] => {
  const since = now.getTime() - OFFICIAL_LOOKBACK_MS;
  const seen = new Set<string>();
  const out: OfficialBodyRow[] = [];
  const sorted = [...items]
    .filter((i) => !i.prerelease && !(def.kind === "github_releases" && isTestRelease(i.title)) && !Number.isNaN(i.publishedAt.getTime()) && i.publishedAt.getTime() >= since && i.url.length > 0)
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  for (const item of sorted) {
    if (out.length >= OFFICIAL_ITEMS_PER_POLL) break;
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    let paragraphs: string[] | null = null;
    if (item.body !== null) {
      paragraphs = markdownParagraphs(item.body);
      if (paragraphs.join(" ").length < OFFICIAL_MIN_BODY_CHARS) continue;
    }
    out.push({
      url: item.url,
      outletId: def.id,
      title: officialTitle(def.project, item.title),
      publishedAt: item.publishedAt.getTime() > now.getTime() ? now : item.publishedAt,
      symbols: [def.symbol],
      paragraphs,
    });
  }
  return out;
};
