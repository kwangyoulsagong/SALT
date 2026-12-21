// 로그 꼬리 읽기(OPS-006 FR-7, 임시) — 로그로만 아는 신호를 사실(fact)로 옮겨 이력에 남긴다.
// 실행 원장(collector_run)이 이미 주는 것(스케줄 중복 · 실패 · 백필 남음 · 마켓 목록)은 여기서 읽지 않는다.
// 남은 것: KIS 10분 · 3종 결함 10분 · 수면/깸 · 이벤트 루프 막힘 · BFF 시세 워커 오류. 원장에 생기면 그 파서를 지운다.
import { closeSync, openSync, readSync, statSync } from "node:fs";
import { triadLine } from "./words.mjs";

const TS = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})/;
const ANSI = /\x1b\[[0-9;]*m/g;
const ms = (d, t) => Date.parse(`${d}T${t}+09:00`);

/**
 * 줄들 → 사실. 시각 없는 줄(console.log)은 바로 앞 줄의 시각을 빌린다.
 * source = 'server' | 'bff-worker' | 'bff-ws'
 */
export const parseLines = (text, source = "server", carry = null) => {
  const facts = [];
  let last = carry;
  for (const raw of text.split("\n")) {
    const line = raw.replace(ANSI, "");
    if (!line) continue;
    const m = line.match(TS);
    if (m) last = { d: m[1], t: ms(m[1], m[2]) };
    if (!last) continue;
    const t = last.t;
    if (source === "bff-ws") {
      // 10분 요약(bff/src/websocket/feed-summary.ts) — 화면이 받는 시세의 나이(OPS-010)
      const sm = line.match(/BFF 화면 시세 10분: 접속 (\d+) · 구독 (\d+) · 마지막 시세 (?:(\d+)초 전|-)/);
      if (sm) facts.push({ k: "wsSummary", t, clients: +sm[1], subscribed: +sm[2], lastAgoSec: sm[3] == null ? null : +sm[3] });
      continue;
    }
    if (source === "bff-worker") {
      // 10분 요약(bff/src/workers/price-summary.ts) — 정상 신호. 줄에 '실패' 낱말이 있어 오류 판정보다 먼저 가른다(OPS-008)
      const sm = line.match(/BFF 시세 10분: 반영 (\d+) · 관심 실패 (\d+) · 보유 실패 (\d+) · 구독 (\d+) · 캐시 (\d+) · 마지막 시세 (?:(\d+)초 전|-)/);
      if (sm) {
        facts.push({ k: "bffSummary", t, flushes: +sm[1], fails: +sm[2] + +sm[3], subscribed: +sm[4], cached: +sm[5], lastAgoSec: sm[6] == null ? null : +sm[6] });
        continue;
      }
      if (/\[error\]|\bError\b|실패/.test(line)) facts.push({ k: "bffError", t, msg: line.slice(0, 200) });
      continue;
    }
    if (line.includes("KIS 10분")) {
      let calls = 0, fails = 0, over = 0;
      for (const g of line.matchAll(/[A-Z0-9]+ (\d+)\/(\d+)\/(\d+)/g)) {
        calls += +g[1];
        fails += +g[2];
        over += +g[3];
      }
      const consec = +(line.match(/연속 실패 (\d+)/)?.[1] ?? 0);
      const tokens = +(line.match(/오늘 토큰 (\d+)/)?.[1] ?? 0);
      const state = line.match(/상태 (\S+)/)?.[1] ?? null;
      facts.push({ k: "kis", t, calls, fails, over, consec, tokens, state });
    } else if (line.includes("3종 결함 10분")) {
      const sum = +(line.match(/합 (\d+)/)?.[1] ?? NaN);
      facts.push({ k: "triad", t, sum, detail: line.split("10분: ")[1]?.slice(0, 200) ?? "" });
    } else if (line.includes("💤→☀️")) {
      // "💤→☀️ 수면 10:35~10:45(10분)" — 줄 날짜 기준, 자정을 넘으면 앞날
      const g = line.match(/수면 (\d{2}:\d{2})~(\d{2}:\d{2})/);
      if (g) {
        let from = ms(last.d, `${g[1]}:00`);
        const to = ms(last.d, `${g[2]}:00`);
        if (from > to) from -= 86_400_000;
        facts.push({ k: "sleep", t, from, to });
      }
    } else if (line.includes("깸 따라잡기 끝")) {
      facts.push({ k: "wakeDone", t });
    } else if (line.includes("이벤트 루프 막힘")) {
      const maxMs = +(line.match(/"maxMs":(\d+)/)?.[1] ?? 0);
      facts.push({ k: "loop", t, maxMs });
    }
  }
  return { facts, carry: last };
};

/**
 * 파일 꼬리 — 지난번 읽은 자리부터. 파일이 바뀌거나(자정 회전 — 링크가 새 날짜 파일을 가리킴) 줄면 처음부터.
 * state = { ino, offset, carry } (호출자가 들고 있다). 첫 읽기는 끝에서 maxBytes 앞부터.
 */
export const readTail = (path, state = {}, source = "server", maxBytes = 4 * 1024 * 1024) => {
  let st;
  try {
    st = statSync(path);
  } catch {
    return { facts: [], state, missing: true };
  }
  let start;
  let partial = false;
  if (state.ino === st.ino && st.size >= (state.offset ?? 0)) start = state.offset ?? 0;
  else if (state.ino == null) {
    start = Math.max(0, st.size - maxBytes);
    partial = start > 0;
  } else start = 0; // 회전(새 날짜 파일) · 잘림 — 처음부터
  if (st.size - start > maxBytes) {
    start = st.size - maxBytes;
    partial = true;
  }
  const len = st.size - start;
  if (len <= 0) return { facts: [], state: { ...state, ino: st.ino, offset: st.size } };
  const buf = Buffer.alloc(len);
  const fd = openSync(path, "r");
  try {
    readSync(fd, buf, 0, len, start);
  } finally {
    closeSync(fd);
  }
  // 덜 쓴 마지막 줄은 다음에 · 중간부터 읽었으면 첫 조각 줄을 버린다
  const end = buf.lastIndexOf(0x0a);
  if (end < 0) return { facts: [], state: { ...state, ino: st.ino, offset: start } };
  const from = partial ? buf.indexOf(0x0a) + 1 : 0;
  const text = buf.subarray(from, end + 1).toString("utf8");
  const { facts, carry } = parseLines(text, source, state.carry ?? null);
  return { facts, state: { ino: st.ino, offset: start + end + 1, carry } };
};

/** KIS 한도 — 최근 1시간(줄 6개) 합의 초과율(%) · 연속 실패 */
export const kisSummary = (facts, now) => {
  const recent = facts.filter((f) => f.k === "kis" && f.t > now - 3_600_000);
  const lastLine = facts.filter((f) => f.k === "kis").at(-1) ?? null;
  if (!recent.length) return { lastAt: lastLine?.t ?? null, value: null, detail: "최근 1시간 KIS 줄 없음" };
  const calls = recent.reduce((n, f) => n + f.calls, 0);
  const over = recent.reduce((n, f) => n + f.over, 0);
  const consec = recent.at(-1).consec;
  const rate = calls > 0 ? (over * 100) / calls : 0;
  return {
    lastAt: recent.at(-1).t,
    value: rate,
    force: consec > 0 ? "crit" : null,
    detail: `초과 ${rate.toFixed(1)}% (1시간 호출 ${calls} · 초과 ${over})${consec ? ` · 연속 실패 ${consec}` : ""} · 오늘 토큰 ${recent.at(-1).tokens}`,
  };
};

export const triadSummary = (facts) => {
  const last = facts.filter((f) => f.k === "triad").at(-1);
  if (!last) return { lastAt: null, value: null, detail: "3종 결함 줄 없음" };
  return { lastAt: last.t, value: last.sum, detail: `합 ${last.sum} — ${triadLine(last.detail)}` };
};
