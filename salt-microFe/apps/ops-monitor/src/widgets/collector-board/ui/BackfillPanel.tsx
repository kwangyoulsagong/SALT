import {
  CollectorState,
  STATE_FILL,
  StateBadge,
  cellOf,
  isBackfill,
  progressPercent,
  STATE_RANK,
  type Snapshot,
} from "@/entities/collector";
import { DURATION_WORDS } from "@/shared/i18n";
import { duration } from "@/shared/lib";
import { Panel } from "@/shared/ui";

import { BOARD_MESSAGES as M } from "../model/messages";
import * as s from "./board.css";

export interface BackfillPanelProps {
  snapshot: Snapshot;
  onOpen: (id: string) => void;
  className?: string;
}

/** 과거 데이터 채우기 — 작업마다 진행 막대 · % · 남은 시간(최근 속도 추정) */
export const BackfillPanel = ({ snapshot, onOpen, className }: BackfillPanelProps) => {
  const rows = snapshot.rows.filter(isBackfill).sort((a, b) => STATE_RANK[a.state] - STATE_RANK[b.state]);
  return (
    <Panel title={M.backfillTitle} info={M.backfillInfo} meta={M.issuesCount(rows.length)} flush className={className}>
      <ul className={s.bfList}>
        <li aria-hidden="true">
          <div className={`${s.bfRow} ${s.bfHead}`}>
            <span>{M.colTask}</span>
            <span>{M.colProgress}</span>
            <span style={{ textAlign: "right" }}>%</span>
            <span style={{ textAlign: "right" }}>{M.colEta}</span>
          </div>
        </li>
        {rows.map((x) => {
          const pct = progressPercent(x);
          const cell = cellOf(x.state);
          const eta =
            x.state === CollectorState.Done ? M.done : x.state === CollectorState.Wait ? M.waiting : duration(x.eta, DURATION_WORDS);
          return (
            <li key={x.id}>
              <button type="button" className={s.bfRow} onClick={() => onOpen(x.id)} title={x.detail}>
                <span className={s.bfName}>
                  <span className={s.name}>{x.name}</span>
                  <span className={s.bfMeta}>
                    <StateBadge state={cell} />
                    {x.note ? <span className={s.bfNote}>{x.note}</span> : null}
                  </span>
                </span>
                <span
                  className={s.track}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct ?? undefined}
                  aria-label={M.backfillProgressAria(x.name, pct == null ? "—" : `${pct}%`)}
                >
                  <span className={s.fill} style={{ background: STATE_FILL[cell], transform: `scaleX(${(pct ?? 0) / 100})` }} />
                </span>
                <span className={s.pct}>{pct == null ? "—" : `${pct}%`}</span>
                <span className={s.eta}>{eta}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
};
