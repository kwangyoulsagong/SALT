"""거래 유의 · 주의 라이브 통계(FC-REQ-062 · market-warning@1) — 사건 고르기 · 초과수익 · 판정 보류 경계."""

from __future__ import annotations

import tomllib
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pytest

from salt_forecast.domain import market_warning as mw
from salt_forecast.domain.market_warning import Snapshot
from salt_forecast.domain.series import DAY, CloseSeries

T0 = int(datetime(2026, 11, 17, 0, 10, tzinfo=UTC).timestamp())  # 스냅샷은 UTC 자정 언저리에 찍힌다
VOL = "TRADING_VOLUME_SOARING"
PREREG = Path(__file__).resolve().parents[2] / "preregistration" / "2026-09-30-market-warning.toml"


def _snap(sym: str, day: int, on: bool, *, warning: bool = False, offset: int = 0) -> Snapshot:
    return Snapshot(sym, T0 + day * DAY + offset, warning, (VOL,) if on else ())


def _market(days: list[int], states: dict[str, list[bool]]) -> list[Snapshot]:
    """회차마다 모든 종목을 찍는다. states[sym][i] = i번째 회차의 거래량 급등."""
    return [_snap(sym, d, st[i]) for i, d in enumerate(days) for sym, st in states.items()]


def test_constants_match_preregistration() -> None:
    """코드 상수가 등록 문장과 갈라지지 않는다 — 결과를 본 뒤 상수만 바꾸는 일을 막는다."""
    spec = tomllib.loads(PREREG.read_text(encoding="utf-8"))
    live = spec["live"]
    assert live["first_look"] == mw.FIRST_LOOK
    assert live["min_events"] == mw.MIN_EVENTS
    assert "블록 7일 · 2000회 · seed 20260930" in live["metric"]
    assert (mw.BOOT_BLOCK_DAYS, mw.N_BOOT, mw.SEED) == (7, 2000, 20260930)
    assert "1 · 7일" in live["question"] and mw.HORIZONS == (1, 7)
    assert "꺼진 뒤 7일" in live["event"] and mw.COOLDOWN_DAYS == 7
    for c in mw.CAUTIONS:
        assert c in spec["data"]["fields"]


@pytest.mark.parametrize(
    ("states", "onsets", "label"),
    [
        ([False, True, True], 1, "꺼짐 → 켜짐 = 사건 하나, 켜짐 지속은 사건 아님"),
        ([True, True, False], 0, "첫 회차에 이미 켜짐 — 켜진 때를 모른다"),
        ([False, False, False], 0, "꺼짐만"),
        ([False, True, False, True], 1, "꺼진 뒤 1일 만의 재켜짐은 새 사건 아님(7일 안) — 첫 켜짐 하나만"),
    ],
)
def test_onset_boundaries(states: list[bool], onsets: int, label: str) -> None:
    on, _ = mw.detect_onsets(_market(list(range(len(states))), {"KRW-A": states}))
    assert len(on) == onsets, label


def test_reonset_after_seven_days_is_new_event() -> None:
    days = list(range(10))
    st = [False, True, False, False, False, False, False, False, False, True]  # 2일째 꺼짐 → 9일째 켜짐(7일)
    on, counts = mw.detect_onsets(_market(days, {"KRW-A": st}))
    assert [o.seen_at for o in on] == [T0 + DAY, T0 + 9 * DAY]
    assert counts[VOL].cooldown == 0
    st6 = [False, True, False, False, False, False, False, False, True]  # 2일째 꺼짐 → 8일째(6일)
    on6, counts6 = mw.detect_onsets(_market(list(range(9)), {"KRW-A": st6}))
    assert len(on6) == 1 and counts6[VOL].cooldown == 1


def test_gap_over_36h_is_counted_not_an_event() -> None:
    snaps = _market([0, 2], {"KRW-A": [False, True]})  # 48시간 뒤 켜짐 — 언제 켜졌는지 모른다
    on, counts = mw.detect_onsets(snaps)
    assert on == [] and counts[VOL].after_gap == 1
    # 자정 앞뒤로 찍힌 두 회차(23:47 → 다음 날 00:10)는 하루 안 — 날짜로 묶지 않는다
    near = [_snap("KRW-A", 0, False, offset=-23 * 60), _snap("KRW-A", 1, True)]
    assert len(mw.detect_onsets(near)[0]) == 1


def test_symbol_missing_in_previous_snapshot_is_not_onset() -> None:
    """새 상장 — 직전 회차에 종목이 없으면 꺼짐을 본 적이 없다."""
    snaps = [_snap("KRW-A", 0, False), _snap("KRW-A", 1, False), _snap("KRW-NEW", 1, True)]
    assert mw.detect_onsets(snaps)[0] == []


def test_warning_kind_is_separate_from_cautions() -> None:
    snaps = [_snap("KRW-A", 0, False), Snapshot("KRW-A", T0 + DAY, True, ())]
    on, _ = mw.detect_onsets(snaps)
    assert [(o.kind, o.seen_at) for o in on] == [(mw.WARNING, T0 + DAY)]


def _closes(prices: dict[str, list[float]], first_bar: int) -> dict[str, CloseSeries]:
    return {
        s: CloseSeries(s, first_bar + DAY * np.arange(len(p), dtype=np.int64), np.asarray(p, dtype=np.float64))
        for s, p in prices.items()
    }


def test_excess_is_log_return_minus_equal_weight_buy_and_hold() -> None:
    bar = (T0 // DAY + 1) * DAY
    closes = _closes({"KRW-A": [100, 90], "KRW-B": [100, 120], "KRW-C": [100, 100]}, bar)
    x = mw.excess_return(closes, "KRW-A", bar, 1)
    assert x == pytest.approx(np.log(0.9) - np.log((0.9 + 1.2 + 1.0) / 3))
    assert np.isnan(mw.excess_return(closes, "KRW-Z", bar, 1))


def test_entry_is_first_bar_after_seen_time() -> None:
    grid = np.asarray([T0 - 600, T0 + 3000, T0 + 3000 + DAY], dtype=np.int64)
    assert mw.entry_bar(grid, T0) == T0 + 3000  # 본 시각 앞에 마감한 봉은 진입이 아니다
    assert mw.entry_bar(grid, T0 + 3000) == T0 + 3000 + DAY
    assert mw.entry_bar(grid, T0 + 2 * DAY) is None


def _events(n: int) -> tuple[list[mw.Onset], dict[str, CloseSeries], int]:
    """n 종목이 0일째 켜진다. 진입 봉 = 0일째 다음 마감. 켜진 종목은 1일 −5%, 나머지 10종목 0%."""
    bar = (T0 // DAY + 1) * DAY
    prices = {f"KRW-E{i:02d}": [100.0, 95.0, 95.0] for i in range(n)}
    prices |= {f"KRW-F{i:02d}": [100.0, 100.0, 100.0] for i in range(10)}
    onsets = [mw.Onset(f"KRW-E{i:02d}", VOL, T0) for i in range(n)]
    return onsets, _closes(prices, bar), bar


def test_fewer_than_min_events_is_held_with_count() -> None:
    onsets, closes, bar = _events(mw.MIN_EVENTS - 1)
    s = next(x for x in mw.stats(onsets, closes, bar + 2 * DAY) if x.kind == VOL and x.horizon == 1)
    assert s.events == mw.MIN_EVENTS - 1 and s.held and not s.negative and np.isnan(s.mean)


def test_enough_events_gives_mean_and_negative_verdict() -> None:
    onsets, closes, bar = _events(mw.MIN_EVENTS)
    s = next(x for x in mw.stats(onsets, closes, bar + 2 * DAY) if x.kind == VOL and x.horizon == 1)
    ew = np.log((mw.MIN_EVENTS * 0.95 + 10) / (mw.MIN_EVENTS + 10))
    assert s.events == mw.MIN_EVENTS and s.days == 1
    assert s.mean == pytest.approx(np.log(0.95) - ew)
    assert s.negative  # 모든 사건이 같은 값 — CI 상한 = 평균 < 0


def test_open_versus_missing_bars() -> None:
    """끝 봉이 시장 어디에도 없으면 안 닫힘(수집 지연 포함), 시장엔 있는데 그 종목만 없으면 봉 없음."""
    onsets, closes, bar = _events(3)
    s7 = next(x for x in mw.stats(onsets, closes, bar + 30 * DAY) if x.kind == VOL and x.horizon == 7)
    assert (s7.events, s7.open_events, s7.missing_bars) == (0, 3, 0)  # 봉이 2일치뿐 — 늦은 수집
    gone = dict(closes)
    gone["KRW-E00"] = CloseSeries("KRW-E00", closes["KRW-E00"].available_at[:1], closes["KRW-E00"].close[:1])
    s1 = next(x for x in mw.stats(onsets, gone, bar + 2 * DAY) if x.kind == VOL and x.horizon == 1)
    assert (s1.events, s1.open_events, s1.missing_bars) == (2, 0, 1)


def test_date_block_ci_is_deterministic_and_brackets_mean() -> None:
    rng = np.random.default_rng(1)
    days = np.repeat(np.arange(30, dtype=np.int64), 4)
    vals = rng.normal(-0.01, 0.03, days.size)
    lo, hi = mw.date_block_ci(days, vals)
    assert (lo, hi) == mw.date_block_ci(days, vals)
    assert lo < vals.mean() < hi


def test_first_look_gate() -> None:
    assert not mw.first_look_passed(datetime(2026, 11, 24, 23, 59, tzinfo=UTC))
    assert mw.first_look_passed(datetime(2026, 11, 25, 0, 0, tzinfo=UTC))
