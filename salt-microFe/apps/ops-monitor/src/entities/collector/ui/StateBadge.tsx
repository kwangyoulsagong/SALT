import type { LucideIcon } from "lucide-react";
import {
  CircleCheck,
  CircleCheckBig,
  CircleDashed,
  CircleHelp,
  CirclePlay,
  Clock3,
  Moon,
  OctagonPause,
  OctagonX,
  TriangleAlert,
} from "lucide-react";

import { STATE_LABEL } from "../model/messages";
import { CellState } from "../model/types";
import * as s from "./state.css";

/** 상태마다 모양이 다르다 — 색을 못 보는 사람도 모양으로 가른다 */
const ICON: Record<CellState, LucideIcon> = {
  [CellState.Ok]: CircleCheck,
  [CellState.Warn]: TriangleAlert,
  [CellState.Crit]: OctagonX,
  [CellState.Stall]: OctagonPause,
  [CellState.Unknown]: CircleHelp,
  [CellState.Rest]: Moon,
  [CellState.Wait]: Clock3,
  [CellState.Run]: CirclePlay,
  [CellState.Done]: CircleCheckBig,
  [CellState.Missing]: CircleDashed,
};

export interface StateIconProps {
  state: CellState;
  size?: number;
}

export const StateIcon = ({ state, size = 14 }: StateIconProps) => {
  const Icon = ICON[state];
  return <Icon size={size} strokeWidth={2.25} className={s.iconTone[state]} aria-hidden="true" />;
};

export interface StateBadgeProps {
  state: CellState;
  /** 알약 없이 아이콘 + 글자만(목록 안 조용한 자리) */
  plain?: boolean;
}

/** 상태 표지 — 아이콘 모양 + 글자 + 옅은 면 */
export const StateBadge = ({ state, plain = false }: StateBadgeProps) => (
  <span className={plain ? s.plain : `${s.badge} ${s.badgeTone[state]}`}>
    <StateIcon state={state} size={plain ? 14 : 13} />
    {STATE_LABEL[state]}
  </span>
);

export interface StateDotProps {
  state: CellState;
}

export const StateDot = ({ state }: StateDotProps) => <i className={`${s.dot} ${s.dotTone[state]}`} aria-hidden="true" />;
