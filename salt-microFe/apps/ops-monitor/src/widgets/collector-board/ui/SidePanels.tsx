import { CollectorState, StateIcon, cellOf, type CollectorRow, type Snapshot } from "@/entities/collector";
import { formatCount } from "@/shared/lib";
import { Panel } from "@/shared/ui";

import { BOARD_MESSAGES as M } from "../model/messages";
import * as s from "./board.css";

const byId = (snapshot: Snapshot, id: string): CollectorRow | undefined => snapshot.rows.find((x) => x.id === id);

/** 자동 점검 값 — 본문 덮임은 비율 × 100 `%`, KIS 는 소수 한 자리 `%`, 나머지는 서버 값 */
const checkValue = (id: string, row: CollectorRow | undefined): string => {
  const v = row?.value;
  if (v == null) return "—";
  if (id === "N6") return `${Math.round(v * 100)}%`;
  if (id === "K13") return `${v.toFixed(1)}%`;
  return String(v);
};

export interface ChecksPanelProps {
  snapshot: Snapshot;
  onOpen: (id: string) => void;
  className?: string;
}

/** 자동 점검 — 검사 작업이 직접 센 결함 수(0 이 정상) */
export const ChecksPanel = ({ snapshot, onOpen, className }: ChecksPanelProps) => (
  <Panel title={M.checksTitle} info={M.checksInfo} flush className={className}>
    <ul className={s.checkList}>
      {M.checks.map(([id, label]) => {
        const row = byId(snapshot, id);
        const value = checkValue(id, row);
        const state = row?.state ?? CollectorState.Unknown;
        const zero = value === "0";
        const tone = zero
          ? s.checkValueZero
          : state === CollectorState.Crit
            ? s.checkValueCrit
            : state === CollectorState.Warn
              ? s.checkValueWarn
              : "";
        return (
          <li key={id} className={s.checkItem}>
            <button type="button" className={s.checkButton} onClick={() => onOpen(id)}>
              <StateIcon state={cellOf(state)} size={16} />
              <span className={s.checkName}>{label}</span>
              <span className={`${s.checkValue} ${tone}`}>{value}</span>
              <span className={s.checkNote}>{row?.note || row?.detail || ""}</span>
            </button>
          </li>
        );
      })}
    </ul>
  </Panel>
);

export interface VolumePanelProps {
  snapshot: Snapshot;
  className?: string;
}

/** 24시간 수집량 — 서버 합계에 천 단위 쉼표 */
export const VolumePanel = ({ snapshot, className }: VolumePanelProps) => (
  <Panel title={M.volumeTitle} info={M.volumeInfo} className={className}>
    <div className={s.volumes}>
      {M.volumes.map(([id, label]) => (
        <div key={id} className={s.volume}>
          <span className={s.volumeLabel}>{label}</span>
          <span className={s.volumeValue}>{formatCount(byId(snapshot, id)?.total)}</span>
        </div>
      ))}
    </div>
  </Panel>
);

export interface MonitorFootProps {
  snapshot: Snapshot;
}

/** 바닥 줄 — 1초 넘거나 실패한 쿼리가 있으면 붙인다 */
export const MonitorFoot = ({ snapshot }: MonitorFootProps) => {
  const slow = Object.entries(snapshot.queries).filter(([, q]) => q.error || q.ms > 1000);
  return (
    <p className={s.foot}>
      {M.foot}
      {slow.length ? ` · ${M.slowQueries(slow.map(([k, q]) => `${k} ${q.error ?? `${q.ms}ms`}`).join(", "))}` : ""}
    </p>
  );
};
