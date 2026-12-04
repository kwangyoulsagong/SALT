"""규칙 항목별 IC 백테스트 — 사전등록 rule-ic@1 을 그대로 실행한다(FC-REQ-008 FR-6 · FR-7).

한 번 읽고(일봉 · 공포탐욕 · 대형 체결 · 펀딩 · 테이커) 패널로 맞춘 뒤, 신호 × 라벨마다 **날짜별 IC 를 한 번** 계산하고
국면(BTC 200일선 위 · 아래)은 날짜 마스크만 바꿔 요약한다.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import UTC, date, datetime

import numpy as np
from numpy.typing import NDArray

from salt_forecast.domain.asof_series import VintagedSeries
from salt_forecast.domain.flow import net_ratio
from salt_forecast.domain.ic import (
    MIN_CROSS_SECTION,
    IcResult,
    block_bootstrap_spearman,
    block_length,
    cross_sectional_ic,
    summarize_cross_section,
    verdict,
)
from salt_forecast.domain.labels import class_ratio, ewma_sigma, triple_barrier
from salt_forecast.domain.panel import (
    Mat,
    Panel,
    age_days,
    align_points,
    build_panel,
    forward_log_return,
    lag,
    rolling_sum,
    window_mean,
)
from salt_forecast.domain.rule_items import MODES, contributions
from salt_forecast.domain.rule_live import BACKTEST_ITEM, LiveOutput
from salt_forecast.domain.series import DAY, OhlcvSeries

MIN_AGE_DAYS = 60
BTC = "KRW-BTC"
REGIMES = ("all", "btc_above_200d", "btc_below_200d")
# 도전자의 기대 부호 — 사전등록 [exploratory] 주석. 펀딩 쏠림은 역방향
CHALLENGER_SIGN = {"funding_7d": -1}


@dataclass(frozen=True, slots=True)
class Primary:
    item: str
    mode: str
    horizon_days: int
    expected_sign: int = 1


@dataclass(frozen=True, slots=True)
class Protocol:
    primaries: tuple[Primary, ...]
    horizons: tuple[int, ...]
    label_kinds: tuple[str, ...]
    min_dates: int


@dataclass(slots=True)
class RunOutput:
    window: tuple[date, date]
    results: dict[str, list[IcResult]] = field(default_factory=dict[str, list[IcResult]])  # regime → 결과
    barrier_ratio: dict[int, tuple[float, float, float]] = field(default_factory=dict[int, tuple[float, float, float]])
    universe_mean: float = float("nan")
    whale_symbols: int = 0


def _matrix(panel: Panel, per_symbol: Mapping[str, NDArray[np.float64]]) -> Mat:
    out = np.full(panel.shape, np.nan)
    for sym, col in per_symbol.items():
        if sym in panel.symbols:
            out[:, panel.column(sym)] = col
    return out


def _base(symbol: str) -> str:
    return symbol.removeprefix("KRW-")


def build_signals(
    panel: Panel, series: Mapping[str, VintagedSeries]
) -> tuple[dict[str, dict[str, Mat]], NDArray[np.float64], int]:
    """(신호 이름 → 모드 → 행렬, 공포탐욕 격자, 대형 체결 종목 수). 모드 'any' 는 모드와 무관한 도전자."""
    d = panel.dates
    fg_s = series.get("fear_greed")
    fg = align_points(fg_s.available, fg_s.value, d, 2 * DAY) if fg_s else np.full(d.size, np.nan)

    def per_base(prefix: str, fn: str, window: int, max_age: int = 2 * DAY) -> Mat:
        cols: dict[str, NDArray[np.float64]] = {}
        for sym in panel.symbols:
            s = series.get(f"{prefix}:{_base(sym)}")
            if s is None:
                continue
            if fn == "mean":
                cols[sym] = window_mean(s.available, s.value, d, window)
            else:
                cols[sym] = align_points(s.available, s.value, d, max_age)
        return _matrix(panel, cols)

    wb = per_base("whale_buy_usd", "last", 0, DAY)
    ws = per_base("whale_sell_usd", "last", 0, DAY)
    whale_symbols = int(np.any(~np.isnan(wb), axis=0).sum())
    c = contributions(panel, fg, wb, ws)

    signals: dict[str, dict[str, Mat]] = {k: {m: v[m] for m in MODES} for k, v in c.by_item.items()}
    rule_only = [k for k in c.by_item if k != "whale_flow"]
    signals["total_score"] = {
        m: np.clip(50.0 + np.sum([c.by_item[k][m] for k in rule_only], axis=0), 0.0, 100.0) for m in MODES
    }
    signals["total_score_whale"] = {m: c.total(m) for m in MODES}

    with np.errstate(divide="ignore", invalid="ignore"):
        mom = np.log(lag(panel.close, 1) / lag(panel.close, 28))
    b7, s7 = rolling_sum(wb, 7), rolling_sum(ws, 7)
    whale_net = np.vectorize(net_ratio, otypes=[np.float64])(b7, s7)
    signals["mom_28d"] = {"any": mom}
    signals["funding_7d"] = {"any": per_base("funding", "mean", 7 * DAY)}
    signals["taker_buy_ratio_7d"] = {"any": per_base("taker_buy_ratio", "mean", 7 * DAY)}
    signals["whale_net_7d"] = {"any": whale_net}
    return signals, fg, whale_symbols


def btc_regime(panel: Panel) -> dict[str, NDArray[np.bool_]]:
    all_ = np.ones(panel.dates.size, dtype=bool)
    if BTC not in panel.symbols:
        return {"all": all_}
    close = panel.close[:, [panel.column(BTC)]]
    ma = rolling_sum(close, 200)[:, 0] / 200.0
    c = close[:, 0]
    return {"all": all_, "btc_above_200d": c > ma, "btc_below_200d": c < ma}


def run(
    ohlcv: Mapping[str, OhlcvSeries],
    series: Mapping[str, VintagedSeries],
    protocol: Protocol,
    start: datetime,
    as_of: datetime,
) -> RunOutput:
    t_end = int(as_of.timestamp())
    panel = build_panel({s: o.as_of(t_end) for s, o in ohlcv.items()}, int(start.timestamp()), t_end)
    signals, fg, whale_symbols = build_signals(panel, series)
    universe = (age_days(panel) >= MIN_AGE_DAYS) & ~np.isnan(panel.close)
    regimes = btc_regime(panel)
    sigma = ewma_sigma(panel)
    primary_keys = {(p.item, p.mode, p.horizon_days) for p in protocol.primaries}
    signs = {(p.item, p.mode, p.horizon_days): p.expected_sign for p in protocol.primaries}

    out = RunOutput(
        window=(_day(panel.dates[0]), _day(panel.dates[-1])),
        universe_mean=float(universe.sum(axis=1)[universe.sum(axis=1) > 0].mean()),
        whale_symbols=whale_symbols,
    )
    for r in REGIMES:
        out.results[r] = []
    for h in protocol.horizons:
        fixed = forward_log_return(panel, h)
        bar = triple_barrier(panel, h, sigma)
        out.barrier_ratio[h] = class_ratio(np.where(universe, bar.label, np.nan))
        labels = {"fixed": fixed, "barrier": bar.label}
        for kind in protocol.label_kinds:
            y = labels[kind]
            for item, by_mode in signals.items():
                for mode, sig in by_mode.items():
                    daily = cross_sectional_ic(sig, y, universe)
                    obs = np.sum(universe & ~np.isnan(sig) & ~np.isnan(y), axis=1).astype(np.float64)
                    m = "any" if mode == "any" else mode
                    key = (item, m, h)
                    for r, mask in regimes.items():
                        res = summarize_cross_section(
                            item,
                            m,
                            h,
                            kind,
                            np.where(mask, daily, np.nan),
                            obs,
                            primary=kind == "fixed" and r == "all" and key in primary_keys,
                            expected_sign=signs.get(key, CHALLENGER_SIGN.get(item, 1)),
                        )
                        out.results[r].append(res)
            # 공포탐욕 — 시장 공통 값이라 시계열 IC(값 vs 동일가중 시장 지평 수익률)
            market = _row_mean(np.where(universe, y, np.nan)) if kind == "fixed" else None
            if market is not None:
                for r, mask in regimes.items():
                    x = np.where(mask, fg, np.nan)
                    ic, lo, hi, n = block_bootstrap_spearman(x, market, max(60, block_length(h)))
                    key = ("fear_greed", "market", h)
                    sign = signs.get(key, -1)
                    out.results[r].append(
                        IcResult(
                            "fear_greed",
                            "market",
                            h,
                            kind,
                            "time_series",
                            n,
                            1.0,
                            ic,
                            lo,
                            hi,
                            float("nan"),
                            verdict(n, lo, hi, sign, protocol.min_dates),
                            r == "all" and key in primary_keys,
                        )
                    )
    return out


def _row_mean(m: Mat) -> NDArray[np.float64]:
    """행 평균, 값이 없는 행은 NaN(경고 없이 — 상장 전 날짜는 정상이다)."""
    n = np.sum(~np.isnan(m), axis=1)
    total = np.nansum(m, axis=1)
    return np.where(n > 0, total / np.maximum(n, 1), np.nan)


def _day(epoch: int) -> date:
    return datetime.fromtimestamp(int(epoch), tz=UTC).date()


_VERDICT_KO = {"keep": "유지", "reverse": "반대", "zero_weight": "가중 0", "insufficient": "보류"}


def _fmt(x: float, pct: bool = False) -> str:
    if x != x:
        return "—"
    return f"{x:+.3f}" if not pct else f"{x * 100:.0f}%"


def render_report(key: str, git_sha: str, as_of: datetime, out: RunOutput, live: list[str] | None = None) -> str:
    """리포트 — 1차 검정 판정표가 먼저, 탐색은 뒤. 선별 없이 전부 싣는다. 라이브 원장 절은 따로(FC-REQ-061)."""
    lines = [
        f"# 규칙 항목별 IC — {key} ({as_of.date().isoformat()})",
        "",
        f"- 사전등록: `salt-forecast/preregistration/2026-09-27-rule-ic.toml` · 실행 커밋 `{git_sha}`",
        f"- 창: {out.window[0]} ~ {out.window[1]} (as_of 매일) · 날짜당 평균 종목 {out.universe_mean:.0f}"
        f" · 대형 체결 종목 {out.whale_symbols}",
        "- 표본 선택: 지금 업비트 원화 마켓에 있는 종목(상장폐지 종목 없음 — **생존 편향**, IC 는 위로 치우칠 수 있다)",
        "- IC = 날짜별 종목 간 스피어만의 평균. CI = 날짜 이동 블록 부트스트랩 95%. t 는 겹침 무시 참고값",
        "",
        "## 1차 검정 (판정)",
        "",
        "| 항목 | 모드 | 지평 | 날짜 | IC | 95% CI | 판정 |",
        "|---|---|---|---|---|---|---|",
    ]
    rows = out.results["all"]
    for r in (x for x in rows if x.primary):
        lines.append(
            f"| {r.item} | {r.mode} | {r.horizon_days}일 | {r.n_dates} | {_fmt(r.ic_mean)} |"
            f" [{_fmt(r.ci_low)}, {_fmt(r.ci_high)}] | **{_VERDICT_KO[r.verdict]}** |"
        )
    lines += ["", "## 삼중 장벽 클래스 비율 (+1 / 0 / −1)", ""]
    for h, (u, z, dn) in out.barrier_ratio.items():
        flag = "" if all(0.2 <= v <= 0.6 for v in (u, z, dn)) else " — 20~60% 밖(장벽 재설정 검토)"
        lines.append(f"- {h}일: {_fmt(u, True)} / {_fmt(z, True)} / {_fmt(dn, True)}{flag}")
    for regime in REGIMES:
        lines += [
            "",
            f"## 탐색 — 국면 `{regime}`",
            "",
            "| 항목 | 모드 | 지평 | 라벨 | 날짜 | 종목 | IC | 95% CI | t | 판정(참고) |",
            "|---|---|---|---|---|---|---|---|---|---|",
        ]
        for r in out.results[regime]:
            lines.append(
                f"| {r.item} | {r.mode} | {r.horizon_days} | {r.label_kind} | {r.n_dates} | {r.mean_obs:.0f} |"
                f" {_fmt(r.ic_mean)} | [{_fmt(r.ci_low)}, {_fmt(r.ci_high)}] | {_fmt(r.t_naive)} |"
                f" {_VERDICT_KO[r.verdict]} |"
            )
    if live is not None:
        lines += ["", *live]
    return "\n".join(lines) + "\n"


_MODE_KO = {"scalp": "단타", "long_term": "장기"}


def render_live(first_look: date, as_of: datetime, live: LiveOutput | None, backtest: list[IcResult]) -> list[str]:
    """라이브 원장 절 — 과거 검산과 같은 규칙 · 같은 판정. 첫 확인일 전이면 계산하지 않았다고만 적는다(엿보기 금지)."""
    lines = ["## 라이브 원장 (사전등록 [live] · FC-REQ-061)", ""]
    if live is None:
        return [*lines, f"- 첫 확인일 {first_look} 전 — 계산하지 않음"]
    c = live.coverage
    versions = " · ".join(f"`{v}` {n}" for v, n in sorted(live.rule_versions.items())) or "없음"
    span = f"{live.window[0]} ~ {live.window[1]}" if live.window else "원장 없음"
    lines += [
        f"- 표본: 서버 판단 원장(코인 · 라이브) {span} · 원장이 매긴 규칙 {versions}",
        "- 기여는 원장의 원재료(1시간봉 RSI · 대형 체결 매수 · 매도 합 · 서버 심리 점수)에 과거 검산과 같은"
        " `mode-decision@1` 표를 다시 적용했다. 원장의 점수 기여는 지금 규칙이라 쓰지 않는다",
        "- 라벨: 결정 시각 1시간봉 종가 → 결정 + h일 1시간봉 종가 로그수익률. 아직 h일이 안 지난 줄은 빠진다",
        f"- 빈 날: 창 {c.days}일 중 원장이 있는 날 {c.with_rows}일 · 단타 종목 {MIN_CROSS_SECTION}개 이상인 날"
        f" {c.enough}일(그 아래는 종목 간 IC 를 내지 않는다) · 원장이 있는 날 단타 종목 평균"
        f" {c.symbols_mean:.0f}"
        if c.symbols_mean == c.symbols_mean
        else f"- 빈 날: 창 {c.days}일 · 원장 없음",
        "- 표본 선택: 서버가 판단을 낸 종목만(고정 유니버스 · 관심 · 보유) — 업비트 원화 마켓 전체가 아니다",
        "- 그날 모든 종목의 기여가 같으면(심리가 전부 문턱 사이 · 대형 체결이 전부 매도 우세) 순위가 없어 빠진다",
        "",
        "| 항목 | 모드 | 지평 | 날짜 | 날짜당 종목 | IC | 95% CI | 판정 | 과거 검산 IC |",
        "|---|---|---|---|---|---|---|---|---|",
    ]
    bt = {(r.item, r.mode, r.horizon_days): r for r in backtest if r.label_kind == "fixed"}
    for r in sorted(live.results, key=lambda x: (not x.primary, x.item, x.mode, x.horizon_days)):
        b = bt.get((BACKTEST_ITEM[r.item], r.mode, r.horizon_days))
        ref = f"{_fmt(b.ic_mean)} ({BACKTEST_ITEM[r.item]})" if b else "—"
        obs = f"{r.mean_obs:.0f}" if r.mean_obs == r.mean_obs else "—"
        name = f"**{r.item}**" if r.primary else r.item
        lines.append(
            f"| {name} | {_MODE_KO[r.mode]} | {r.horizon_days}일 | {r.n_dates} | {obs} | {_fmt(r.ic_mean)} |"
            f" [{_fmt(r.ci_low)}, {_fmt(r.ci_high)}] | {_VERDICT_KO[r.verdict]} | {ref} |"
        )
    lines += ["", "- 굵은 항목이 1차 검정(단타 1일 · 장기 30일). 판정 문턱은 과거 검산과 같은 유효 날짜 수다"]
    return lines
