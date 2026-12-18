import { Sparkline } from "@repo/ui/sparkline";

import { kstHour } from "@/shared/lib";

import { COLLECTOR_MESSAGES, STATE_LABEL } from "../model/messages";
import { CellState, CellsKind } from "../model/types";
import * as s from "./state.css";

const SLOTS = 24;

export interface HourStripProps {
  cells?: CellState[];
  cellsKind?: CellsKind;
  /** 마지막 판정 시각 — 시간 칸 이름(`11시`)을 붙인다 */
  at: number;
}

/** 24칸 띠 — 24칸이 안 되면 왼쪽을 `기록 없음` 으로 채운다 */
export const HourStrip = ({ cells = [], cellsKind = CellsKind.Hours, at }: HourStripProps) => {
  const all = [...Array<CellState>(Math.max(0, SLOTS - cells.length)).fill(CellState.Missing), ...cells.slice(-SLOTS)];
  const counts = new Map<CellState, number>();
  for (const cell of all) counts.set(cell, (counts.get(cell) ?? 0) + 1);
  const summary = [...counts].map(([state, n]) => `${STATE_LABEL[state]} ${n}`).join(" · ");

  return (
    <div className={s.strip} role="img" aria-label={COLLECTOR_MESSAGES.cellsAria(summary)}>
      {all.map((cell, i) => {
        const when =
          cellsKind === CellsKind.Runs
            ? COLLECTOR_MESSAGES.cellRun(SLOTS - i)
            : COLLECTOR_MESSAGES.cellHour(kstHour(at - (SLOTS - 1 - i) * 3_600_000));
        return <span key={i} className={`${s.cell} ${s.cellTone[cell] ?? ""}`} title={`${when} ${STATE_LABEL[cell] ?? cell}`} />;
      })}
    </div>
  );
};

export interface AgeSparkProps {
  values: (number | null)[];
  width?: number;
  height?: number;
}

/** 데이터 나이 흐름 — 빈 칸은 앞 값으로 잇는다(맥이 잔 시간은 큰 추이 그래프가 빗금으로 보인다) */
export const AgeSpark = ({ values, width = 144, height = 24 }: AgeSparkProps) => {
  const filled: number[] = [];
  let last: number | null = null;
  for (const v of values) {
    if (v != null) last = v;
    if (last != null) filled.push(last);
  }
  return (
    <Sparkline
      points={filled}
      tone="brand"
      width={width}
      height={height}
      area
      label={COLLECTOR_MESSAGES.sparkAria}
      className={s.spark}
    />
  );
};

/** 나이 칸에 값이 하나라도 있나 — 있으면 선, 없으면 24칸 띠 */
export const hasAgeSeries = (values: (number | null)[] | undefined): values is (number | null)[] =>
  !!values && values.filter((v) => v != null).length >= 2;
