"""규칙 IC 라이브(FC-REQ-061) — 원재료에 사전등록 규칙을 다시 적용 · 라벨 경계 · 빈 날 · 판정 문턱."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta

import numpy as np

from salt_forecast.domain.rule_live import LIVE_PRIMARIES, LedgerRow, forward_return, points, run_live
from salt_forecast.domain.series import DAY, CloseSeries

HOUR = 3600
D0 = date(2026, 11, 23)
T0 = int(datetime(2026, 11, 23, 4, 50, tzinfo=UTC).timestamp())
NAN = float("nan")


def _row(sym: str = "KRW-A", mode: str = "scalp", day: date = D0, **kw: object) -> LedgerRow:
    base: dict[str, object] = {
        "decided_at": T0 + (day - D0).days * DAY, "rule_version": "mode-decision@2", "rsi": NAN,
        "rsi_timeframe": "h1", "sentiment": NAN, "whale_buy": NAN, "whale_sell": NAN,
    }  # fmt: skip
    base.update(kw)
    return LedgerRow(sym, mode, day, **base)  # type: ignore[arg-type]  # pyright: ignore[reportArgumentType]


def _hourly(sym: str, start: int, hours: int, price: float = 100.0, drift: float = 0.0) -> CloseSeries:
    t = start + HOUR * np.arange(hours, dtype=np.int64)
    return CloseSeries(sym, t, price * np.exp(drift * np.arange(hours)))


def test_points_reapply_registered_rule_not_ledger_version() -> None:
    rows = [
        _row(whale_buy=130.0, whale_sell=100.0),  # 1.2배 초과 매수
        _row(whale_buy=0.0, whale_sell=0.0),  # 둘 다 0 — 발동 안 함
        _row(),  # 재료 없음
    ]
    assert points(rows, "whale_flow", "scalp").tolist()[:2] == [8.0, 0.0]
    assert np.isnan(points(rows, "whale_flow", "scalp")[2])
    # 지금 규칙(@2)으로 매기면 늘 0 — 그래서 원장 기여를 쓰지 않는다
    assert points(rows[:1], "whale_flow", "scalp", "mode-decision@2").tolist() == [0.0]


def test_sentiment_and_rsi_boundaries_match_v1_table() -> None:
    rows = [_row(sentiment=70.0), _row(sentiment=35.0), _row(sentiment=69.0)]
    assert points(rows, "sentiment", "scalp").tolist() == [5.0, -4.0, 0.0]
    longs = [_row(mode="long_term", sentiment=70.0), _row(mode="long_term", sentiment=35.0)]
    assert points(longs, "sentiment", "long_term").tolist() == [-8.0, 10.0]
    rsi = [_row(rsi=70.0), _row(rsi=35.0), _row(rsi=20.0, rsi_timeframe="d1")]
    out = points(rsi, "rsi_h1", "scalp")
    assert out[:2].tolist() == [-6.0, 4.0]
    assert np.isnan(out[2])  # 1시간봉이 아닌 RSI 는 같은 항목이 아니다


def test_points_other_mode_is_missing() -> None:
    assert np.isnan(points([_row(mode="long_term", sentiment=80.0)], "sentiment", "scalp")[0])


def test_forward_return_boundary_at_as_of() -> None:
    s = _hourly("KRW-A", T0 - 3 * HOUR, 40, drift=0.01)
    end = T0 + DAY
    assert np.isnan(forward_return(s, T0, 1, end - 1))  # 1초 모자라면 아직 모른다
    got = forward_return(s, T0, 1, end)
    assert abs(got - 0.24) < 1e-9  # 결정 직전 봉 → 24시간 뒤 봉, 24칸 × 0.01


def test_forward_return_stale_bar_is_missing() -> None:
    s = CloseSeries("KRW-A", np.asarray([T0 - 3 * HOUR, T0 + DAY], dtype=np.int64), np.asarray([100.0, 110.0]))
    assert np.isnan(forward_return(s, T0, 1, T0 + 2 * DAY))  # 결정 시각 봉이 3시간 묵었다
    assert np.isnan(forward_return(None, T0, 1, T0 + 2 * DAY))


def _universe(n_sym: int, days: int) -> tuple[list[LedgerRow], dict[str, CloseSeries]]:
    """종목 i 의 심리 점수가 높을수록(70 이상 → +5) 실제로 더 오르게 — IC 가 양으로 나와야 한다."""
    rows: list[LedgerRow] = []
    closes: dict[str, CloseSeries] = {}
    for i in range(n_sym):
        sym = f"KRW-S{i:02d}"
        hot = i % 2 == 0
        closes[sym] = _hourly(sym, T0 - 2 * HOUR, 24 * (days + 3), drift=0.001 if hot else -0.001)
        for d in range(days):
            rows.append(_row(sym, day=D0 + timedelta(days=d), sentiment=80.0 if hot else 50.0))
    return rows, closes


def test_run_live_measures_sign_and_counts_empty_days() -> None:
    rows, closes = _universe(24, 5)
    rows += [_row("KRW-LONE", day=D0 + timedelta(days=8), sentiment=80.0)]  # 종목 1개 날 — IC 를 안 낸다
    as_of = datetime.fromtimestamp(T0 + 10 * DAY, tz=UTC)
    out = run_live(rows, closes, as_of, min_dates=3)
    r = next(x for x in out.results if (x.item, x.mode, x.horizon_days) == ("sentiment", "scalp", 1))
    assert r.primary and r.n_dates == 5 and r.ic_mean > 0.8 and r.verdict == "keep"
    assert out.coverage.days == 11 and out.coverage.with_rows == 6 and out.coverage.enough == 5
    assert out.window == (D0, D0 + timedelta(days=8))
    # 사전등록 문턱(250일)이면 같은 숫자도 보류
    held = run_live(rows, closes, as_of, min_dates=250)
    assert next(x for x in held.results if x.item == "sentiment" and x.horizon_days == 1).verdict == "insufficient"


def test_run_live_primaries_and_empty_ledger() -> None:
    out = run_live([], {}, datetime.fromtimestamp(T0, tz=UTC), min_dates=250)
    assert out.results == [] and out.window is None and out.coverage.days == 0
    rows, closes = _universe(20, 2)
    out = run_live(rows, closes, datetime.fromtimestamp(T0 + 40 * DAY, tz=UTC), 250)
    flagged = {(r.item, r.mode, r.horizon_days) for r in out.results if r.primary}
    assert flagged == set(LIVE_PRIMARIES)
