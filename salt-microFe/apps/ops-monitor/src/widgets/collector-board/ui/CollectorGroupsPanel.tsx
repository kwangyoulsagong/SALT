import { useState } from "react";

import { ChevronRight } from "lucide-react";

import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@repo/ui/table";

import {
  CellState,
  CellsKind,
  CollectorState,
  HourStrip,
  STATE_FILL,
  STATE_LABEL,
  StateBadge,
  cellOf,
  compareRows,
  isBackfill,
  isQuiet,
  progressPercent,
  type CollectorGroup,
  type CollectorRow,
  type Snapshot,
} from "@/entities/collector";
import { ViewMode, ViewModeSwitch, matchesFilter } from "@/features/filter-collectors";
import { AGO_WORDS, DURATION_WORDS, PAST_DUE_WORDS } from "@/shared/i18n";
import { ago, duration, kstDateTime, kstTime } from "@/shared/lib";
import { Panel } from "@/shared/ui";

import { subLine } from "../lib/rowText";
import { BOARD_MESSAGES as M } from "../model/messages";
import { openOnKey } from "./IssuesPanel";
import * as s from "./board.css";

const ORDER: CellState[] = [CellState.Crit, CellState.Stall, CellState.Warn, CellState.Unknown, CellState.Ok, CellState.Run, CellState.Wait, CellState.Rest, CellState.Done];

interface RowProps {
  row: CollectorRow;
  snapshot: Snapshot;
  now: number;
  onOpen: (id: string) => void;
}

const NextCell = ({ row, now }: { row: CollectorRow; now: number }) => {
  if (row.next == null) return <span className={s.muted}>—</span>;
  if (row.next >= now) return <span>{kstTime(row.next)}</span>;
  // 지났어도 판정이 정상이면 조용히 — 활동 시간 · 유예는 서버 판정이 이미 셌다
  const loud = row.state === CollectorState.Warn || row.state === CollectorState.Crit;
  return (
    <span className={loud ? `${s.late} ${row.state === CollectorState.Crit ? s.lateCrit : ""}` : s.muted}>
      {ago(row.next, now, PAST_DUE_WORDS)}
    </span>
  );
};

const NameCell = ({ row }: { row: CollectorRow }) => {
  const sub = subLine(row);
  return (
    <TableCell>
      <span className={s.name}>
        {row.name}
        <span className={s.nameId}>{row.id}</span>
      </span>
      {sub ? (
        <span className={s.sub} title={sub}>
          {sub}
        </span>
      ) : null}
    </TableCell>
  );
};

const LiveRow = ({ row, snapshot, now, onOpen }: RowProps) => (
  <TableRow
    memoKey={[snapshot.at, now]}
    hoverable
    clickable
    tabIndex={0}
    className={s.row}
    onClick={() => onOpen(row.id)}
    onKeyDown={openOnKey(row.id, onOpen)}
  >
    <TableCell nowrap>
      <StateBadge state={cellOf(row.state)} />
    </TableCell>
    <NameCell row={row} />
    <TableCell className={s.time}>
      {row.lastAt ? ago(row.lastAt, now, AGO_WORDS) : "—"}
      <span className={s.timeSub}>{row.lastAt ? kstDateTime(row.lastAt) : ""}</span>
    </TableCell>
    <TableCell className={s.time}>
      <NextCell row={row} now={now} />
    </TableCell>
    <TableCell nowrap>
      <HourStrip cells={row.cells} cellsKind={row.cellsKind} at={snapshot.at} />
    </TableCell>
    <TableCell className={s.proc}>{(row.procs ?? []).join(" · ")}</TableCell>
  </TableRow>
);

const BackfillRow = ({ row, snapshot, now, onOpen }: RowProps) => {
  const pct = progressPercent(row);
  return (
    <TableRow
      memoKey={[snapshot.at, now]}
      hoverable
      clickable
      tabIndex={0}
      className={s.row}
      onClick={() => onOpen(row.id)}
      onKeyDown={openOnKey(row.id, onOpen)}
    >
      <TableCell nowrap>
        <StateBadge state={cellOf(row.state)} />
      </TableCell>
      <NameCell row={row} />
      <TableCell className={s.time}>{row.lastAt ? ago(row.lastAt, now, AGO_WORDS) : "—"}</TableCell>
      <TableCell className={s.numCell}>{pct == null ? "—" : `${pct}%`}</TableCell>
      <TableCell className={s.time}>{row.state === CollectorState.Done ? "—" : duration(row.eta, DURATION_WORDS)}</TableCell>
      <TableCell className={s.proc}>{(row.procs ?? []).join(" · ")}</TableCell>
    </TableRow>
  );
};

export interface CollectorGroupsPanelProps {
  snapshot: Snapshot;
  groups: CollectorGroup[];
  now: number;
  query: string;
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  onOpen: (id: string) => void;
  className?: string;
}

/**
 * 전체 수집기 — 묶음마다 접는다. 모두 괜찮은 묶음은 접고, 문제가 있는 묶음은 문제 줄만 펼친 채 정상 줄은 `정상 n개 보기` 하나로.
 * 찾는 중이면 걸린 묶음의 모든 줄을 펼친다. 펼침 상태는 1분 갱신에도 남는다.
 */
export const CollectorGroupsPanel = ({ snapshot, groups, now, query, mode, onModeChange, onOpen, className }: CollectorGroupsPanelProps) => {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const searching = query.trim().length > 0;
  const live = snapshot.rows.filter((x) => !isBackfill(x)).length;
  const backfills = snapshot.rows.length - live;

  const blocks = groups
    .map((g) => {
      const all = snapshot.rows.filter((x) => x.group === g.key);
      const rows = all.filter((x) => matchesFilter(x, { query, mode })).sort(compareRows);
      return { g, all, rows };
    })
    .filter((b) => b.rows.length > 0);

  return (
    <Panel
      title={M.allTitle}
      info={M.allInfo}
      meta={M.allMeta(live, backfills)}
      actions={<ViewModeSwitch value={mode} onChange={onModeChange} />}
      flush
      className={className}
    >
      {blocks.length === 0 ? <p className={s.empty}>{M.noMatch}</p> : null}
      {blocks.map(({ g, all, rows }) => {
        const backfill = g.key === "backfill" || rows.every(isBackfill);
        const calm = rows.every((x) => isQuiet(x.state));
        const expanded = open[g.key] ?? (!calm || searching);
        const full = open[g.key] === true || searching || calm;
        const shown = full ? rows : rows.filter((x) => !isQuiet(x.state));
        const hidden = full ? 0 : rows.length - shown.length;
        const counts = new Map<CellState, number>();
        for (const x of rows) counts.set(cellOf(x.state), (counts.get(cellOf(x.state)) ?? 0) + 1);
        const present = ORDER.filter((cell) => counts.get(cell));
        const panelId = `group-${g.key}`;
        const runs = rows[0]?.cellsKind === CellsKind.Runs;

        return (
          <section key={g.key} className={s.group} aria-label={g.name}>
            <button
              type="button"
              className={s.groupHead}
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => setOpen((o) => ({ ...o, [g.key]: !expanded }))}
            >
              <ChevronRight size={16} className={s.groupArrow} aria-hidden="true" />
              <span className={s.groupName}>{g.name}</span>
              <span className={s.groupBar} aria-hidden="true">
                {present.map((cell) => (
                  <i key={cell} className={s.groupBarPart} style={{ flexGrow: counts.get(cell), background: STATE_FILL[cell] }} />
                ))}
              </span>
              <span className={s.groupSummary}>
                {M.groupSummary(present.map((cell) => `${STATE_LABEL[cell]} ${counts.get(cell)}`).join(" · "), rows.length, all.length)}
              </span>
            </button>
            {expanded ? (
              <div id={panelId} className={s.scroll}>
                <Table className={s.table}>
                  <TableHeader>
                    <tr>
                      <TableHeaderCell>{M.colState}</TableHeaderCell>
                      <TableHeaderCell>{backfill ? M.colTask : M.colCollector}</TableHeaderCell>
                      <TableHeaderCell>{backfill ? M.colLastRun : M.colLast}</TableHeaderCell>
                      {backfill ? (
                        <>
                          <TableHeaderCell align="right">{M.colProgress}</TableHeaderCell>
                          <TableHeaderCell>{M.colEta}</TableHeaderCell>
                        </>
                      ) : (
                        <>
                          <TableHeaderCell>{M.colNext}</TableHeaderCell>
                          <TableHeaderCell>{runs ? M.colRecentRuns : M.colRecentHours}</TableHeaderCell>
                        </>
                      )}
                      <TableHeaderCell className={s.proc}>{M.colProc}</TableHeaderCell>
                    </tr>
                  </TableHeader>
                  <TableBody>
                    {shown.map((row) =>
                      backfill ? (
                        <BackfillRow key={row.id} row={row} snapshot={snapshot} now={now} onOpen={onOpen} />
                      ) : (
                        <LiveRow key={row.id} row={row} snapshot={snapshot} now={now} onOpen={onOpen} />
                      ),
                    )}
                    {hidden ? (
                      <tr>
                        <td colSpan={6} style={{ padding: 0 }}>
                          <button type="button" className={s.more} onClick={() => setOpen((o) => ({ ...o, [g.key]: true }))}>
                            {M.showQuiet(hidden)}
                          </button>
                        </td>
                      </tr>
                    ) : null}
                  </TableBody>
                </Table>
              </div>
            ) : null}
          </section>
        );
      })}
    </Panel>
  );
};
