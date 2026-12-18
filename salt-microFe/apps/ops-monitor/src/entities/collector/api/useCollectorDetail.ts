import { useEffect, useState } from "react";

import type { CollectorDetail } from "../model/types";
import { fetchCollector } from "./monitorApi";

export interface CollectorDetailState {
  detail: CollectorDetail | null;
  failed: boolean;
}

/**
 * 상세(서랍) — 열 때 한 번 + 판정이 새로 올 때마다(`refreshKey`) 다시 읽는다.
 * 다시 읽는 동안 이전 값을 그대로 둬 서랍이 깜빡이지 않는다.
 */
export const useCollectorDetail = (id: string | null, refreshKey: number): CollectorDetailState => {
  const [state, setState] = useState<CollectorDetailState>({ detail: null, failed: false });

  useEffect(() => {
    if (!id) {
      setState({ detail: null, failed: false });
      return;
    }
    let alive = true;
    fetchCollector(id)
      .then((detail) => alive && setState({ detail, failed: false }))
      .catch(() => alive && setState((prev) => ({ detail: prev.detail?.row.id === id ? prev.detail : null, failed: true })));
    return () => {
      alive = false;
    };
  }, [id, refreshKey]);

  return id && state.detail && state.detail.row.id !== id ? { detail: null, failed: false } : state;
};
