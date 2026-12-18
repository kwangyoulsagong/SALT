/**
 * 모니터 서버(`ops/collect-monitor/src/server.mjs`) 응답 계약 — 판정은 서버가 한다. 화면은 그리기만.
 */
export enum CollectorState {
  Ok = "ok",
  Warn = "warn",
  Crit = "crit",
  Unknown = "unk",
  Rest = "rest",
  Run = "run",
  Wait = "wait",
  Stall = "stall",
  Done = "done",
}

/** 24칸 띠의 칸 — 상태 + 기록 없음 */
export enum CellState {
  Ok = "ok",
  Warn = "warn",
  Crit = "crit",
  Unknown = "unk",
  Rest = "rest",
  Run = "run",
  Wait = "wait",
  Stall = "stall",
  Done = "done",
  Missing = "miss",
}

export enum CollectorKind {
  Realtime = "realtime",
  Check = "check",
  Backfill = "backfill",
}

export enum CellsKind {
  Hours = "hours",
  Runs = "runs",
}

export enum ProgressUnit {
  Time = "time",
  Count = "count",
}

export enum TrendRange {
  Day = "24h",
  Week = "7d",
}

export interface CollectorRow {
  id: string;
  group: string;
  name: string;
  kind: CollectorKind;
  state: CollectorState;
  procs?: string[];
  detail?: string;
  note?: string;
  cause?: string | null;
  label?: string;
  cells?: CellState[];
  cellsKind?: CellsKind;
  jobs?: string[];
  lastAt?: number | null;
  next?: number | null;
  value?: number | null;
  total?: number | null;
  age?: number | null;
  unit?: ProgressUnit;
  progress?: number | null;
  remaining?: number | null;
  eta?: number | null;
  pos?: number | null;
  target?: number | null;
  lastError?: string | null;
}

export interface Rollup {
  crit: number;
  warn: number;
  unk: number;
  ok: number;
  rest: number;
  run: number;
  stall: number;
  wait: number;
  done: number;
}

export interface Chips {
  process: string;
  processDown: string[];
  db: string;
  lastWake: number | null;
  kis: string;
  kisBad: boolean;
  runTree?: string;
}

export interface QueryTiming {
  ms: number;
  error: string | null;
}

export interface Snapshot {
  at: number;
  rollup: Rollup;
  rows: CollectorRow[];
  chips: Chips;
  dbError: string | null;
  queries: Record<string, QueryTiming>;
}

/** 첫 회차 전이면 서버가 `{ error }` 만 준다 */
export interface SnapshotPending {
  error: string;
}

export interface CollectorGroup {
  key: string;
  name: string;
}

export interface StateBucket {
  t: number;
  gap?: boolean;
  crit: number;
  warn: number;
  unk: number;
  ok: number;
  rest: number;
  problems: number;
}

export interface KisBucket {
  t: number;
  gap?: boolean;
  calls: number;
  over: number;
}

export interface Trend {
  at: number;
  range: TrendRange;
  states: StateBucket[];
  kis: KisBucket[];
  ages: { t0: number; step: number; ages: Record<string, (number | null)[]> };
}

export interface SeriesPoint {
  t: number;
  s: CellState | null;
  age: number | null;
  pos: number | null;
}

export interface CollectorConfig {
  id: string;
  warnMin?: number;
  critMin?: number;
  todo?: string;
  [key: string]: unknown;
}

export interface CollectorDetail {
  row: CollectorRow;
  cfg: CollectorConfig;
  series: SeriesPoint[];
  sqls: { name: string; text: string }[];
  logLines: string[];
  marks: { t: number; label: string }[];
}

/** 모니터 서버에 닿았나 — 머리 판정 알약 · 안내 띠가 같이 읽는다 */
export enum FeedStatus {
  Loading = "loading",
  Live = "live",
  /** 서버는 떴는데 첫 회차 전 */
  Pending = "pending",
  /** 서버에 닿지 않음(네트워크) */
  Unreachable = "unreachable",
  /** 서버가 오류 응답(HTTP 5xx 등) */
  Failed = "failed",
}

export interface FeedState {
  status: FeedStatus;
  httpStatus?: number;
  /** 첫 회차 전 · 서버가 준 글 */
  message?: string;
}
