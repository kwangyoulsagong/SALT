import type { KeyboardEvent } from "react";

import { ChevronRight } from "lucide-react";

import { EmptyState } from "@repo/ui/emptyState";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@repo/ui/table";

import {
  AgeSpark,
  CellState,
  HourStrip,
  StateBadge,
  StateIcon,
  cellOf,
  compareRows,
  hasAgeSeries,
  isQuiet,
  type CollectorGroup,
  type Snapshot,
  type Trend,
} from "@/entities/collector";
import { InfoTip, Panel } from "@/shared/ui";

import { whyParts } from "../lib/rowText";
import { BOARD_MESSAGES as M } from "../model/messages";
import * as s from "./board.css";

export interface IssuesPanelProps {
  snapshot: Snapshot;
  trend: Trend | null;
  groups: CollectorGroup[];
  onOpen: (id: string) => void;
  className?: string;
}

export const openOnKey = (id: string, onOpen: (id: string) => void) => (event: KeyboardEvent<HTMLElement>) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    onOpen(id);
  }
};

/** 지금 볼 것 — 정상 · 쉼 · 끝 · 대기 · 진행이 아닌 줄, 나쁜 순서 */
export const IssuesPanel = ({ snapshot, trend, groups, onOpen, className }: IssuesPanelProps) => {
  const issues = snapshot.rows.filter((x) => !isQuiet(x.state)).sort(compareRows);
  const groupName = new Map(groups.map((g) => [g.key, g.name]));
  const ages = trend?.ages.ages ?? {};

  return (
    <Panel title={M.issuesTitle} info={M.issuesInfo} meta={issues.length ? M.issuesCount(issues.length) : undefined} flush className={className}>
      {issues.length ? (
        <div className={s.scroll}>
          <Table className={s.table}>
            <TableHeader>
              <tr>
                <TableHeaderCell>{M.colState}</TableHeaderCell>
                <TableHeaderCell>{M.colCollector}</TableHeaderCell>
                <TableHeaderCell>{M.colWhy}</TableHeaderCell>
                <TableHeaderCell>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    {M.col24h}
                    <InfoTip text={M.col24hInfo} placement="bottom" />
                  </span>
                </TableHeaderCell>
                <TableHeaderCell aria-hidden="true">{""}</TableHeaderCell>
              </tr>
            </TableHeader>
            <TableBody>
              {issues.map((x) => {
                const why = whyParts(x, M.causePrefix);
                const series = ages[x.id];
                return (
                  <TableRow
                    key={x.id}
                    memoKey={[snapshot.at, trend?.at ?? 0]}
                    hoverable
                    clickable
                    tabIndex={0}
                    aria-label={M.open(x.name)}
                    className={s.row}
                    onClick={() => onOpen(x.id)}
                    onKeyDown={openOnKey(x.id, onOpen)}
                  >
                    <TableCell nowrap>
                      <StateBadge state={cellOf(x.state)} />
                    </TableCell>
                    <TableCell>
                      <span className={s.name}>
                        {x.name}
                        <span className={s.nameId}>{x.id}</span>
                      </span>
                      <span className={s.groupTag}>{groupName.get(x.group) ?? x.group}</span>
                    </TableCell>
                    <TableCell>
                      <div className={s.why} title={why.join(" · ")}>
                        {why.length ? (
                          <>
                            <span className={s.whyLead}>{why[0]}</span>
                            {why.length > 1 ? ` · ${why.slice(1).join(" · ")}` : null}
                          </>
                        ) : (
                          "—"
                        )}
                      </div>
                    </TableCell>
                    <TableCell nowrap>
                      {hasAgeSeries(series) ? <AgeSpark values={series} /> : <HourStrip cells={x.cells} cellsKind={x.cellsKind} at={snapshot.at} />}
                    </TableCell>
                    <TableCell className={s.chevron}>
                      <ChevronRight size={16} aria-hidden="true" />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EmptyState
            className={s.calm}
            tone="success"
            icon={<StateIcon state={CellState.Ok} size={22} />}
            title={M.issuesCalmTitle}
            description={M.issuesCalm(snapshot.rollup.ok)}
          />
      )}
    </Panel>
  );
};
