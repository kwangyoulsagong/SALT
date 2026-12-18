import { useId, useState, type MouseEvent } from "react";

import { vars } from "@repo/ui/tokens";

import { CellState, STATE_FILL, STATE_LABEL, TrendRange, type KisBucket, type StateBucket } from "@/entities/collector";
import { kstDateTime, kstDay, kstTime, useElementWidth } from "@/shared/lib";

import { OVERVIEW_MESSAGES as M } from "../model/messages";
import * as s from "./overview.css";

const HEIGHT = 216;
const TOP = 8;
const BOTTOM = HEIGHT - 24;

interface Hover {
  i: number;
  x: number;
}

const Readout = ({ x, width, children }: { x: number; width: number; children: React.ReactNode }) => {
  const left = Math.max(0, Math.min(width - 150, x - 75));
  return (
    <div className={s.readout} style={{ left }}>
      {children}
    </div>
  );
};

const gridLines = (L: number, R: number, ymax: number, y: (v: number) => number, fmt: (v: number) => string) =>
  [0, 1, 2, 3, 4].map((i) => {
    const v = (ymax * i) / 4;
    return (
      <g key={i}>
        <line x1={L} x2={R} y1={y(v)} y2={y(v)} stroke={i ? vars.colors.neutral[100] : vars.colors.neutral[300]} />
        <text x={L - 8} y={y(v) + 4} textAnchor="end" className={s.axisText}>
          {fmt(v)}
        </text>
      </g>
    );
  });

const STACK: { key: "crit" | "warn" | "unk"; cell: CellState }[] = [
  { key: "crit", cell: CellState.Crit },
  { key: "warn", cell: CellState.Warn },
  { key: "unk", cell: CellState.Unknown },
];

export interface ProblemTrendChartProps {
  buckets: StateBucket[];
  range: TrendRange;
}

/** 문제 수집기 수 — 중단 · 지연 · 모름을 칸마다 쌓은 막대 · 맥이 잔 칸은 빗금 · 올리면 그 칸 값 */
export const ProblemTrendChart = ({ buckets, range }: ProblemTrendChartProps) => {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<Hover | null>(null);
  const hatchId = useId().replace(/:/g, "");
  const n = buckets.length;
  const L = 28;
  const R = width;
  const step = n ? (R - L) / n : 0;
  const top = Math.max(4, ...buckets.filter((b) => !b.gap).map((b) => b.problems));
  const ymax = Math.ceil(top / 4) * 4;
  const y = (v: number) => BOTTOM - (v / ymax) * (BOTTOM - TOP);
  const x = (i: number) => L + i * step;
  const fmtTime = (t: number) => (range === TrendRange.Week ? kstDay(t) : kstTime(t));
  const labelEvery = 24;
  const empty = !buckets.some((b) => !b.gap);

  const onMove = (event: MouseEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const i = Math.max(0, Math.min(n - 1, Math.floor((event.clientX - box.left) / step)));
    setHover({ i, x: x(i) + step / 2 });
  };

  const gaps: { from: number; to: number }[] = [];
  buckets.forEach((b, i) => {
    if (!b.gap) return;
    const last = gaps.at(-1);
    if (last && last.to === i) last.to = i + 1;
    else gaps.push({ from: i, to: i + 1 });
  });

  const hovered = hover ? buckets[hover.i] : undefined;

  return (
    <div ref={ref} className={s.chart}>
      {width > 0 && n > 1 ? (
        <svg className={s.chartSvg} role="img" aria-label={M.trendAria}>
          <defs>
            <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke={vars.colors.neutral[300]} strokeWidth="2" />
            </pattern>
          </defs>
          {gridLines(L, R, ymax, y, (v) => String(Math.round(v)))}
          {gaps.map((g) => (
            <rect key={g.from} x={x(g.from)} y={TOP} width={(g.to - g.from) * step} height={BOTTOM - TOP} fill={`url(#${hatchId})`} opacity={0.5} />
          ))}
          {buckets.map((b, i) => {
            if (b.gap) return null;
            let base = 0;
            const bw = Math.max(1, step - (step > 4 ? 1 : 0));
            return (
              <g key={b.t}>
                {STACK.map(({ key, cell }) => {
                  const v = b[key];
                  if (!v) return null;
                  const lo = base;
                  base += v;
                  return (
                    <rect
                      key={key}
                      x={x(i)}
                      y={y(base)}
                      width={bw}
                      height={Math.max(0, y(lo) - y(base))}
                      fill={STATE_FILL[cell]}
                      opacity={cell === CellState.Unknown ? 0.7 : 1}
                    />
                  );
                })}
              </g>
            );
          })}
          {Array.from({ length: Math.floor(n / labelEvery) + 1 }, (_, k) => k * labelEvery).map((i) => {
            const t = i >= n ? (buckets[n - 1]?.t ?? 0) + ((buckets[1]?.t ?? 0) - (buckets[0]?.t ?? 0)) : (buckets[i]?.t ?? 0);
            return (
              <text key={i} x={x(i)} y={HEIGHT - 4} textAnchor={i === 0 ? "start" : i >= n ? "end" : "middle"} className={s.axisText}>
                {fmtTime(t)}
              </text>
            );
          })}
          {hover ? <line x1={hover.x} x2={hover.x} y1={TOP} y2={BOTTOM} stroke={vars.colors.desk.text2} strokeOpacity={0.35} /> : null}
          <rect x={L} y={TOP} width={Math.max(0, R - L)} height={BOTTOM - TOP} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
        </svg>
      ) : null}
      {empty ? <div className={s.chartNote}>{M.trendEmpty}</div> : null}
      {hover && hovered ? (
        <Readout x={hover.x} width={width}>
          <span className={s.readoutHead}>{range === TrendRange.Week ? kstDateTime(hovered.t) : kstTime(hovered.t)}</span>
          {hovered.gap ? (
            M.gap
          ) : (
            <>
              {[
                [CellState.Crit, hovered.crit],
                [CellState.Warn, hovered.warn],
                [CellState.Unknown, hovered.unk],
                [CellState.Ok, hovered.ok],
              ].map(([cell, v]) => (
                <span key={cell} className={s.readoutRow}>
                  <span>{STATE_LABEL[cell as CellState]}</span>
                  <span>{v}</span>
                </span>
              ))}
            </>
          )}
        </Readout>
      ) : null}
    </div>
  );
};

export interface KisChartProps {
  buckets: KisBucket[];
}

const compact = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}${M.thousand}` : String(Math.round(v)));

/** KIS 호출 — 30분 막대(호출 · 그 위 한도 초과) */
export const KisChart = ({ buckets }: KisChartProps) => {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<Hover | null>(null);
  const n = buckets.length;
  const L = 36;
  const R = width;
  const step = n ? (R - L) / n : 0;
  const bw = Math.max(2, step - 2);
  const top = Math.max(10, ...buckets.filter((b) => !b.gap).map((b) => b.calls));
  const nice = 10 ** Math.floor(Math.log10(top));
  const ymax = Math.ceil(top / nice) * nice;
  const y = (v: number) => BOTTOM - (v / ymax) * (BOTTOM - TOP);
  const empty = !buckets.some((b) => !b.gap && b.calls > 0);

  const onMove = (event: MouseEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const i = Math.max(0, Math.min(n - 1, Math.floor((event.clientX - box.left) / step)));
    setHover({ i, x: L + i * step + step / 2 });
  };
  const hovered = hover ? buckets[hover.i] : undefined;

  return (
    <div ref={ref} className={s.chartSmall}>
      {width > 0 && n > 1 ? (
        <svg className={s.chartSvg} role="img" aria-label={M.kisAria}>
          {gridLines(L, R, ymax, y, compact)}
          {buckets.map((b, i) => {
            if (b.gap) return null;
            const X = L + i * step + 1;
            const okCalls = b.calls - b.over;
            return (
              <g key={b.t}>
                <rect x={X} y={y(okCalls)} width={bw} height={Math.max(0, y(0) - y(okCalls))} rx={2} fill={vars.colors.brand.primary} opacity={0.85} />
                {b.over ? <rect x={X} y={y(b.calls)} width={bw} height={Math.max(2, y(0) - y(b.over))} rx={2} fill={vars.colors.status.warning} /> : null}
              </g>
            );
          })}
          {[0, 12, 24, 36, 48].filter((i) => i <= n).map((i) => {
            const t = i >= n ? (buckets[n - 1]?.t ?? 0) + ((buckets[1]?.t ?? 0) - (buckets[0]?.t ?? 0)) : (buckets[i]?.t ?? 0);
            return (
              <text key={i} x={L + i * step} y={HEIGHT - 4} textAnchor={i === 0 ? "start" : i >= n ? "end" : "middle"} className={s.axisText}>
                {kstTime(t)}
              </text>
            );
          })}
          {hover ? <line x1={hover.x} x2={hover.x} y1={TOP} y2={BOTTOM} stroke={vars.colors.desk.text2} strokeOpacity={0.35} /> : null}
          <rect x={L} y={TOP} width={Math.max(0, R - L)} height={BOTTOM - TOP} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
        </svg>
      ) : null}
      {empty ? <div className={s.chartNote}>{M.kisEmpty}</div> : null}
      {hover && hovered && !hovered.gap ? (
        <Readout x={hover.x} width={width}>
          <span className={s.readoutHead}>{kstTime(hovered.t)}</span>
          <span className={s.readoutRow}>
            <span>{M.kisCalls}</span>
            <span>{hovered.calls.toLocaleString("ko-KR")}</span>
          </span>
          <span className={s.readoutRow}>
            <span>{M.kisOver}</span>
            <span>{hovered.over}</span>
          </span>
        </Readout>
      ) : null}
    </div>
  );
};
