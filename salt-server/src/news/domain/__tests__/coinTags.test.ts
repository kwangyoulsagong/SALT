import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { OUTLETS } from "../Outlets";
import { type CoinName, AMBIGUOUS_KO, AMBIGUOUS_TICKERS, buildCoinAliases, koreanNames, tagCoinSymbols } from "../CoinTags";
import { coinRssOutlets, outletRssTitles } from "../OutletRssTitles";

/**
 * 코인 기사 종목 태그(`SRV-REQ-072`).
 *
 * 불변식: 태그 = 코인 마스터에 있는 심볼만 · 이름이 그 자리에서 낱말로 쓰였을 때만. 경계 표는 2026-12-02 실데이터 표본에서 뽑았다
 * (옛 규칙의 거짓 태그 `ETF` · `BIT` · `IPO` 와 새 규칙 1차 표본의 거짓 양성 — 셀로맥스사이언스 · 세이프머니 · 메탈슬러그 · 엔비디아 GTC · $META).
 */

const MASTER: CoinName[] = [
  { symbol: "BTC", koreanName: "비트코인", englishName: "Bitcoin" },
  { symbol: "BCH", koreanName: "비트코인캐시", englishName: "Bitcoin Cash" },
  { symbol: "ETH", koreanName: "이더리움", englishName: "Ethereum" },
  { symbol: "ETC", koreanName: "이더리움클래식", englishName: "Ethereum Classic" },
  { symbol: "XRP", koreanName: "엑스알피(리플)", englishName: "XRP" },
  { symbol: "NEAR", koreanName: "니어프로토콜", englishName: "NEAR Protocol" },
  { symbol: "HYPE", koreanName: "하이퍼리퀴드", englishName: "Hyperliquid" },
  { symbol: "PIEVERSE", koreanName: "파이버스", englishName: "Pieverse" },
  { symbol: "ON", koreanName: "오로치네트워크", englishName: "Orochi Network" },
  { symbol: "MON", koreanName: "모나드", englishName: "Monad" },
  { symbol: "NEO", koreanName: "네오", englishName: "NEO" },
  { symbol: "STX", koreanName: "스택스", englishName: "Stacks" },
  { symbol: "MMT", koreanName: "모멘텀", englishName: "Momentum" },
  { symbol: "CELO", koreanName: "셀로", englishName: "Celo" },
  { symbol: "SEI", koreanName: "세이", englishName: "Sei" },
  { symbol: "MTL", koreanName: "메탈", englishName: "Metal" },
  { symbol: "GTC", koreanName: "깃코인", englishName: "Gitcoin" },
  { symbol: "META", koreanName: "메타", englishName: "Metadium" },
  { symbol: "TRX", koreanName: "트론", englishName: "TRON" },
  { symbol: "SOL", koreanName: "솔라나", englishName: "Solana" },
  { symbol: "ID", koreanName: "스페이스아이디", englishName: "SPACE ID" },
  { symbol: "TRUMP", koreanName: "오피셜트럼프", englishName: "Official Trump" },
  { symbol: "STABLE", koreanName: "스테이블", englishName: "Stable" },
  { symbol: "MEME2", koreanName: "밈코인", englishName: "Memecoin" },
  { symbol: "CVC", koreanName: "시빅", englishName: "Civic" },
];

describe("상장명이 일반 낱말인 코인 (SRV-REQ-269)", () => {
  const rows: Array<[string, string[]]> = [
    ["카카오페이, 美 코인베이스와 원화 스테이블코인 사업 협력", []],
    ["프랑스 하원, 스테이블코인 전환 과세안 제외", []],
    ["신규 밈코인, 시총 1조원 돌파 사례 없어", []],
    ["Stable coins face new rules under STABLE Act", []],
    ["CVC캐피탈, 거래소 지분 인수 추진", []],
    ["스테이블(STABLE), 메인넷 업그레이드", ["STABLE"]],
    ["밈코인 급락 속 비트코인만 상승", ["BTC"]],
  ];
  for (const [title, want] of rows) it(title, () => assert.deepEqual(tagCoinSymbols(title, buildCoinAliases(MASTER)), want));
});
const aliases = buildCoinAliases(MASTER);
const tag = (text: string) => tagCoinSymbols(text, aliases);

describe("tagCoinSymbols — 허용 경계", () => {
  const table: Array<[string, string, string[]]> = [
    ["한글명 + 조사", "비트코인이 9만달러를 넘었다", ["BTC"]],
    ["긴 이름이 먼저 — 비트코인캐시는 BTC 가 아니다", "비트코인캐시 블록 100개", ["BCH"]],
    ["긴 이름이 먼저 — 이더리움클래식", "이더리움클래식 하드포크", ["ETC"]],
    ["괄호 안 한글명(리플)", "리플, 11월 24.5% 하락", ["XRP"]],
    ["보탬 이름(니어)", "니어 AI 클라우드 출시", ["NEAR"]],
    ["여섯 글자 이상 심볼 — 옛 규칙(3~5자)이 놓쳤다", "PIEVERSE 70% 급등", ["PIEVERSE"]],
    ["마스터 한글명 — 옛 사전 17개 밖", "파이버스 72.76% 급등", ["PIEVERSE"]],
    ["두 글자 심볼은 한글명으로", "오로치네트워크(ON) 원화 마켓 추가", ["ON"]],
    ["흔한 약어 심볼도 괄호 표기는 잇는다", "스택스(STX) 본드 설정", ["STX"]],
    ["괄호 표기 + 일상어 한글명", "모멘텀(MMT) 62% 급등", ["MMT"]],
    ["영문명 — 대소문자 그대로", "Former engineer pleads guilty on Hyperliquid", ["HYPE"]],
    ["짧은 한글명 + 코인 낱말", "솔라나재단, 새 지원금 발표", ["SOL"]],
    ["짧은 한글명 + 띄어쓰기", "세이 블록체인에서 출시", ["SEI"]],
    ["보탬 이름 — 띄어 쓴 표기", "'트럼프 코인' 80% 증발", ["TRUMP"]],
    ["두 종목", "비트코인·이더리움 동반 하락", ["BTC", "ETH"]],
  ];
  for (const [name, text, want] of table) it(name, () => assert.deepEqual(tag(text), want));
});

describe("tagCoinSymbols — 거절 경계", () => {
  const table: Array<[string, string]> = [
    ["마스터에 없는 대문자 낱말(옛 ETF 390건 · IPO · CEO)", "ETF 자금 유입…CEO 발언 IPO 연기"],
    ["영문명 앞 세 글자(옛 BIT 311건)", "BIT 지표 공개"],
    ["흔한 약어 심볼 그대로(NEO · MON · STX)", "NEO 데이터센터 · MON 거래 · STX조선 수주"],
    ["국내 회사 이름에 붙은 심볼", "STX엔진 수주 공시"],
    ["행사 이름과 같은 심볼(엔비디아 GTC)", "엔비디아 GTC 첫 세션"],
    ["달러 표기는 미국 주식과 겹친다($META)", "메타($META) 뮤즈 영국 출시"],
    ["일상어 한글명(모멘텀 · 네오 · 메타)", "하락 모멘텀 지속…네오위즈 · 메타 플랫폼"],
    ["앞 글자가 한글 — 시니어의 니어", "시니어 투자자 늘어"],
    ["앞 글자가 '-' — e-트론", "아우디 e-트론 단종"],
    ["짧은 한글명 뒤 다른 낱말 — 셀로맥스사이언스", "셀로맥스사이언스 자기주식 취득"],
    ["짧은 한글명 뒤 다른 낱말 — 세이프머니", "두나무 순익 898억 - 세이프머니"],
    ["짧은 한글명 뒤 다른 낱말 — 메탈슬러그", "'메탈슬러그' 실사 영화화"],
    ["영문 일상어 영문명(Momentum)", "Momentum fades as traders exit"],
    ["영숫자 경계 — 단어 안 대문자", "BTCS warns SEC"],
    ["두 글자 심볼 그대로(ID)", "아이디(ID) 도용 주의"],
  ];
  for (const [name, text] of table) it(name, () => assert.deepEqual(tag(text), []));
});

describe("buildCoinAliases", () => {
  it("괄호 안팎 한글명 둘 다", () => assert.deepEqual(koreanNames("엑스알피(리플)"), ["엑스알피", "리플"]));
  it("보탬 이름은 마스터에 그 심볼이 있을 때만 — 없는 코인을 태그하지 않는다", () => {
    const only = buildCoinAliases([{ symbol: "BTC", koreanName: "비트코인", englishName: "Bitcoin" }]);
    assert.equal(only.some((a) => a.symbol !== "BTC"), false);
    assert.deepEqual(tagCoinSymbols("니어 · 카르다노 · 리플", only), []);
  });
  it("긴 이름이 먼저 오도록 정렬된다", () => {
    for (let i = 1; i < aliases.length; i++) assert.ok(aliases[i - 1].name.length >= aliases[i].name.length);
  });
  it("일상어 · 약어 목록에 빈 값이 없다", () => {
    assert.equal([...AMBIGUOUS_KO].some((n) => n.trim() === ""), false);
    assert.equal([...AMBIGUOUS_TICKERS].some((n) => n !== n.toUpperCase() || n.trim() === ""), false);
  });
});

describe("outletRssTitles — 코인 매체 RSS 항목을 AI 경로 제목으로(SRV-REQ-072)", () => {
  const at = new Date("2026-12-01T12:57:04Z");
  const item = (outletId: string, title: string) => ({ key: `coin:rss:${outletId}:${title}`, url: `https://${outletId}.example/${title}`, outletId, title, publishedAt: at });

  it("대상 매체 = 코인 · 약관 ok · RSS 있음 — 막힌 매체(코인리더스 · 코인데스크)와 국내 매체는 빠진다", () => {
    const ids = coinRssOutlets(OUTLETS).map((o) => o.id);
    assert.ok(ids.includes("tokenpost"));
    assert.equal(ids.includes("coinreaders"), false);
    assert.equal(ids.includes("coindesk"), false);
    assert.equal(ids.includes("fnnews"), false);
  });

  it("1~2종목 항목만 · 원문 주소가 곧 항목 주소 · 매체 이름으로", () => {
    const got = outletRssTitles(
      [
        item("tokenpost", "하이퍼리퀴드 고래 2명"),
        item("tokenpost", "엔비디아 실적 발표"),
        item("tokenpost", "비트코인·이더리움·솔라나 동반 하락"),
        item("coinreaders", "비트코인 급등"),
        item("fnnews", "비트코인 급등"),
      ],
      aliases,
      OUTLETS,
    );
    assert.equal(got.length, 1);
    assert.deepEqual(
      { market: got[0].market, outletName: got[0].outletName, directUrl: got[0].directUrl, symbols: got[0].symbols },
      { market: "coin", outletName: "토큰포스트", directUrl: "https://tokenpost.example/하이퍼리퀴드 고래 2명", symbols: ["HYPE"] },
    );
  });
});
