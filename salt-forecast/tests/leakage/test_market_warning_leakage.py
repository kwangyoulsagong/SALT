"""거래 유의 · 주의 라이브 통계 누수 — as_of 뒤 스냅샷 · 봉을 더해도 결과가 같다(FC-REQ-062, time-and-leakage.md §6)."""

from __future__ import annotations

from datetime import UTC, datetime

import numpy as np

from salt_forecast.domain.market_warning import KINDS, Snapshot
from salt_forecast.domain.series import DAY, CloseSeries
from salt_forecast.scoring.market_warning import RunOutput, run

T0 = int(datetime(2026, 11, 26, 0, 5, tzinfo=UTC).timestamp())
SYMS = [f"KRW-L{i:02d}" for i in range(60)]


def _world(days: int) -> tuple[list[Snapshot], dict[str, CloseSeries]]:
    snaps: list[Snapshot] = []
    for d in range(days):
        for i, sym in enumerate(SYMS):
            rng = np.random.default_rng(1000 * i + d)  # 종목 · 날마다 고정 — 뒤를 늘려도 앞이 같다
            cautions = tuple(sorted(k for k in KINDS[1:] if rng.random() < 0.15))
            snaps.append(Snapshot(sym, T0 + d * DAY, bool(rng.random() < 0.05), cautions))
    first_bar = (T0 // DAY - 1) * DAY
    closes: dict[str, CloseSeries] = {}
    for i, sym in enumerate(SYMS):
        steps = np.random.default_rng(i).normal(0, 0.03, 80)[: days + 2]
        closes[sym] = CloseSeries(sym, first_bar + DAY * np.arange(steps.size, dtype=np.int64),
                                  100 * np.exp(np.cumsum(steps)))  # fmt: skip
    return snaps, closes


def _key(out: RunOutput) -> list[object]:
    stats = [
        (s.kind, s.horizon, s.events, s.days, s.open_events, s.missing_bars,
         None if s.mean != s.mean else round(s.mean, 12), None if s.hi != s.hi else round(s.hi, 12))
        for s in out.stats
    ]  # fmt: skip
    return [*stats, out.snapshots, out.window, out.gaps, out.last_bar, out.counts]


def test_future_snapshots_and_bars_do_not_change_result() -> None:
    as_of = datetime.fromtimestamp(T0 + 20 * DAY - 3600, tz=UTC)  # 20일째 회차 한 시간 전
    snaps, closes = _world(20)
    more_snaps, more_closes = _world(40)  # 같은 난수 앞부분 + as_of 뒤 20일
    base = run(snaps, closes, as_of)
    assert base.events > 0 and any(s.events for s in base.stats)
    assert _key(run(more_snaps, more_closes, as_of)) == _key(base)
