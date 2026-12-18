import { isQuiet, type CollectorRow } from "@/entities/collector";

export enum ViewMode {
  All = "all",
  Problems = "problems",
}

export interface CollectorFilter {
  query: string;
  mode: ViewMode;
}

/** 번호 · 이름 · 설명에 찾는 글자가 들어갔나 + 문제만이면 조용한 줄을 뺀다 */
export const matchesFilter = (row: CollectorRow, { query, mode }: CollectorFilter): boolean => {
  if (mode === ViewMode.Problems && isQuiet(row.state)) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return `${row.id} ${row.name} ${row.detail ?? ""} ${row.note ?? ""}`.toLowerCase().includes(q);
};
