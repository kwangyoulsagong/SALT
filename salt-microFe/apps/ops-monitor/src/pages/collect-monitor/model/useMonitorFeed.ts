import { useCallback, useEffect, useRef, useState } from "react";

import {
  FeedStatus,
  fetchGroups,
  fetchSnapshot,
  fetchTrend,
  isPending,
  type CollectorGroup,
  type FeedState,
  type Snapshot,
  type Trend,
  type TrendRange,
} from "@/entities/collector";
import { HttpError } from "@/shared/api";

const POLL_MS = 60_000;

export interface MonitorFeed {
  snapshot: Snapshot | null;
  trend: Trend | null;
  trendFailed: boolean;
  groups: CollectorGroup[];
  feed: FeedState;
  /** 마지막으로 읽은 때(화면의 "지금") — 렌더 중에 시계를 읽지 않으려고 상태로 둔다 */
  now: number;
}

/**
 * 처음 한 번 + 1분마다 — 판정과 추이를 따로 받는다(추이가 실패해도 판정은 그린다).
 * 읽기가 실패해도 마지막 판정은 그대로 두고 머리 · 안내 띠만 바꾼다(화면이 비지 않게).
 */
export const useMonitorFeed = (range: TrendRange): MonitorFeed => {
  const [state, setState] = useState<MonitorFeed>({
    snapshot: null,
    trend: null,
    trendFailed: false,
    groups: [],
    feed: { status: FeedStatus.Loading },
    now: 0,
  });
  const rangeRef = useRef(range);
  rangeRef.current = range;

  const load = useCallback(async () => {
    const [snap, trend] = await Promise.allSettled([fetchSnapshot(), fetchTrend(rangeRef.current)]);
    const now = Date.now();
    setState((prev) => {
      const next: MonitorFeed = { ...prev, now };
      if (trend.status === "fulfilled") {
        next.trend = trend.value;
        next.trendFailed = false;
      } else {
        next.trend = null;
        next.trendFailed = true;
      }
      if (snap.status === "rejected") {
        const reason = snap.reason;
        next.feed =
          reason instanceof HttpError
            ? { status: FeedStatus.Failed, httpStatus: reason.status }
            : { status: FeedStatus.Unreachable };
      } else if (isPending(snap.value)) {
        next.feed = { status: FeedStatus.Pending, message: snap.value.error };
      } else {
        next.snapshot = snap.value;
        next.feed = { status: FeedStatus.Live };
      }
      return next;
    });
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  // 범위를 바꾸면 바로 다시 읽는다
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    void load();
  }, [range, load]);

  useEffect(() => {
    fetchGroups()
      .then((groups) => setState((prev) => ({ ...prev, groups })))
      .catch(() => undefined);
  }, []);

  return state;
};
