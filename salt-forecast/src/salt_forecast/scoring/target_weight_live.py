"""core 모델 포트폴리오 라이브 원장 — 사전등록 target-weight@2 [live] (FC-REQ-013).

리밸런스 날 t 마다 비중을 정하고(t 종가까지 읽는다), t+7 봉이 마감하면 그 주 결과를 정한다. 여기서는 **무엇을 써야
하는지만** 계산한다 — 이미 저장된 행과의 대조 · 쓰기는 작업이 `store.target_weight_live` 로 한다.
원장은 불변이라, 다시 계산한 값이 저장값과 다르면(봉 보정) 작업이 실패해야 한다 — `same_weights` 가 그 비교다.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from datetime import UTC, datetime, timedelta

import numpy as np
from numpy.typing import NDArray

from salt_forecast.domain.labels import ewma_sigma
from salt_forecast.domain.panel import Panel, build_panel
from salt_forecast.domain.series import DAY, OhlcvSeries
from salt_forecast.domain.target_weight import (
    OutcomeRow,
    SummaryRow,
    WeightRow,
    live_summary,
    target_weights,
    week_outcome,
)
from salt_forecast.scoring.target_weight import BTC, CORE, TARGETS, monday_rows

LIVE_START = datetime(2026, 10, 5, tzinfo=UTC)
LATE_AFTER = timedelta(hours=24)
WEEK = 7

type Vec = NDArray[np.float64]


def _at(epoch: int) -> datetime:
    return datetime.fromtimestamp(epoch, UTC)


def _reached(panel: Panel, symbol: str, row: int | None) -> bool:
    """그 종목 봉이 행 `row`(t+7)까지 들어왔나 — row 이후(같거나) 값이 있는 봉이 하나라도. 패널은 as_of 까지만이다."""
    if row is None:
        return False
    return bool(np.isfinite(panel.close[row:, panel.column(symbol)]).any())


def live_panel(ohlcv: Mapping[str, OhlcvSeries], as_of: datetime) -> Panel:
    first = min(int(ohlcv[s].available_at[0]) for s in CORE if s in ohlcv and ohlcv[s].available_at.size)
    return build_panel({s: ohlcv[s] for s in CORE if s in ohlcv}, first, int(as_of.timestamp()))


def weight_rows(panel: Panel, as_of: datetime, start: datetime = LIVE_START) -> list[WeightRow]:
    """start 이후 · as_of 까지 마감한 월요일 봉마다 5개 목표 비중. core 봉 · σ 가 둘 다 있는 월요일만."""
    for s in CORE:
        if s not in panel.symbols:
            raise ValueError(f"{s} 일봉이 없다")
    sigma = ewma_sigma(panel) * np.sqrt(365.0)
    cols = [panel.column(s) for s in CORE]
    ok = monday_rows(panel.dates) & (panel.dates >= int(start.timestamp())) & (panel.dates <= int(as_of.timestamp()))
    # 봉 · σ 가 아직 없는 월요일은 쓰지 않는다 — 수집 전에 돌면 비중 0 행이 불변 원장에 박힌다. 다음 실행이 쓴다
    ok &= np.isfinite(panel.close[:, cols]).all(axis=1) & np.isfinite(sigma[:, cols]).all(axis=1)
    out: list[WeightRow] = []
    for t in np.flatnonzero(ok):
        sig = sigma[t, cols]
        for target in TARGETS:
            w = target_weights(sig, target)
            out.append(
                WeightRow(
                    target=target,
                    rebalance_at=_at(int(panel.dates[t])),
                    weights={s: float(w[i]) for i, s in enumerate(CORE)},
                    sigma={s: float(sig[i]) for i, s in enumerate(CORE) if np.isfinite(sig[i])},
                )
            )
    return out


def outcome_rows(
    panel: Panel,
    weights: Sequence[WeightRow],
    recorded_at: Mapping[tuple[float, datetime], datetime],
    as_of: datetime,
) -> list[OutcomeRow]:
    """t+7 봉이 as_of 까지 마감한 주의 결과. 비용은 목표별로 지난주가 흘러간 비중 기준(첫 주는 현금 → 비중)."""
    index = {int(d): i for i, d in enumerate(panel.dates)}
    end = int(as_of.timestamp())
    out: list[OutcomeRow] = []
    by_target: dict[float, list[WeightRow]] = {}
    for w in weights:
        by_target.setdefault(w.target, []).append(w)
    for target, rows in by_target.items():
        drifted = np.zeros(len(CORE))
        for w in sorted(rows, key=lambda r: r.rebalance_at):
            t0 = int(w.rebalance_at.timestamp())
            t1 = t0 + WEEK * DAY
            vec = np.array([w.weights.get(s, 0.0) for s in CORE])
            if t1 > end:
                break
            i0, i1 = index.get(t0), index.get(t1)
            closes = [
                (panel.close[i0, panel.column(s)], panel.close[i1, panel.column(s)])
                if i0 is not None and i1 is not None
                else (np.nan, np.nan)
                for s in CORE
            ]
            returns = {s: float(c1 / c0 - 1.0) for s, (c0, c1) in zip(CORE, closes, strict=True) if c0 > 0 and c1 > 0}
            needed = [s for i, s in enumerate(CORE) if vec[i] > 0] + [BTC]
            week_end = _at(t1)
            missing = [s for s in needed if s not in returns]
            # 아직 안 들어온 봉과 진짜 구멍을 가른다. as_of 까지의 봉이 t+7 에 닿지 않았으면(그 종목의 마지막 봉 < t+7)
            # 수집이 늦은 것이다 — 쓰지 않고 이 목표를 여기서 멈춘다(뒷주는 이 주의 흘러간 비중이 있어야 한다).
            # 불변 원장에 missing_bar 를 박으면 봉이 들어온 뒤 다시 계산한 'ok/late' 와 갈려 매 실행 LedgerMismatch 다
            # (2026-12-01 맥 수면으로 일봉이 40시간 늦어 11-23 주가 그랬다, FC-REQ-030 FR-1).
            # t+7 뒤 봉이 이미 있는데 t+7 봉만 없을 때만 구멍이다 — 그때만 missing_bar.
            if missing and any(not _reached(panel, s, i1) for s in missing):
                break
            if missing:
                out.append(OutcomeRow(target, w.rebalance_at, week_end, "missing_bar", returns, None, None, None))
                drifted = vec  # 흘러간 값을 모른다 — 다음 주 비용은 이번 주 목표 기준(보수적이지도 유리하지도 않다)
                continue
            r = np.array([returns.get(s, 0.0) for s in CORE])
            wk = week_outcome(drifted, vec, r)
            drifted = wk.drifted
            late = recorded_at.get((target, w.rebalance_at), w.rebalance_at) > w.rebalance_at + LATE_AFTER
            out.append(
                OutcomeRow(
                    target,
                    w.rebalance_at,
                    week_end,
                    "late" if late else "ok",
                    returns,
                    wk.log_r,
                    float(np.log1p(returns[BTC])),
                    wk.cost,
                )
            )
    return out


def summaries(
    weights: Sequence[WeightRow], outcomes: Sequence[OutcomeRow], exposure: Mapping[tuple[float, datetime], float]
) -> list[SummaryRow]:
    """목표별 요약 — 결과가 없어도 첫 리밸런스가 있으면 한 행(n_weeks 0 · '라이브 채점 중 0/30주')."""
    out: list[SummaryRow] = []
    for target in TARGETS:
        ws = sorted((w for w in weights if w.target == target), key=lambda w: w.rebalance_at)
        if not ws:
            continue
        os_ = sorted((o for o in outcomes if o.target == target), key=lambda o: o.rebalance_at)
        ok = [o for o in os_ if o.status == "ok"]
        s_log = np.array([o.strategy_log_return for o in ok], dtype=np.float64)
        b_log = np.array([o.btc_log_return for o in ok], dtype=np.float64)
        summ = live_summary(s_log, b_log)
        worst: list[dict[str, float | str]] = [
            {
                "rebalance_at": ok[i].rebalance_at.isoformat(),
                "strategy": float(np.expm1(s_log[i])),
                "btc": float(np.expm1(b_log[i])),
                "exposure": exposure.get((target, ok[i].rebalance_at), float("nan")),
            }
            for i in summ.worst
        ]
        as_of = os_[-1].week_end if os_ else ws[0].rebalance_at
        out.append(SummaryRow(target, as_of, ws[0].rebalance_at, len(os_) - len(ok), summ, worst))
    return out
