/**
 * 버린 DART 본문 되받기(`SRV-REQ-268`) — 접수 직후 014 를 영구 없음으로 적은 행(`via='dart'` · `status='empty'`)을 다시 부른다.
 * 받아지면 그 행을 본문으로 바꾼다. 그래도 없으면 그대로 둔다 — 여러 번 돌려도 같다.
 *
 *   ./node_modules/.bin/tsx scripts/recover-dart-bodies.ts 2026-11-18            # 셈만
 *   ./node_modules/.bin/tsx scripts/recover-dart-bodies.ts 2026-11-18 --apply
 */
import "dotenv/config";
import { createHash } from "node:crypto";

import { DartClient } from "../src/news/infrastructure/DartClient";
import prisma from "../src/shared/infrastructure/prisma";

const [since, flag] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(since ?? "") || !process.env.DART_API_KEY) throw new Error("사용: recover-dart-bodies.ts YYYY-MM-DD [--apply] · DART_API_KEY 필요");

const main = async () => {
  const dart = new DartClient(process.env.DART_API_KEY!);
  const rows = await prisma.$queryRaw<Array<{ key: string }>>`
    SELECT key FROM news_ai_body WHERE via = 'dart' AND status = 'empty' AND title_published_at >= ${new Date(`${since}T00:00:00+09:00`)}
    ORDER BY title_published_at DESC`;
  console.log(`대상 ${rows.length}`);
  if (flag !== "--apply") return;
  const out = { ok: 0, missing: 0, failed: 0 };
  for (const [i, { key }] of rows.entries()) {
    if (i > 0) await new Promise((r) => setTimeout(r, 400));
    try {
      const paragraphs = await dart.document(key.slice("dart:".length));
      if (paragraphs.length === 0) { out.missing += 1; continue; }
      const joined = paragraphs.join("\n");
      const at = new Date();
      // 알게 된 시각 = 지금 받은 시각 — 지난 시각으로 적으면 그때 몰랐던 사실을 알았던 것이 된다(time-and-leakage)
      out.ok += await prisma.$executeRaw`
        UPDATE news_ai_body SET status = 'ok', paragraphs = ${JSON.stringify(paragraphs)}::jsonb, body_hash = ${createHash("sha256").update(joined).digest("hex")},
          body_chars = ${joined.length}, fetched_at = ${at}, refetched_at = ${at}, extracted_at = NULL, extract_attempts = 0, purged_at = NULL
        WHERE key = ${key} AND status = 'empty'`;
    } catch (error) {
      if (String((error as { code?: string }).code ?? "").match(/^DART_01[34]$/)) out.missing += 1;
      else { out.failed += 1; console.log(key, String((error as Error).message).slice(0, 80)); }
    }
  }
  console.log(JSON.stringify(out));
};
main().finally(() => prisma.$disconnect());
