import type { Ref } from "react";

import { Logo } from "@repo/ui/logo";
import { SegmentedControl } from "@repo/ui/segmentedControl";
import { Tooltip } from "@repo/ui/tooltip";

import { FeedStatus, StateIcon, TrendRange, type FeedState, type Snapshot } from "@/entities/collector";
import { CollectorSearch } from "@/features/filter-collectors";
import { kstTime } from "@/shared/lib";

import { STALE_MS, verdictOf } from "../lib/verdict";
import { OVERVIEW_MESSAGES as M } from "../model/messages";
import * as s from "./overview.css";

export interface MonitorHeaderProps {
  snapshot: Snapshot | null;
  feed: FeedState;
  now: number;
  range: TrendRange;
  onRangeChange: (range: TrendRange) => void;
  query: string;
  onQueryChange: (query: string) => void;
  searchRef: Ref<HTMLInputElement>;
}

const RANGE_OPTIONS = [
  { value: TrendRange.Day, label: M.ranges.day },
  { value: TrendRange.Week, label: M.ranges.week },
];

/** 상단 고정 머리 — 무엇을 보는 화면인지 · 지금 괜찮은가 · 언제 판정인가 · 범위 · 찾기 */
export const MonitorHeader = ({ snapshot, feed, now, range, onRangeChange, query, onQueryChange, searchRef }: MonitorHeaderProps) => {
  const verdict = verdictOf(snapshot, feed);
  const live = feed.status === FeedStatus.Live && snapshot;
  const stale = !!snapshot && now - snapshot.at > STALE_MS;
  const text = !live
    ? M.verdictReading
    : verdict.problems
      ? M.verdictProblems(verdict.problems)
      : M.verdictAllOk;

  return (
    <header className={s.header}>
      <div className={s.headerIn}>
        <div className={s.brand}>
          <Logo variant="symbol" size="md" decorative />
          <div className={s.brandText}>
            <h1 className={s.appName}>{M.appName}</h1>
            <span className={s.tagline}>{M.appTagline}</span>
          </div>
        </div>
        <span className={`${s.verdict} ${s.verdictTone[verdict.tone]}`} role="status" aria-live="polite">
          <StateIcon state={verdict.icon} size={15} />
          {text}
        </span>
        <span className={s.spacer} />
        {snapshot ? (
          <span className={s.updated}>
            {M.updatedAt(kstTime(snapshot.at))} · {M.everyMinute}
            {stale ? (
              <Tooltip content={M.staleTip} placement="bottom">
                <button type="button" className={s.staleChip}>
                  {M.stale}
                </button>
              </Tooltip>
            ) : null}
          </span>
        ) : null}
        <SegmentedControl options={RANGE_OPTIONS} value={range} onChange={onRangeChange} label={M.rangeLabel} />
        <CollectorSearch ref={searchRef} value={query} onChange={onQueryChange} />
      </div>
    </header>
  );
};
