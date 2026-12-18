import { CellState, CollectorKind, CollectorState, type CollectorRow } from "./types";

/** 나쁜 순서 — 중단 · 멈춤 → 지연 → 모름 → 진행 → 정상 → 대기 → 쉼 → 끝 */
export const STATE_RANK: Record<CollectorState, number> = {
  [CollectorState.Crit]: 0,
  [CollectorState.Stall]: 0,
  [CollectorState.Warn]: 1,
  [CollectorState.Unknown]: 2,
  [CollectorState.Run]: 3,
  [CollectorState.Ok]: 4,
  [CollectorState.Wait]: 5,
  [CollectorState.Rest]: 6,
  [CollectorState.Done]: 7,
};

/** 볼 일이 없는 상태 — 정상 · 쉼 · 끝 · 대기 · 진행 */
const QUIET = new Set<CollectorState>([
  CollectorState.Ok,
  CollectorState.Rest,
  CollectorState.Done,
  CollectorState.Wait,
  CollectorState.Run,
]);

export const isQuiet = (state: CollectorState): boolean => QUIET.has(state);

export const isBackfill = (row: CollectorRow): boolean => row.kind === CollectorKind.Backfill;

/** 나쁜 상태 먼저, 같으면 번호 순(`K2` < `K13`) */
export const compareRows = (a: CollectorRow, b: CollectorRow): number =>
  STATE_RANK[a.state] - STATE_RANK[b.state] || a.id.localeCompare(b.id, "en", { numeric: true });

/** 상태를 칸 이름으로 — 같은 색 · 같은 모양을 쓰게 */
export const cellOf = (state: CollectorState): CellState => state as unknown as CellState;

/** 백필 진행률 % (끝이면 100, 모르면 null) */
export const progressPercent = (row: CollectorRow): number | null => {
  if (row.progress != null) return Math.floor(row.progress * 100);
  return row.state === CollectorState.Done ? 100 : null;
};
