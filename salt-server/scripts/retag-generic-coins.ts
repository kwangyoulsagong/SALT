/**
 * 일반 낱말 상장명에 잘못 붙은 꼬리표 떼기(`SRV-REQ-269`) — STABLE · MEME2 태그를 지금 규칙으로 다시 재서, 규칙이 잇지 않는 것만 뗀다.
 * 다른 종목에도 붙은 사실은 남기고 꼬리표만 뗀다. 남는 종목이 없는 사실만 지운다. 여러 번 돌려도 같다.
 *
 *   ./node_modules/.bin/tsx scripts/retag-generic-coins.ts            # 셈만
 *   ./node_modules/.bin/tsx scripts/retag-generic-coins.ts --apply
 */
import "dotenv/config";

import { buildCoinAliases, tagCoinSymbols } from "../src/news/domain/CoinTags";
import prisma from "../src/shared/infrastructure/prisma";

const TARGETS = ["STABLE", "MEME2"];

const main = async () => {
  const master = await prisma.$queryRaw<Array<{ symbol: string; korean_name: string | null; english_name: string | null }>>`
    SELECT symbol, korean_name, english_name FROM market_assets WHERE symbol = ANY(${TARGETS}::text[])`;
  const aliases = buildCoinAliases(master.map((m) => ({ symbol: m.symbol, koreanName: m.korean_name ?? "", englishName: m.english_name ?? "" })));
  console.log("이름", JSON.stringify(master));
  const bodies = await prisma.$queryRaw<Array<{ key: string; title: string; symbols: string[] }>>`
    SELECT key, title, symbols FROM news_ai_body WHERE symbols && ${TARGETS}::text[]`;
  const articles = await prisma.$queryRaw<Array<{ id: string; title: string; summary: string | null; symbols: string[] }>>`
    SELECT id, title, summary, symbols FROM news_articles WHERE symbols && ${TARGETS}::text[]`;
  const drop = (title: string, symbols: string[]) => {
    const keep = new Set(tagCoinSymbols(title, aliases));
    return TARGETS.filter((t) => symbols.includes(t) && !keep.has(t));
  };
  const b = bodies.map((r) => ({ ...r, off: drop(r.title, r.symbols) }));
  const a = articles.map((r) => ({ ...r, off: drop(`${r.title}\n${r.summary ?? ""}`, r.symbols) }));
  console.log("남기는 제목:"); for (const r of [...b, ...a]) if (r.off.length === 0) console.log("  ", r.symbols.join("/"), r.title.slice(0, 80));
  console.log(`본문 행 ${b.length} 중 ${b.filter((r) => r.off.length).length} · 기사 ${a.length} 중 ${a.filter((r) => r.off.length).length} 에서 뗀다`);
  const pairs = b.flatMap((r) => r.off.map((s) => ({ key: r.key, s })));
  const facts = await prisma.$queryRaw<Array<{ only: number; multi: number }>>`
    SELECT count(*) FILTER (WHERE cardinality(f.symbols) = 1)::int AS only, count(*) FILTER (WHERE cardinality(f.symbols) > 1)::int AS multi
    FROM extracted_fact f JOIN unnest(${pairs.map((p) => p.key)}::text[], ${pairs.map((p) => p.s)}::text[]) AS u(key, s) ON f.source_key = u.key AND u.s = ANY(f.symbols)`;
  console.log("사실:", JSON.stringify(facts[0]), "(only = 지움 · multi = 꼬리표만 뗌)");
  if (process.argv[2] !== "--apply") return;
  await prisma.$transaction(async (tx) => {
    for (const s of TARGETS) {
      const keys = pairs.filter((p) => p.s === s).map((p) => p.key);
      const ids = a.filter((r) => r.off.includes(s)).map((r) => r.id);
      const f = await tx.$executeRaw`UPDATE extracted_fact SET symbols = array_remove(symbols, ${s}) WHERE source_key = ANY(${keys}::text[]) AND ${s} = ANY(symbols)`;
      const n = await tx.$executeRaw`UPDATE news_ai_body SET symbols = array_remove(symbols, ${s}) WHERE key = ANY(${keys}::text[])`;
      const m = await tx.$executeRaw`UPDATE news_articles SET symbols = array_remove(symbols, ${s}) WHERE id = ANY(${ids}::text[])`;
      console.log(s, "사실", f, "본문 행", n, "기사", m);
    }
    const gone = await tx.$executeRaw`DELETE FROM extracted_fact WHERE cardinality(symbols) = 0 AND source_key = ANY(${pairs.map((p) => p.key)}::text[])`;
    console.log("지운 사실", gone);
  });
};
main().finally(() => prisma.$disconnect());
