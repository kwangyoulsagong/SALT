import type { ReactNode } from "react";

import { Info } from "lucide-react";

import { Card } from "@repo/ui/card";
import { Tooltip } from "@repo/ui/tooltip";

import { COMMON_MESSAGES } from "@/shared/i18n";

import * as s from "./panel.css";

export interface InfoTipProps {
  text: string;
  placement?: "top" | "bottom" | "left" | "right";
}

/** 패널 · 칸 이름 옆 한 문장 설명 — 마우스 · 키보드 포커스 둘 다에서 열린다 */
export const InfoTip = ({ text, placement = "top" }: InfoTipProps) => (
  <Tooltip content={text} placement={placement}>
    <button type="button" className={s.infoButton} aria-label={`${COMMON_MESSAGES.info}: ${text}`}>
      <Info size={14} aria-hidden="true" />
    </button>
  </Tooltip>
);

export interface PanelProps {
  title: string;
  info?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  /** 표 · 목록처럼 가장자리까지 차는 본문 */
  flush?: boolean;
  /** 머리 아래 선 없이(작은 지표 칸) */
  plainHead?: boolean;
  className?: string;
  children: ReactNode;
}

/** 디자인 시스템 `Card` 위 운영 패널 — 머리(제목 · 설명 · 보조 · 오른쪽 조작) + 본문 */
export const Panel = ({ title, info, meta, actions, flush = false, plainHead = false, className, children }: PanelProps) => (
  <Card padding="none" bordered className={`${s.panel} ${className ?? ""}`}>
    <header className={`${s.head} ${plainHead ? s.headPlain : ""}`}>
      <h2 className={s.headTitle}>{title}</h2>
      {info ? <InfoTip text={info} /> : null}
      {meta ? <span className={s.meta}>{meta}</span> : null}
      {actions ? <div className={s.actions}>{actions}</div> : null}
    </header>
    <div className={flush ? s.bodyFlush : s.bodyPad}>{children}</div>
  </Card>
);
