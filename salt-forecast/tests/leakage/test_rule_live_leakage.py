"""규칙 IC 라이브 누수 — as_of 뒤의 원장 줄 · 봉을 더해도 같은 as_of 결과가 같다(FC-REQ-061, time-and-leakage.md §6)."""

from __future__ import annotations

from dataclasses import replace
from datetime import UTC, date, datetime, timedelta

import numpy as np

from salt_forecast.domain.rule_live import LedgerRow, LiveOutput, run_live
from salt_forecast.domain.series import DAY, CloseSeries

HOUR = 3600
D0 = date(2026, 11, 23)
T0 = int(datetime(2026, 11, 23, 4, 50, tzinfo=UTC).timestamp())


def _setup(days: int, extra_days: int) -> tuple[list[LedgerRow], dict[str, CloseSeries]]:
    rows: list[LedgerRow] = []
    closes: dict[str, CloseSeries] = {}
    for i in range(25):
        sym = f"KRW-L{i:02d}"
        n = 24 * (days + extra_days + 2)
        # 종목마다 고정 시드 — 뒤를 더 길게 뽑아도 앞부분이 같다
        steps = np.random.default_rng(i).normal(0, 0.01, 24 * 40)[:n]
        times = T0 - 2 * HOUR + HOUR * np.arange(n, dtype=np.int64)
        closes[sym] = CloseSeries(sym, times, 100 * np.exp(np.cumsum(steps)))
        for d in range(days + extra_days):
            rng = np.random.default_rng(1000 * i + d)
            rows.append(
                LedgerRow(sym, "scalp", D0 + timedelta(days=d), T0 + d * DAY, "mode-decision@2",
                          float(rng.uniform(20, 80)), "h1", float(rng.uniform(20, 80)),
                          float(rng.uniform(0, 100)), float(rng.uniform(0, 100)))
            )  # fmt: skip
    return rows, closes


def _key(out: LiveOutput) -> list[object]:
    """IC 뿐 아니라 창 · 빈 날 · 규칙 버전 수까지 — as_of 뒤 줄은 IC 를 못 바꿔도 창을 늘릴 수 있다."""
    ics = [
        (r.item, r.mode, r.horizon_days, r.n_dates, None if r.ic_mean != r.ic_mean else round(r.ic_mean, 12))
        for r in out.results
    ]
    return [*ics, out.window, out.coverage, out.rule_versions]


def test_future_rows_and_bars_do_not_change_result() -> None:
    as_of = datetime.fromtimestamp(T0 + 6 * DAY - HOUR, tz=UTC)  # 다음 결정(6일째) 한 시간 전
    rows, closes = _setup(6, 0)
    more_rows, more_closes = _setup(6, 10)  # 같은 난수 앞부분 + as_of 뒤 열흘
    base = run_live(rows, {s: c.as_of(int(as_of.timestamp())) for s, c in closes.items()}, as_of, 2)
    future = run_live(more_rows, more_closes, as_of, 2)
    assert _key(base) == _key(future)
    assert any(r.n_dates > 0 for r in base.results)  # 비교가 빈 결과끼리가 아니다


def test_row_decided_after_as_of_is_ignored() -> None:
    as_of = datetime.fromtimestamp(T0 + 6 * DAY - HOUR, tz=UTC)  # 다음 결정(6일째) 한 시간 전
    rows, closes = _setup(6, 0)
    late = [replace(rows[0], day=D0 + timedelta(days=7), decided_at=T0 + 7 * DAY)]
    assert _key(run_live(rows + late, closes, as_of, 2)) == _key(run_live(rows, closes, as_of, 2))
