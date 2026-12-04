"""규칙 IC 라이브 — 서버 판단 원장을 표본으로 잰다(FC-REQ-061 · 사전등록 rule-ic@1 [live]).

과거 이력으로 못 만든 재료 셋(단타 1시간봉 RSI · 업비트 대형 체결 원문 · 서버가 계산한 심리)을
원장이 날마다 남긴다. 원장의 **기여(points)는 쓰지 않는다** — 원장은 지금 규칙(`mode-decision@2`)으로
매겼고, 거기선 대형 체결 · 장기 심리 가중이 0 이라 늘 상수다. 원장의 **원재료 값**에 사전등록이 잰 규칙
버전(`mode-decision@1`)을 다시 적용해 과거 검산과 같은 규칙으로 비교한다. 점수표는 `rule_items` 한 벌.

라벨은 결정 시각(`decided_at`)의 1시간봉 종가 → 결정 + h일의 1시간봉 종가 로그수익률이다.
결정 + h일이 as_of 뒤면 라벨이 없다.
빈 날은 채우지 않는다 — 원장이 없거나 종목이 모자란 날을 세어 리포트에 적는다.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field, replace
from datetime import UTC, date, datetime

import numpy as np
from numpy.typing import NDArray

from salt_forecast.domain.ic import (
    MIN_CROSS_SECTION,
    IcResult,
    cross_sectional_ic,
    summarize_cross_section,
    verdict,
)
from salt_forecast.domain.panel import Mat
from salt_forecast.domain.rule_items import RULE_VERSION, Mode, rsi_points, sentiment_points, whale_points
from salt_forecast.domain.series import DAY, CloseSeries

HOUR = 3600
# 결정 시각 · 결정 + h 시각에서 이만큼 안에 마감한 봉만 쓴다 — 멈춘 종목의 묵은 종가로 0 수익률을 만들지 않는다
MAX_BAR_AGE = 2 * HOUR
# 사전등록 [live] 항목 × 그 항목이 1차 검정에 있는 모드의 지평(단타 1일 · 장기 30일). RSI 1시간봉은 단타 재료다
LIVE_PRIMARIES: tuple[tuple[str, Mode, int], ...] = (
    ("rsi_h1", "scalp", 1),
    ("whale_flow", "scalp", 1),
    ("whale_flow", "long_term", 30),
    ("sentiment", "scalp", 1),
    ("sentiment", "long_term", 30),
)
LIVE_HORIZONS = (1, 7, 30)
# 라이브 항목 → 같은 규칙을 과거 이력으로 잰 백테스트 항목(1시간봉 RSI 는 일봉 대리)
BACKTEST_ITEM = {"rsi_h1": "rsi_d1", "whale_flow": "whale_flow", "sentiment": "sentiment"}


@dataclass(frozen=True, slots=True)
class LedgerRow:
    """원장 한 줄의 원재료. 재료가 없으면 NaN(0 과 다르다)."""

    symbol: str  # 업비트 마켓 코드(KRW-BTC)
    mode: Mode
    day: date
    decided_at: int  # UTC epoch 초
    rule_version: str
    rsi: float
    rsi_timeframe: str | None
    sentiment: float
    whale_buy: float
    whale_sell: float


@dataclass(frozen=True, slots=True)
class Coverage:
    """원장 창 안의 날 수 — 빈 날을 숨기지 않으려고 센다."""

    days: int  # 창의 달력 날
    with_rows: int  # 원장이 한 줄이라도 있는 날
    enough: int  # 단타 종목이 종목 간 IC 하한(20) 이상인 날
    symbols_mean: float  # 원장이 있는 날의 단타 종목 평균


@dataclass(slots=True)
class LiveOutput:
    window: tuple[date, date] | None  # 원장이 없으면 None
    coverage: Coverage
    results: list[IcResult] = field(default_factory=list[IcResult])
    rule_versions: dict[str, int] = field(default_factory=dict[str, int])  # 원장이 매긴 규칙 버전 → 줄 수


def points(rows: Sequence[LedgerRow], item: str, mode: Mode, version: str = RULE_VERSION) -> NDArray[np.float64]:
    """행마다 그 항목의 기여를 `version` 규칙으로. 모드가 다른 행 · 재료 없는 행은 NaN."""
    mine = np.asarray([r.mode == mode for r in rows], dtype=bool)
    if item == "rsi_h1":
        # 단타 원장의 RSI 는 1시간봉이다. 다른 봉 길이 값이 섞이면 같은 항목이 아니다
        v = np.asarray([r.rsi if r.rsi_timeframe == "h1" else np.nan for r in rows], dtype=np.float64)
        out = rsi_points(v[:, None], mode)[:, 0]
    elif item == "sentiment":
        out = sentiment_points(np.asarray([r.sentiment for r in rows], dtype=np.float64)[:, None], mode, version)[:, 0]
    elif item == "whale_flow":
        buy = np.asarray([r.whale_buy for r in rows], dtype=np.float64)[:, None]
        sell = np.asarray([r.whale_sell for r in rows], dtype=np.float64)[:, None]
        out = whale_points(buy, sell, version)[:, 0]
    else:
        raise ValueError(f"라이브 항목이 아니다: {item}")
    return np.where(mine, out, np.nan)


def _fresh_close(series: CloseSeries, t: int) -> float:
    """t 에 알 수 있던 마지막 1시간봉 종가. 그 봉이 t 보다 MAX_BAR_AGE 넘게 앞이면 NaN."""
    idx = int(np.searchsorted(series.available_at, t, side="right")) - 1
    if idx < 0 or t - int(series.available_at[idx]) > MAX_BAR_AGE:
        return float("nan")
    return float(series.close[idx])


def forward_return(series: CloseSeries | None, decided_at: int, horizon_days: int, as_of: int) -> float:
    """결정 시각 → 결정 + h일 로그수익률. 결정 + h일이 as_of 뒤면 NaN(아직 모른다)."""
    end = decided_at + horizon_days * DAY
    if series is None or end > as_of:
        return float("nan")
    known = series.as_of(as_of)
    a, b = _fresh_close(known, decided_at), _fresh_close(known, end)
    if a != a or b != b:
        return float("nan")
    return float(np.log(b / a))


def _calendar_days(start: date, end: date) -> int:
    return (end - start).days + 1 if end >= start else 0


def coverage(rows: Sequence[LedgerRow], start: date | None, end: date) -> Coverage:
    if start is None:
        return Coverage(0, 0, 0, float("nan"))
    per_day: dict[date, int] = {}
    for r in rows:
        if r.mode == "scalp":
            per_day[r.day] = per_day.get(r.day, 0) + 1
    with_rows = len({r.day for r in rows})
    counts = list(per_day.values())
    return Coverage(
        _calendar_days(start, end),
        with_rows,
        sum(1 for c in counts if c >= MIN_CROSS_SECTION),
        float(np.mean(counts)) if counts else float("nan"),
    )


def run_live(
    rows: Sequence[LedgerRow],
    closes: Mapping[str, CloseSeries],
    as_of: datetime,
    min_dates: int,
    version: str = RULE_VERSION,
) -> LiveOutput:
    """원장 행(이미 as_of 까지 쓰인 것만) × 1시간봉 → 항목 × 모드 × 지평 IC. 판정 규칙은 과거 검산과 같다."""
    t_end = int(as_of.timestamp())
    end_day = as_of.astimezone(UTC).date()
    rows = [r for r in rows if r.decided_at <= t_end]
    start = min((r.day for r in rows), default=None)
    out = LiveOutput(
        window=(start, max(r.day for r in rows)) if start is not None else None,
        coverage=coverage(rows, start, end_day),
    )
    for r in rows:
        out.rule_versions[r.rule_version] = out.rule_versions.get(r.rule_version, 0) + 1
    if not rows:
        return out
    days = sorted({r.day for r in rows})
    syms = sorted({r.symbol for r in rows})
    di = {d: i for i, d in enumerate(days)}
    si = {s: j for j, s in enumerate(syms)}
    primaries = {(i, m, h) for i, m, h in LIVE_PRIMARIES}
    pairs: list[tuple[str, Mode]] = list(dict.fromkeys((i, m) for i, m, _ in LIVE_PRIMARIES))
    for item, mode in pairs:
        mine = [r for r in rows if r.mode == mode]
        sig: Mat = np.full((len(days), len(syms)), np.nan)
        pts = points(mine, item, mode, version)
        for r, v in zip(mine, pts, strict=True):
            sig[di[r.day], si[r.symbol]] = v
        for h in LIVE_HORIZONS:
            y: Mat = np.full_like(sig, np.nan)
            for r in mine:
                y[di[r.day], si[r.symbol]] = forward_return(closes.get(r.symbol), r.decided_at, h, t_end)
            daily = cross_sectional_ic(sig, y)
            obs = np.sum(~np.isnan(sig) & ~np.isnan(y), axis=1).astype(np.float64)
            res = summarize_cross_section(item, mode, h, "fixed", daily, obs, primary=(item, mode, h) in primaries)
            # 판정 문턱은 사전등록 min_dates — 과거 검산과 같은 [decision]
            out.results.append(replace(res, verdict=verdict(res.n_dates, res.ci_low, res.ci_high, 1, min_dates)))
    return out
