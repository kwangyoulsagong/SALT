import { CellState, CollectorState } from "./types";

/** 상태 이름 — 칸 · 표지 · 범례가 같은 말을 쓴다 */
export const STATE_LABEL: Record<CellState, string> = {
  [CellState.Ok]: "정상",
  [CellState.Warn]: "지연",
  [CellState.Crit]: "중단",
  [CellState.Unknown]: "모름",
  [CellState.Rest]: "쉼",
  [CellState.Run]: "진행",
  [CellState.Wait]: "대기",
  [CellState.Stall]: "멈춤",
  [CellState.Done]: "끝",
  [CellState.Missing]: "기록 없음",
};

/** 상태 뜻 — 범례 · 떠 있는 설명 */
export const STATE_MEANING: Partial<Record<CollectorState, string>> = {
  [CollectorState.Ok]: "제때 들어오고 있어요",
  [CollectorState.Warn]: "들어올 때가 지났는데 아직이에요",
  [CollectorState.Crit]: "한참 동안 안 들어와요",
  [CollectorState.Unknown]: "확인할 신호가 없어요",
  [CollectorState.Rest]: "장이 닫혔거나 맥이 잠들어 원래 안 들어오는 시간이에요",
};

export const COLLECTOR_MESSAGES = {
  cellsAria: (summary: string) => `최근 24칸 — ${summary}`,
  cellHour: (hour: string) => `${hour}시`,
  cellRun: (n: number) => `${n}번째 전 회차`,
  sparkAria: "최근 24시간 데이터 나이 흐름",
} as const;
