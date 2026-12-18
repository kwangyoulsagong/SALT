import type { ReactNode } from "react";

import { Card } from "@repo/ui/card";
import { ProgressBar } from "@repo/ui/progressBar";
import { Sparkline } from "@repo/ui/sparkline";

import { CellState, CollectorKind, STATE_LABEL, TrendRange, type Snapshot, type Trend } from "@/entities/collector";
import { useElementWidth } from "@/shared/lib";
import { InfoTip } from "@/shared/ui";

import { OVERVIEW_MESSAGES as M } from "../model/messages";
import * as s from "./overview.css";

type Tone = "plain" | "ok" | "warn" | "crit";

interface KpiProps {
  title: string;
  info: string;
  value: ReactNode;
  unit?: string;
  tone: Tone;
  sub: string;
  children: ReactNode;
}

const Kpi = ({ title, info, value, unit, tone, sub, children }: KpiProps) => (
  <Card padding="none" bordered className={s.kpi}>
    <div className={s.kpiHead}>
      {title}
      <InfoTip text={info} />
    </div>
    <div className={`${s.kpiValue} ${s.kpiValueTone[tone]}`}>
      {value}
      {unit ? <span className={s.kpiUnit}>{unit}</span> : null}
    </div>
    <div className={s.kpiSub}>{sub}</div>
    <div className={s.kpiSpark}>{children}</div>
  </Card>
);

/** 빈 칸(맥 잠듦)은 앞 값으로 잇는다 — 처음 빈 칸은 버린다 */
const carry = (values: (number | null)[]): number[] => {
  const out: number[] = [];
  let last: number | null = null;
  for (const v of values) {
    if (v != null) last = v;
    if (last != null) out.push(last);
  }
  return out;
};

const Flow = ({ values, label, baseline }: { values: (number | null)[]; label: string; baseline?: number }) => {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const points = carry(values);
  return (
    <div ref={ref} style={{ width: "100%" }}>
      {width > 0 && points.length >= 2 ? (
        <Sparkline points={points} tone="brand" width={width} height={40} area label={label} baseline={baseline} />
      ) : null}
    </div>
  );
};

export interface KpiTilesProps {
  snapshot: Snapshot;
  trend: Trend | null;
  range: TrendRange;
}

/** 지표 칸 넷 — 지금 값 + 범위 흐름 */
export const KpiTiles = ({ snapshot, trend, range }: KpiTilesProps) => {
  const r = snapshot.rollup;
  const c = snapshot.chips;
  const problems = r.crit + r.warn + r.unk;
  const due = r.ok + r.warn + r.crit + r.unk;
  const fresh = due ? Math.round((r.ok / due) * 100) : null;
  const kisNow = Number.parseFloat(String(c.kis));
  const rangeLabel = range === TrendRange.Week ? M.ranges.week : M.ranges.day;
  const states = trend?.states ?? [];
  const backfills = snapshot.rows.filter((x) => x.kind === CollectorKind.Backfill).length;
  const problemParts = ([
    [CellState.Crit, r.crit],
    [CellState.Warn, r.warn],
    [CellState.Unknown, r.unk],
  ] as const)
    .filter(([, n]) => n > 0)
    .map(([cell, n]) => `${STATE_LABEL[cell]} ${n}`)
    .join(" · ");

  return (
    <div className={s.kpis}>
      <Kpi
        title={M.kpiProblems}
        info={M.kpiProblemsInfo}
        value={problems}
        tone={problems ? (r.crit ? "crit" : "warn") : "ok"}
        sub={problems ? M.kpiProblemsSub(problemParts) : M.flowOf(rangeLabel)}
      >
        <Flow values={states.map((b) => (b.gap ? null : b.problems))} label={M.sparkAria(M.kpiProblems)} />
      </Kpi>
      <Kpi
        title={M.kpiFresh}
        info={M.kpiFreshInfo}
        value={fresh ?? "—"}
        unit={fresh == null ? undefined : "%"}
        tone={fresh != null && fresh < 90 ? "warn" : "plain"}
        sub={`${M.kpiFreshSub(r.ok, due)} · ${M.flowOf(rangeLabel)}`}
      >
        <Flow
          values={states.map((b) => {
            const d = b.ok + b.warn + b.crit + b.unk;
            return b.gap || !d ? null : (b.ok / d) * 100;
          })}
          label={M.sparkAria(M.kpiFresh)}
        />
      </Kpi>
      <Kpi
        title={M.kpiKis}
        info={M.kpiKisInfo}
        value={Number.isFinite(kisNow) ? kisNow : "—"}
        unit={Number.isFinite(kisNow) ? "%" : undefined}
        tone={c.kisBad ? "warn" : "plain"}
        sub={M.kpiKisSub}
      >
        <Flow values={(trend?.kis ?? []).map((b) => (b.gap || !b.calls ? null : (b.over / b.calls) * 100))} label={M.sparkAria(M.kpiKis)} baseline={1} />
      </Kpi>
      <Kpi
        title={M.kpiBackfill}
        info={M.kpiBackfillInfo}
        value={r.done}
        unit={M.kpiBackfillUnit(backfills)}
        tone={r.stall ? "crit" : "plain"}
        sub={M.kpiBackfillSub(r.run, r.wait, r.stall)}
      >
        <div style={{ width: "100%", paddingBottom: 6 }}>
          <ProgressBar value={backfills ? r.done / backfills : 0} tone="success" height={8} label={M.kpiBackfill} />
        </div>
      </Kpi>
    </div>
  );
};
