import { isQuiet, type CollectorRow } from "@/entities/collector";

/** 같은 글을 두 번 쓰지 않는다 */
const unique = (parts: (string | null | undefined)[]): string[] =>
  parts.filter((v, i, a): v is string => !!v && a.indexOf(v) === i);

/** 왜 이 상태인가 — 원인 문장 먼저, 그다음 판정 메모 · 세부 */
export const whyParts = (row: CollectorRow, causePrefix: string): string[] =>
  unique([row.cause ? `${causePrefix}${row.cause}` : null, row.note, row.detail]);

/** 표 이름 아래 한 줄 — 조용한 줄은 세부 먼저, 문제 줄은 메모 먼저 */
export const subLine = (row: CollectorRow): string =>
  unique(isQuiet(row.state) ? [row.detail, row.note] : [row.note, row.detail]).join(" · ");
