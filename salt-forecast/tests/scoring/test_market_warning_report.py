"""거래 유의 · 주의 라이브 통계 리포트(FC-REQ-062) — 첫 확인일 전 · 표본 부족 · 빈 스냅샷 문구."""

from __future__ import annotations

from datetime import UTC, datetime

from salt_forecast.domain.market_warning import MIN_EVENTS, Snapshot
from salt_forecast.domain.series import DAY
from salt_forecast.scoring.market_warning import render_report, run

AS_OF = datetime(2026, 12, 7, tzinfo=UTC)


def test_before_first_look_computes_nothing() -> None:
    snaps = [Snapshot("KRW-A", int(AS_OF.timestamp()) - DAY, True, ())]
    out = run(snaps, {}, datetime(2026, 11, 24, tzinfo=UTC))
    assert not out.looked and out.stats == []
    assert "엿보기" in render_report("market-warning@1", "abc", datetime(2026, 11, 24, tzinfo=UTC), out)


def test_no_snapshots_says_so() -> None:
    out = run([], {}, AS_OF)
    assert out.looked and out.window is None
    assert "스냅샷이 없다" in render_report("market-warning@1", "abc", AS_OF, out)


def test_held_cells_show_count_and_reason_not_value() -> None:
    t = int(AS_OF.timestamp())
    snaps = [Snapshot("KRW-A", t - 3 * DAY, False, ()), Snapshot("KRW-A", t - 2 * DAY, False, ("PRICE_FLUCTUATIONS",))]
    out = run(snaps, {}, AS_OF)
    text = render_report("market-warning@1", "abc", AS_OF, out)
    assert out.events == 1
    assert f"보류 — 사건 0 < {MIN_EVENTS}" in text
    assert "판정 보류(전 칸 사건 부족)" in text
    assert "통계는 기록만 한다" in text
