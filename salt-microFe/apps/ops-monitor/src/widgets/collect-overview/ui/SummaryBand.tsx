import { Card } from "@repo/ui/card";

import {
  CellState,
  STATE_FILL,
  STATE_LABEL,
  STATE_MEANING,
  CollectorState,
  FeedStatus,
  StateDot,
  StateIcon,
  type Snapshot,
} from "@/entities/collector";
import { AGO_WORDS } from "@/shared/i18n";
import { ago, kstDateTime } from "@/shared/lib";
import { InfoTip } from "@/shared/ui";

import { verdictOf } from "../lib/verdict";
import { OVERVIEW_MESSAGES as M } from "../model/messages";
import * as s from "./overview.css";
import * as b from "./bar.css";

export interface SummaryBandProps {
  snapshot: Snapshot;
  now: number;
}

const DIST: { state: CollectorState; cell: CellState }[] = [
  { state: CollectorState.Crit, cell: CellState.Crit },
  { state: CollectorState.Warn, cell: CellState.Warn },
  { state: CollectorState.Unknown, cell: CellState.Unknown },
  { state: CollectorState.Ok, cell: CellState.Ok },
  { state: CollectorState.Rest, cell: CellState.Rest },
];

/** 요약 띠 — 한 문장 판정 + 상태 분포 막대 + 시스템 사실 넷 */
export const SummaryBand = ({ snapshot, now }: SummaryBandProps) => {
  const r = snapshot.rollup;
  const verdict = verdictOf(snapshot, { status: FeedStatus.Live });
  const counts: Record<string, number> = { crit: r.crit, warn: r.warn, unk: r.unk, ok: r.ok, rest: r.rest };
  const total = verdict.live || 1;
  const c = snapshot.chips;

  return (
    <Card padding="none" bordered>
      <div className={s.summary}>
        <div className={s.verdictBlock}>
          <div className={s.headlineRow}>
            <span className={`${s.headlineIcon} ${s.verdictTone[verdict.tone]}`}>
              <StateIcon state={verdict.icon} size={22} />
            </span>
            <div>
              <h2 className={s.headline}>
                {verdict.problems ? M.headlineProblems(verdict.problems) : M.headlineAllOk}
              </h2>
              <div className={s.headlineSub}>{M.headlineSub(r.ok, verdict.live)}</div>
            </div>
          </div>

          <div>
            <div className={b.dist} role="img" aria-label={`${M.distributionLabel}: ${DIST.map((d) => `${STATE_LABEL[d.cell]} ${counts[d.state]}`).join(", ")}`}>
              {DIST.filter((d) => (counts[d.state] ?? 0) > 0).map((d) => (
                <span
                  key={d.state}
                  className={`${b.distPart} ${d.cell === CellState.Unknown ? b.hatch : ""}`}
                  style={{ flexGrow: counts[d.state], background: d.cell === CellState.Unknown ? undefined : STATE_FILL[d.cell] }}
                  title={`${STATE_LABEL[d.cell]} ${counts[d.state]} / ${total}`}
                />
              ))}
            </div>
            <div className={s.legend} style={{ marginTop: 12 }}>
              {DIST.map((d) => (
                <span key={d.state} className={s.legendItem} title={STATE_MEANING[d.state]}>
                  <StateDot state={d.cell} />
                  {STATE_LABEL[d.cell]}
                  <span className={s.legendCount}>{counts[d.state]}</span>
                </span>
              ))}
              <InfoTip text={M.distributionInfo} />
            </div>
          </div>
        </div>

        <dl className={s.system} aria-label={M.systemTitle}>
          <div className={s.fact}>
            <dt className={s.factLabel}>{M.process}</dt>
            <dd className={`${s.factValue} ${c.processDown.length ? s.factBad : ""}`} style={{ margin: 0 }}>
              {c.process}
            </dd>
          </div>
          <div className={s.fact}>
            <dt className={s.factLabel}>{M.db}</dt>
            <dd className={`${s.factValue} ${snapshot.dbError ? s.factBad : ""}`} style={{ margin: 0 }} title={snapshot.dbError ?? undefined}>
              {snapshot.dbError ? M.dbError : c.db}
            </dd>
          </div>
          <div className={s.fact}>
            <dt className={s.factLabel}>{M.runTree}</dt>
            <dd className={s.factValue} style={{ margin: 0 }} title={c.runTree}>
              {c.runTree ?? "—"}
            </dd>
          </div>
          <div className={s.fact}>
            <dt className={s.factLabel}>{M.lastWake}</dt>
            <dd className={s.factValue} style={{ margin: 0 }} title={kstDateTime(c.lastWake)}>
              {c.lastWake ? ago(c.lastWake, now, AGO_WORDS) : "—"}
            </dd>
          </div>
        </dl>
      </div>
    </Card>
  );
};
