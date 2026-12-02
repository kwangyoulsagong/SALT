"""core 모델 포트폴리오 라이브 원장(FC-REQ-013) — 합성 봉. DB 없음."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import numpy as np
import pytest
from numpy.typing import NDArray

from salt_forecast.domain.series import DAY, OhlcvSeries
from salt_forecast.domain.target_weight import target_weights
from salt_forecast.scoring.target_weight import TARGETS
from salt_forecast.scoring.target_weight_live import (
    LIVE_START,
    live_panel,
    outcome_rows,
    summaries,
    weight_rows,
)

T0 = int(datetime(2026, 6, 1, tzinfo=UTC).timestamp())


def _ohlcv(n: int, seed: int = 3, tamper_from: int | None = None) -> dict[str, OhlcvSeries]:
    rng = np.random.default_rng(seed)
    noise = np.random.default_rng(seed + 1)
    out: dict[str, OhlcvSeries] = {}
    for k, s in enumerate(("KRW-BTC", "KRW-ETH")):
        r = rng.normal(0, 0.02 + 0.01 * k, n)
        if tamper_from is not None:
            r[tamper_from:] = noise.normal(0, 0.3, n - tamper_from)
        c = 100 * np.exp(np.cumsum(r))
        t = T0 + DAY * np.arange(1, n + 1, dtype=np.int64)
        out[s] = OhlcvSeries(s, t, c, c, c, c, np.ones(n))
    return out


def _at(days_after_start: int) -> datetime:
    return LIVE_START + timedelta(days=days_after_start)


def test_nothing_before_live_start() -> None:
    as_of = LIVE_START - timedelta(hours=1)
    p = live_panel(_ohlcv(200), as_of)
    assert weight_rows(p, as_of) == []


def test_weights_follow_registered_rule_and_start_on_first_monday() -> None:
    as_of = _at(8)
    p = live_panel(_ohlcv(200), as_of)
    rows = weight_rows(p, as_of)
    assert {r.rebalance_at for r in rows} == {LIVE_START, _at(7)}
    assert len(rows) == 2 * len(TARGETS)
    r = next(r for r in rows if r.target == 0.15 and r.rebalance_at == LIVE_START)
    sig = np.array([r.sigma["KRW-BTC"], r.sigma["KRW-ETH"]])
    np.testing.assert_allclose([r.weights["KRW-BTC"], r.weights["KRW-ETH"]], target_weights(sig, 0.15))


def test_future_bars_do_not_change_recorded_weights() -> None:
    as_of = _at(21)
    cut = int((int(_at(8).timestamp()) - T0) // DAY)  # 두 번째 리밸런스(_at(7)) 뒤 봉부터 흔든다
    a = weight_rows(live_panel(_ohlcv(200), as_of), _at(7))
    b = weight_rows(live_panel(_ohlcv(200, tamper_from=cut), as_of), _at(7))
    assert [(x.target, x.rebalance_at, x.weights) for x in a] == [(x.target, x.rebalance_at, x.weights) for x in b]


def test_outcome_only_after_week_closes_and_late_is_flagged() -> None:
    p = live_panel(_ohlcv(200), _at(14))
    ws = weight_rows(p, _at(14))
    rec = {(w.target, w.rebalance_at): w.rebalance_at + timedelta(hours=2) for w in ws}
    rec[(0.15, LIVE_START)] = LIVE_START + timedelta(hours=30)
    out = outcome_rows(p, ws, rec, _at(10))
    assert {o.rebalance_at for o in out} == {LIVE_START}
    status = {o.target: o.status for o in out}
    assert status[0.15] == "late"
    assert status[0.10] == "ok"


def test_week_return_is_weighted_simple_return_minus_cost() -> None:
    data = _ohlcv(200)
    p = live_panel(data, _at(7))
    ws = [w for w in weight_rows(p, _at(7)) if w.rebalance_at == LIVE_START and w.target == 0.2]
    rec = {(w.target, w.rebalance_at): w.rebalance_at for w in ws}
    (o,) = outcome_rows(p, ws, rec, _at(7))
    gross = sum(ws[0].weights[s] * o.returns[s] for s in ("KRW-BTC", "KRW-ETH"))
    cost = 0.0005 * sum(ws[0].weights.values())  # 첫 주는 현금에서 맞춘다
    assert o.strategy_log_return == pytest.approx(np.log1p(gross - cost))
    assert o.cost == pytest.approx(cost)


def test_summary_row_exists_with_zero_weeks_and_excludes_late() -> None:
    p = live_panel(_ohlcv(200), _at(14))
    ws = weight_rows(p, _at(14))
    rec = {(w.target, w.rebalance_at): w.rebalance_at for w in ws}
    rec[(0.3, LIVE_START)] = LIVE_START + timedelta(days=2)
    out = outcome_rows(p, ws, rec, _at(14))
    summ = {s.target: s for s in summaries(ws, out, {(w.target, w.rebalance_at): w.exposure for w in ws})}
    assert summ[0.3].summary.n_weeks == 1 and summ[0.3].n_excluded == 1
    assert summ[0.1].summary.n_weeks == 2
    zero = summaries(weight_rows(p, _at(1)), [], {})
    assert all(s.summary.n_weeks == 0 and s.as_of == LIVE_START for s in zero)


def test_monday_without_bar_is_not_recorded_yet() -> None:
    n = int((int(_at(7).timestamp()) - T0) // DAY) - 1  # 두 번째 월요일 봉 직전까지만 있다
    as_of = _at(8)
    rows = weight_rows(live_panel(_ohlcv(n), as_of), as_of)
    assert {r.rebalance_at for r in rows} == {LIVE_START}


# ── 아직 안 들어온 봉 vs 진짜 구멍 (FC-REQ-030 FR-1) ────────────────────────────
# 2026-12-01 — 일봉 수집이 맥 수면으로 40시간 늦어 t+7 봉이 없을 때 missing_bar 가 불변 원장에 박혔고,
# 봉이 들어온 뒤 다시 계산한 'late' 와 갈려 매 실행 LedgerMismatch 였다.


def _edit(data: dict[str, OhlcvSeries], symbol: str, keep: NDArray[np.bool_]) -> dict[str, OhlcvSeries]:
    o = data[symbol]
    out = dict(data)
    out[symbol] = OhlcvSeries(
        symbol, o.available_at[keep], o.open[keep], o.high[keep], o.low[keep], o.close[keep], o.volume[keep]
    )
    return out


def _t1_week0() -> int:
    return int(_at(7).timestamp())


def _until(data: dict[str, OhlcvSeries], symbol: str, last: int) -> dict[str, OhlcvSeries]:
    """symbol 봉을 last(포함)까지만 — 수집이 거기서 멈춘 상태."""
    return _edit(data, symbol, data[symbol].available_at <= last)


def _hole(data: dict[str, OhlcvSeries], symbol: str, at: int) -> dict[str, OhlcvSeries]:
    """symbol 의 at 봉 하나만 빠짐 — 뒤 봉은 있다."""
    return _edit(data, symbol, data[symbol].available_at != at)


def _week0(data: dict[str, OhlcvSeries], as_of: datetime) -> dict[float, str]:
    p = live_panel(data, as_of)
    ws = [w for w in weight_rows(p, as_of) if w.rebalance_at == LIVE_START]
    rec = {(w.target, w.rebalance_at): w.rebalance_at + timedelta(hours=1) for w in ws}
    return {o.target: o.status for o in outcome_rows(p, ws, rec, as_of) if o.rebalance_at == LIVE_START}


@pytest.mark.parametrize(
    ("case", "as_of_days", "expect"),
    [
        # 봉이 t+7 앞에서 멈춤(수집 늦음) — 쓰지 않는다
        ("eth_pending", 8.0, None),
        ("btc_pending", 8.0, None),
        # t+7 봉만 빠지고 as_of 안에 뒤 봉이 있다 — 진짜 구멍
        ("eth_hole", 9.0, "missing_bar"),
        # t+7 봉이 빠졌고 뒤 봉은 as_of 뒤에만 있다 — 아직 모른다(미래 봉으로 구멍을 판정하지 않는다)
        ("eth_hole_future_only", 7.5, None),
        # 봉이 다 있다
        ("full", 7.0, "ok"),
    ],
)
def test_pending_bar_is_not_written_but_true_hole_is(case: str, as_of_days: float, expect: str | None) -> None:
    data = _ohlcv(200)
    t1 = _t1_week0()
    if case == "eth_pending":
        data = _until(data, "KRW-ETH", t1 - DAY)
    elif case == "btc_pending":
        data = _until(data, "KRW-BTC", t1 - DAY)
    elif case.startswith("eth_hole"):
        data = _hole(data, "KRW-ETH", t1)
    as_of = LIVE_START + timedelta(days=as_of_days)
    status = _week0(data, as_of)
    if expect is None:
        assert status == {}
    else:
        assert set(status.values()) == {expect}
        assert len(status) == len(TARGETS)


def test_pending_week_blocks_later_weeks_of_that_target() -> None:
    """뒷주 비용은 앞주가 흘러간 비중이 있어야 한다 — 앞주가 미정이면 뒷주도 쓰지 않는다."""
    t1 = _t1_week0()
    data = _until(_ohlcv(200), "KRW-ETH", t1 - DAY)
    as_of = _at(15)
    p = live_panel(data, as_of)
    ws = weight_rows(p, as_of)
    rec = {(w.target, w.rebalance_at): w.rebalance_at for w in ws}
    assert outcome_rows(p, ws, rec, as_of) == []


def test_late_ingest_yields_the_same_ledger_as_on_time() -> None:
    """같은 as_of — 봉이 늦게 들어온 뒤의 결과는 처음부터 봉이 있던 결과와 같다(원장 대조가 갈리지 않는다)."""
    full = _ohlcv(200)
    t1 = _t1_week0()
    as_of = _at(8)
    delayed = _until(_until(full, "KRW-BTC", t1 - DAY), "KRW-ETH", t1 - DAY)
    assert _week0(delayed, as_of) == {}  # 첫 실행 — 아직 쓰지 않는다
    assert _week0(full, as_of) == dict.fromkeys(TARGETS, "ok")  # 봉이 들어온 뒤 — 처음 쓰는 값이 곧 맞는 값
