import { CellState, STATE_FILL, STATE_LABEL, TrendRange, type Trend } from "@/entities/collector";
import { Panel } from "@/shared/ui";

import { OVERVIEW_MESSAGES as M } from "../model/messages";
import * as s from "./overview.css";
import { KisChart, ProblemTrendChart } from "./TrendCharts";

export interface TrendPanelsProps {
  trend: Trend | null;
  /** 추이 응답이 실패했나(판정은 그대로 그린다) */
  failed: boolean;
  range: TrendRange;
  problemsClassName?: string;
  kisClassName?: string;
}

/** 언제부터 — 문제 수집기 수(범위를 따른다) · KIS 호출(늘 24시간) */
export const TrendPanels = ({ trend, failed, range, problemsClassName, kisClassName }: TrendPanelsProps) => (
  <>
    <Panel
      title={M.trendTitle}
      info={M.trendInfo}
      meta={range === TrendRange.Week ? M.trendMeta.week : M.trendMeta.day}
      className={problemsClassName}
    >
      {trend ? (
        <ProblemTrendChart buckets={trend.states} range={range} />
      ) : (
        <div className={s.chart}>
          <div className={s.chartNote}>{failed ? M.trendFailed : null}</div>
        </div>
      )}
      <div className={s.keys}>
        {[CellState.Crit, CellState.Warn].map((cell) => (
          <span key={cell} className={s.key}>
            <i className={s.swatch} style={{ background: STATE_FILL[cell] }} />
            {STATE_LABEL[cell]}
          </span>
        ))}
        <span className={s.key}>
          <i className={`${s.swatch} ${s.swatchUnknown}`} />
          {STATE_LABEL[CellState.Unknown]}
        </span>
        <span className={s.key}>
          <i className={`${s.swatch} ${s.swatchHatch}`} />
          {M.gap}
        </span>
      </div>
    </Panel>
    <Panel title={M.kisTitle} info={M.kisInfo} meta={M.kisMeta} className={kisClassName}>
      {trend ? (
        <KisChart buckets={trend.kis} />
      ) : (
        <div className={s.chartSmall}>
          <div className={s.chartNote}>{failed ? M.kisFailed : null}</div>
        </div>
      )}
      <div className={s.keys}>
        <span className={s.key}>
          <i className={s.swatch} style={{ background: STATE_FILL[CellState.Run] }} />
          {M.kisCalls}
        </span>
        <span className={s.key}>
          <i className={s.swatch} style={{ background: STATE_FILL[CellState.Warn] }} />
          {M.kisOver}
        </span>
      </div>
    </Panel>
  </>
);
