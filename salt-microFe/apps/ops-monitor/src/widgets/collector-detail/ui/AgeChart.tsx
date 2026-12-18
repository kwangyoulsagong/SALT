import { useState, type MouseEvent } from "react";

import { vars } from "@repo/ui/tokens";

import { CollectorKind, ProgressUnit, STATE_LABEL, type CollectorDetail } from "@/entities/collector";
import { DURATION_WORDS } from "@/shared/i18n";
import { duration, kstDateTime, kstDay, kstShortDate } from "@/shared/lib";

import { DETAIL_MESSAGES as M } from "../model/messages";
import * as s from "./drawer.css";

const H = 200;
const T = 8;
const B = H - 24;
const L = 52;
const DAY = 86_400_000;
const GAP_MS = 5 * 60_000;

export interface AgeChartProps {
  detail: CollectorDetail;
  now: number;
  width: number;
}

/** 7일 — 실시간은 데이터 나이(지연 문턱 점선 · 중단 구간 면), 백필은 위치. 너무 큰 값은 위에서 자르고 화살표 · 최고값 */
export const AgeChart = ({ detail, now, width }: AgeChartProps) => {
  const [hover, setHover] = useState<number | null>(null);
  const backfill = detail.row.kind === CollectorKind.Backfill;
  const t0 = now - 7 * DAY;
  const R = width - 4;
  const pts = detail.series
    .map((p) => ({ t: p.t, s: p.s, v: backfill ? p.pos : p.age }))
    .filter((p): p is { t: number; s: typeof p.s; v: number } => p.v != null && p.t >= t0);
  const vals = pts.map((p) => p.v);
  const warn = detail.cfg.warnMin;
  const crit = detail.cfg.critMin ?? (warn != null ? warn * 2 : undefined);
  const cap = !backfill && crit != null ? crit * 3 : null;
  const vmax = Math.max(...vals, 1);
  const lo = backfill && vals.length ? Math.min(...vals) : 0;
  let hi = backfill ? Math.max(...vals, lo + 1) : Math.max((crit ?? warn ?? 1) * 1.25, cap != null ? Math.min(vmax, cap) : vmax);
  if (!(hi > lo)) hi = lo + 1;
  const clipped = cap != null && vmax > hi;
  const x = (t: number) => L + ((t - t0) / (now - t0)) * (R - L);
  const y = (v: number) => B - ((Math.min(v, hi) - lo) / (hi - lo)) * (B - T);
  const fmt = (v: number) =>
    backfill ? (detail.row.unit === ProgressUnit.Time ? kstShortDate(v) : Math.round(v).toLocaleString("ko-KR")) : duration(v, DURATION_WORDS);

  let line = "";
  let area = "";
  let prev: { t: number } | null = null;
  let start: number | null = null;
  const closeArea = () => {
    if (start != null && prev) area += `L${x(prev.t)},${B}L${start},${B}Z`;
  };
  for (const p of pts) {
    const X = x(p.t);
    const Y = y(p.v);
    if (!prev || p.t - prev.t > GAP_MS) {
      closeArea();
      line += `M${X},${Y}`;
      area += `M${X},${B}L${X},${Y}`;
      start = X;
    } else {
      line += `L${X},${Y}`;
      area += `L${X},${Y}`;
    }
    prev = p;
  }
  closeArea();

  const top = clipped ? pts.reduce<(typeof pts)[number] | null>((m, p) => (p.v > hi && (!m || p.v > m.v) ? p : m), null) : null;

  const onMove = (event: MouseEvent<SVGRectElement>) => {
    if (!pts.length) return;
    const box = event.currentTarget.getBoundingClientRect();
    const t = t0 + ((event.clientX - box.left) / (R - L)) * (now - t0);
    let best = 0;
    pts.forEach((p, i) => {
      if (Math.abs(p.t - t) < Math.abs((pts[best]?.t ?? 0) - t)) best = i;
    });
    setHover(best);
  };
  const hp = hover != null ? pts[hover] : undefined;

  return (
    <div className={s.chart}>
      {width > 0 ? (
        <svg className={s.svg} role="img" aria-label={M.chartAria}>
          {[0, 1, 2, 3, 4].map((i) => {
            const v = lo + ((hi - lo) * i) / 4;
            return (
              <g key={i}>
                <line x1={L} x2={R} y1={y(v)} y2={y(v)} stroke={i ? vars.colors.neutral[100] : vars.colors.neutral[300]} />
                <text x={L - 8} y={y(v) + 4} textAnchor="end" className={s.axis}>
                  {fmt(v)}
                </text>
              </g>
            );
          })}
          {!backfill && crit != null && crit < hi ? <rect x={L} y={T} width={R - L} height={Math.max(0, y(crit) - T)} fill={vars.colors.status.errorLight} opacity={0.6} /> : null}
          {!backfill && warn != null && warn < hi ? (
            <line x1={L} x2={R} y1={y(warn)} y2={y(warn)} stroke={vars.colors.status.warning} strokeWidth={1.5} strokeDasharray="5 4" />
          ) : null}
          {Array.from({ length: 8 }, (_, i) => t0 + i * DAY).map((t, i) => (
            <text key={t} x={x(t)} y={H - 4} textAnchor={i === 0 ? "start" : i === 7 ? "end" : "middle"} className={s.axis}>
              {kstDay(t)}
            </text>
          ))}
          {detail.marks
            .filter((m) => m.t >= t0)
            .map((m) => (
              <line key={m.t} x1={x(m.t)} x2={x(m.t)} y1={B - 7} y2={B} stroke={vars.colors.neutral[500]} strokeWidth={1.5} />
            ))}
          {!backfill ? <path d={area} fill={vars.colors.brand.lighter} opacity={0.6} /> : null}
          <path d={line} fill="none" stroke={vars.colors.brand.primary} strokeWidth={2} strokeLinejoin="round" />
          {clipped
            ? pts
                .filter((p) => p.v > hi)
                .map((p) => <path key={p.t} d={`M${x(p.t) - 4},${T + 6}L${x(p.t)},${T}L${x(p.t) + 4},${T + 6}Z`} fill={vars.colors.brand.primary} />)
            : null}
          {top ? (
            <text
              x={x(top.t) + (x(top.t) > R - 90 ? -10 : 10)}
              y={T + 10}
              textAnchor={x(top.t) > R - 90 ? "end" : "start"}
              className={s.peak}
            >
              {M.peak(fmt(top.v))}
            </text>
          ) : null}
          {hp ? (
            <g>
              <line x1={x(hp.t)} x2={x(hp.t)} y1={T} y2={B} stroke={vars.colors.neutral[300]} />
              <circle cx={x(hp.t)} cy={y(hp.v)} r={4} fill={vars.colors.brand.primary} stroke={vars.colors.background.white} strokeWidth={2} />
            </g>
          ) : null}
          <rect x={L} y={T} width={Math.max(0, R - L)} height={B - T} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
        </svg>
      ) : null}
      {!pts.length ? <div className={s.chartNote}>{M.noHistory}</div> : null}
      {hp ? (
        <div className={s.readout} style={{ left: Math.max(0, Math.min(width - 220, x(hp.t) - 110)) }}>
          {kstDateTime(hp.t)} · {fmt(hp.v)}
          {hp.s ? ` · ${STATE_LABEL[hp.s] ?? hp.s}` : ""}
        </div>
      ) : null}
    </div>
  );
};
