import { getJson } from "@/shared/api";

import type { CollectorDetail, CollectorGroup, Snapshot, SnapshotPending, Trend, TrendRange } from "../model/types";

/** 판정과 추이는 따로 받는다 — 추이가 실패해도 판정은 그린다 */
export const fetchSnapshot = () => getJson<Snapshot | SnapshotPending>("/api/snapshot");
export const fetchTrend = (range: TrendRange) => getJson<Trend>(`/api/trend?range=${range}`);
export const fetchGroups = () => getJson<CollectorGroup[]>("/api/groups");
export const fetchCollector = (id: string) => getJson<CollectorDetail>(`/api/collector/${encodeURIComponent(id)}`);

export const isPending = (value: Snapshot | SnapshotPending): value is SnapshotPending => !("rows" in value);
