import { useCallback, useEffect, useRef, useState } from "react";

import { Banner } from "@repo/ui/banner";
import { Skeleton } from "@repo/ui/skeleton";

import { FeedStatus, TrendRange, type CollectorGroup, type FeedState, type Snapshot } from "@/entities/collector";
import { ViewMode, useFilterShortcuts } from "@/features/filter-collectors";
import { KpiTiles, MonitorHeader, SummaryBand, TrendPanels } from "@/widgets/collect-overview";
import { BackfillPanel, ChecksPanel, CollectorGroupsPanel, IssuesPanel, MonitorFoot, VolumePanel } from "@/widgets/collector-board";
import { CollectorDrawer } from "@/widgets/collector-detail";

import { PAGE_MESSAGES as M } from "../model/messages";
import { useMonitorFeed } from "../model/useMonitorFeed";
import * as s from "./page.css";

const HASH = /^#c-([A-Z]\d{1,2})$/;

/** 묶음 목록을 못 읽었으면 줄에서 모은다(이름 = 키) */
const groupsOf = (groups: CollectorGroup[], snapshot: Snapshot): CollectorGroup[] =>
  groups.length ? groups : [...new Set(snapshot.rows.map((x) => x.group))].map((key) => ({ key, name: key }));

const FeedBanner = ({ feed }: { feed: FeedState }) => {
  if (feed.status === FeedStatus.Unreachable)
    return (
      <Banner tone="warning" title={M.unreachableTitle}>
        {M.unreachable}
      </Banner>
    );
  if (feed.status === FeedStatus.Failed)
    return (
      <Banner tone="warning" title={M.failedTitle(feed.httpStatus ?? 0)}>
        {M.failed}
      </Banner>
    );
  if (feed.status === FeedStatus.Pending)
    return (
      <Banner tone="info" title={M.pendingTitle}>
        {M.pending(feed.message ?? "")}
      </Banner>
    );
  return null;
};

/** 수집 모니터 한 화면 — 괜찮은가(요약 · 지표) → 무엇을(지금 볼 것 · 자동 점검) → 언제부터(추이) → 전체 → 과거 데이터 */
export const CollectMonitorPage = () => {
  const [range, setRange] = useState<TrendRange>(TrendRange.Day);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<ViewMode>(ViewMode.All);
  const [selected, setSelected] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const { snapshot, trend, trendFailed, groups, feed, now } = useMonitorFeed(range);

  // 선택은 주소에 — 새로 고쳐도 같은 서랍이 열린다
  useEffect(() => {
    const match = window.location.hash.match(HASH);
    if (match?.[1]) setSelected(match[1]);
  }, []);

  const open = useCallback((id: string) => {
    setSelected(id);
    window.history.replaceState(null, "", `#c-${id}`);
  }, []);
  const close = useCallback(() => {
    setSelected(null);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  useFilterShortcuts(
    () => searchRef.current?.focus(),
    () => setMode((m) => (m === ViewMode.Problems ? ViewMode.All : ViewMode.Problems)),
  );

  const banner = feed.status === FeedStatus.Live || feed.status === FeedStatus.Loading ? null : <FeedBanner feed={feed} />;

  return (
    <>
      <MonitorHeader
        snapshot={snapshot}
        feed={feed}
        now={now}
        range={range}
        onRangeChange={setRange}
        query={query}
        onQueryChange={setQuery}
        searchRef={searchRef}
      />
      <main className={s.main}>
        {banner ? <div className={s.full}>{banner}</div> : null}
        {snapshot ? (
          <>
            <div className={s.full}>
              <SummaryBand snapshot={snapshot} now={now} />
            </div>
            <div className={s.full}>
              <KpiTiles snapshot={snapshot} trend={trend} range={range} />
            </div>
            <IssuesPanel snapshot={snapshot} trend={trend} groups={groupsOf(groups, snapshot)} onOpen={open} className={s.wide} />
            <ChecksPanel snapshot={snapshot} onOpen={open} className={s.side} />
            <TrendPanels trend={trend} failed={trendFailed} range={range} problemsClassName={s.wide} kisClassName={s.side} />
            <CollectorGroupsPanel
              snapshot={snapshot}
              groups={groupsOf(groups, snapshot)}
              now={now}
              query={query}
              mode={mode}
              onModeChange={setMode}
              onOpen={open}
              className={s.full}
            />
            <BackfillPanel snapshot={snapshot} onOpen={open} className={s.wide} />
            <VolumePanel snapshot={snapshot} className={s.side} />
            <div className={s.full}>
              <MonitorFoot snapshot={snapshot} />
            </div>
          </>
        ) : (
          <>
            <div className={s.skeletonSummary}>
              <Skeleton height="100%" radius="medium" />
            </div>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={s.skeletonKpi}>
                <Skeleton height="100%" radius="medium" />
              </div>
            ))}
            <div className={s.skeletonWide}>
              <Skeleton height="100%" radius="medium" />
            </div>
            <div className={s.skeletonSide}>
              <Skeleton height="100%" radius="medium" />
            </div>
          </>
        )}
      </main>
      <CollectorDrawer id={selected} refreshKey={snapshot?.at ?? 0} now={now} onClose={close} />
    </>
  );
};
