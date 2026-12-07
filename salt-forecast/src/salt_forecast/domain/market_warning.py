"""업비트 거래 유의 · 주의 라이브 통계 — 사전등록 market-warning@1 [live] 을 그대로 잰다(FC-REQ-062).

등록 문장:
- 사건: 종목 · 표시 종류별 켜짐(전날 꺼짐 → 오늘 켜짐). 같은 종목 · 종류의 재켜짐은 꺼진 뒤 7일 지나야 새 사건
- 값: 켜진 뒤 1 · 7일 초과 로그수익(업비트 원화 동일가중 대비)
- 지표: 사건 평균 · 날짜 블록 부트스트랩(블록 7일 · 2000회 · seed 20260930) 95% CI. 사건 < 30 이면 판정 보류

등록이 정하지 않은 것 — 결과를 보기 전에 여기서 정한다:
- "전날" = **직전 스냅샷**(`MAX_GAP` 안). 스냅샷 시각이 날마다 달라(KST 08~10시) 날짜로 묶으면 같은 날에 두 번 ·
  빈 날이 생긴다. 직전 스냅샷이 `MAX_GAP` 보다 멀면 언제 켜졌는지 모른다 — 사건에서 빼고 센다
- 직전 스냅샷에 그 종목이 없으면(새 상장) 꺼짐을 본 적이 없다 — 사건이 아니다
- 진입 = 켜짐을 처음 본 스냅샷 시각 **뒤에** 마감한 첫 일봉 종가. 끝 = 진입 + h일 일봉 종가.
  그 봉이 없으면(거래 종료 등) 지어내지 않고 센다
- 동일가중 = 진입 · 끝 봉이 둘 다 있는 원화 종목의 단순 총수익 평균(매수 보유)의 로그. 그 종목 자신도 들어간다
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime

import numpy as np
from numpy.typing import NDArray

from salt_forecast.domain.series import DAY, CloseSeries

FIRST_LOOK = date(2026, 11, 25)
COOLDOWN_DAYS = 7
HORIZONS = (1, 7)
MIN_EVENTS = 30
BOOT_BLOCK_DAYS = 7
N_BOOT = 2000
SEED = 20260930
MAX_GAP = 36 * 3600  # 직전 스냅샷이 이보다 멀면 "전날"이 아니다
WARNING = "WARNING"  # 투자유의(market_event.warning) — 주의 5종과 같은 줄에 둔다
CAUTIONS = (
    "PRICE_FLUCTUATIONS",
    "TRADING_VOLUME_SOARING",
    "DEPOSIT_AMOUNT_SOARING",
    "GLOBAL_PRICE_DIFFERENCES",
    "CONCENTRATION_OF_SMALL_ACCOUNTS",
)
KINDS = (WARNING, *CAUTIONS)

type Vec = NDArray[np.float64]


@dataclass(frozen=True, slots=True)
class Snapshot:
    """한 번 받은 스냅샷의 한 종목. fetched_at 은 UTC epoch 초(= 알게 된 시각)."""

    symbol: str
    fetched_at: int
    warning: bool
    cautions: tuple[str, ...]

    def on(self, kind: str) -> bool:
        return self.warning if kind == WARNING else kind in self.cautions


@dataclass(frozen=True, slots=True)
class Onset:
    symbol: str
    kind: str
    seen_at: int  # 켜짐을 처음 본 스냅샷 시각


@dataclass(frozen=True, slots=True)
class OnsetCount:
    """사건을 고른 뒤 남는 수 — 뺀 것을 숨기지 않는다."""

    onsets: int
    after_gap: int  # 직전 스냅샷이 MAX_GAP 넘게 앞이라 뺀 켜짐
    cooldown: int  # 꺼진 뒤 7일 안의 재켜짐


@dataclass(frozen=True, slots=True)
class Stat:
    kind: str
    horizon: int
    events: int  # 초과수익이 닫힌 사건
    days: int  # 그 사건들의 진입 일봉 수 — 부트스트랩 블록이 뽑는 단위
    open_events: int  # 진입 + h일이 아직 안 지남
    missing_bars: int  # 진입 · 끝 봉이 없음(거래 종료 · 신규 등)
    mean: float  # 사건 < MIN_EVENTS 면 NaN(값 대신 수와 이유)
    lo: float
    hi: float

    @property
    def held(self) -> bool:
        return self.events < MIN_EVENTS

    @property
    def negative(self) -> bool:
        """등록 질문 "음인가" — 95% CI 상한 < 0."""
        return not self.held and self.hi < 0


def detect_onsets(snaps: Sequence[Snapshot]) -> tuple[list[Onset], dict[str, OnsetCount]]:
    """스냅샷 → 종류별 켜짐 사건. 스냅샷은 순서와 무관하게 받는다."""
    times = sorted({s.fetched_at for s in snaps})
    prev_time = {t: (times[i - 1] if i else None) for i, t in enumerate(times)}
    by_symbol: dict[str, list[Snapshot]] = {}
    for s in snaps:
        by_symbol.setdefault(s.symbol, []).append(s)
    onsets: list[Onset] = []
    counts: dict[str, list[int]] = {k: [0, 0, 0] for k in KINDS}
    for sym in sorted(by_symbol):
        seq = sorted(by_symbol[sym], key=lambda s: s.fetched_at)
        for kind in KINDS:
            off_since: int | None = None  # 켜진 뒤 처음 꺼짐을 본 시각
            for i, s in enumerate(seq):
                if not s.on(kind):
                    if i and seq[i - 1].on(kind):
                        off_since = s.fetched_at
                    continue
                before = seq[i - 1] if i else None
                if before is None or before.fetched_at != prev_time[s.fetched_at] or before.on(kind):
                    continue  # 직전 스냅샷에 이 종목이 없었거나(꺼짐을 못 봄) 이미 켜져 있었다
                if s.fetched_at - before.fetched_at > MAX_GAP:
                    counts[kind][1] += 1
                    continue
                if off_since is not None and s.fetched_at - off_since < COOLDOWN_DAYS * DAY:
                    counts[kind][2] += 1
                    continue
                counts[kind][0] += 1
                onsets.append(Onset(sym, kind, s.fetched_at))
    return onsets, {k: OnsetCount(*v) for k, v in counts.items()}


def _close_at(series: CloseSeries, t: int) -> float:
    i = int(np.searchsorted(series.available_at, t))
    if i < series.available_at.size and int(series.available_at[i]) == t:
        return float(series.close[i])
    return float("nan")


def bar_grid(closes: Mapping[str, CloseSeries]) -> NDArray[np.int64]:
    """원화 종목 전체의 일봉 마감 시각(오름차순, 중복 없음). 이 격자에 없는 시각은 아직 안 들어온 봉이다."""
    if not closes:
        return np.empty(0, dtype=np.int64)
    return np.unique(np.concatenate([c.available_at for c in closes.values()]))


def entry_bar(grid: NDArray[np.int64], seen_at: int) -> int | None:
    """켜짐을 본 시각 뒤에 마감한 첫 일봉 시각(시장 전체 격자 기준)."""
    i = int(np.searchsorted(grid, seen_at, side="right"))
    return int(grid[i]) if i < grid.size else None


def excess_return(closes: Mapping[str, CloseSeries], symbol: str, start: int, horizon: int) -> float:
    """start 봉 → start + h일 봉, 동일가중 대비 초과 로그수익. 봉이 없으면 NaN."""
    end = start + horizon * DAY
    gross: list[float] = []
    own = float("nan")
    for sym, s in closes.items():
        a, b = _close_at(s, start), _close_at(s, end)
        if a != a or b != b or a <= 0 or b <= 0:
            continue
        gross.append(b / a)
        if sym == symbol:
            own = float(np.log(b / a))
    if own != own:
        return float("nan")
    return own - float(np.log(np.mean(gross)))


def date_block_ci(days: NDArray[np.int64], values: Vec) -> tuple[float, float]:
    """사건 평균의 95% CI — 사건 날짜(진입 일봉의 일 번호)의 연속 7일 블록을 복원 추출해 원래 날 수까지 잇는다.

    같은 날 사건은 한 덩어리로 뽑힌다(같은 시장 하루를 나눠 가진 사건은 독립이 아니다). 뽑힌 날의 사건 합 ÷ 사건 수.
    """
    if values.size < 2:
        return (float("nan"), float("nan"))
    d0 = int(days.min())
    span = int(days.max()) - d0 + 1
    sums = np.bincount(days - d0, weights=values, minlength=span)
    cnts = np.bincount(days - d0, minlength=span).astype(np.float64)
    b = min(BOOT_BLOCK_DAYS, span)
    k = int(np.ceil(span / b))
    rng = np.random.default_rng(SEED)
    starts = rng.integers(0, span - b + 1, size=(N_BOOT, k))
    idx = (starts[:, :, None] + np.arange(b)[None, None, :]).reshape(N_BOOT, -1)[:, :span]
    n = cnts[idx].sum(axis=1)
    means = np.where(n > 0, sums[idx].sum(axis=1) / np.where(n > 0, n, 1.0), np.nan)
    lo, hi = np.nanquantile(means, [0.025, 0.975])
    return (float(lo), float(hi))


def stats(onsets: Sequence[Onset], closes: Mapping[str, CloseSeries], as_of: int) -> list[Stat]:
    """종류 × 지평마다 한 줄. closes 는 as_of 까지 알 수 있던 봉만 받는다(여기서도 한 번 더 자른다)."""
    known = {s: c.as_of(as_of) for s, c in closes.items()}
    grid = bar_grid(known)
    last = int(grid[-1]) if grid.size else None
    out: list[Stat] = []
    for kind in KINDS:
        mine = [o for o in onsets if o.kind == kind and o.seen_at <= as_of]
        for h in HORIZONS:
            days: list[int] = []
            vals: list[float] = []
            open_n = missing = 0
            for o in mine:
                start = entry_bar(grid, o.seen_at)
                if start is None or last is None or start + h * DAY > last:
                    open_n += 1  # 끝 봉이 시장 어디에도 아직 없다 — 지평이 안 지났거나 수집이 늦다
                    continue
                x = excess_return(known, o.symbol, start, h)
                if x != x:
                    missing += 1  # 시장엔 그 봉이 있는데 이 종목만 없다 — 거래 종료 · 정지
                    continue
                days.append(start // DAY)  # 진입 봉이 같은 사건은 같은 수익 구간 — 한 날
                vals.append(x)
            v = np.asarray(vals, dtype=np.float64)
            n_days = len(set(days))
            if v.size < MIN_EVENTS:
                nan = float("nan")
                out.append(Stat(kind, h, int(v.size), n_days, open_n, missing, nan, nan, nan))
                continue
            lo, hi = date_block_ci(np.asarray(days, dtype=np.int64), v)
            out.append(Stat(kind, h, int(v.size), n_days, open_n, missing, float(v.mean()), lo, hi))
    return out


def first_look_passed(as_of: datetime) -> bool:
    """등록 [live] first_look 전이면 계산하지 않는다(엿보기 금지)."""
    return as_of.astimezone(UTC).date() >= FIRST_LOOK
