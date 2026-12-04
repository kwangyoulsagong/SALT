"""규칙 IC 리포트의 라이브 절(FC-REQ-061) — 첫 확인일 전 · 빈 날 · 과거 검산 대조 열."""

from __future__ import annotations

from datetime import UTC, date, datetime

from salt_forecast.domain.ic import IcResult
from salt_forecast.domain.rule_live import Coverage, LiveOutput
from salt_forecast.scoring.rule_ic import render_live

AS_OF = datetime(2026, 12, 4, tzinfo=UTC)
FIRST = date(2026, 11, 23)


def _ic(item: str, mode: str, h: int, primary: bool, verdict: str = "insufficient") -> IcResult:
    return IcResult(item, mode, h, "fixed", "cross_section", 2, 30.0, 0.1, 0.05, 0.15, 1.0, verdict, primary)  # type: ignore[arg-type]  # pyright: ignore[reportArgumentType]


def test_before_first_look_says_not_computed() -> None:
    lines = render_live(FIRST, datetime(2026, 11, 22, tzinfo=UTC), None, [])
    assert lines[-1] == "- 첫 확인일 2026-11-23 전 — 계산하지 않음"


def test_section_counts_empty_days_and_compares_backtest() -> None:
    live = LiveOutput((date(2026, 11, 17), date(2026, 12, 4)), Coverage(18, 7, 3, 15.7))
    live.results = [_ic("whale_flow", "scalp", 7, False), _ic("rsi_h1", "scalp", 1, True)]
    live.rule_versions = {"mode-decision@2": 220}
    text = "\n".join(render_live(FIRST, AS_OF, live, [_ic("rsi_d1", "scalp", 1, False, "keep")]))
    assert "창 18일 중 원장이 있는 날 7일" in text and "20개 이상인 날 3일" in text
    assert "`mode-decision@2` 220" in text
    rows = [ln for ln in text.splitlines() if ln.startswith("| ") and "항목" not in ln]
    assert rows[0].startswith("| **rsi_h1** | 단타 | 1일 | 2 |")  # 1차가 먼저
    assert rows[0].endswith("| 보류 | +0.100 (rsi_d1) |")  # 1시간봉 RSI 는 일봉 대리와 나란히
    assert rows[1].endswith("| — |")  # 과거 검산에 같은 칸이 없으면 비운다


def test_empty_ledger_line() -> None:
    live = LiveOutput(None, Coverage(0, 0, 0, float("nan")))
    text = "\n".join(render_live(FIRST, AS_OF, live, []))
    assert "원장 없음" in text and "nan" not in text
