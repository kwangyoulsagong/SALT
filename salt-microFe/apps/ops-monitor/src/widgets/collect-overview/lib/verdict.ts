import { CellState, FeedStatus, type FeedState, type Snapshot } from "@/entities/collector";

export enum VerdictTone {
  Ok = "ok",
  Warn = "warn",
  Crit = "crit",
  Muted = "muted",
}

export interface Verdict {
  tone: VerdictTone;
  /** 아이콘 모양 */
  icon: CellState;
  problems: number;
  live: number;
}

/** 판정 알약 — 가장 나쁜 상태의 색 · 모양. 판정은 서버가 했고 여기서는 세기만 한다 */
export const verdictOf = (snapshot: Snapshot | null, feed: FeedState): Verdict => {
  if (!snapshot || feed.status === FeedStatus.Loading || feed.status === FeedStatus.Pending) {
    return { tone: VerdictTone.Muted, icon: CellState.Unknown, problems: 0, live: 0 };
  }
  const r = snapshot.rollup;
  const problems = r.crit + r.warn + r.unk;
  const live = r.ok + r.warn + r.crit + r.unk + r.rest;
  if (r.crit) return { tone: VerdictTone.Crit, icon: CellState.Crit, problems, live };
  if (r.warn) return { tone: VerdictTone.Warn, icon: CellState.Warn, problems, live };
  if (r.unk) return { tone: VerdictTone.Muted, icon: CellState.Unknown, problems, live };
  return { tone: VerdictTone.Ok, icon: CellState.Ok, problems, live };
};

/** 마지막 판정이 이만큼 묵으면 멈춘 것으로 본다(서버는 매분 판정, 화면은 매분 읽는다) */
export const STALE_MS = 150_000;
