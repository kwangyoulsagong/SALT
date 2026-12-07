"""업비트 거래 유의 · 주의 라이브 통계 실행 · 리포트(FC-REQ-062 · 사전등록 market-warning@1 [live]).

통계는 기록만 한다(등록 `use`) — 규칙 반영은 새 등록으로. 투자유의 종목에 판정을 내지 않는 정책은 이 결과와 무관하다.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from datetime import UTC, datetime
from itertools import pairwise

from salt_forecast.domain import market_warning as mw
from salt_forecast.domain.series import CloseSeries

LABEL = {
    mw.WARNING: "투자유의",
    "PRICE_FLUCTUATIONS": "주의 · 가격 급등락",
    "TRADING_VOLUME_SOARING": "주의 · 거래량 급등",
    "DEPOSIT_AMOUNT_SOARING": "주의 · 입금량 급등",
    "GLOBAL_PRICE_DIFFERENCES": "주의 · 가격 차이",
    "CONCENTRATION_OF_SMALL_ACCOUNTS": "주의 · 소수 계정 집중",
}


@dataclass(slots=True)
class RunOutput:
    looked: bool  # first_look 전이면 False — 아무것도 계산하지 않는다
    snapshots: int = 0  # 스냅샷 회차(받은 시각 수)
    window: tuple[datetime, datetime] | None = None
    gaps: int = 0  # 앞 회차와 MAX_GAP 넘게 떨어진 회차
    last_bar: datetime | None = None  # as_of 까지 들어온 일봉의 마지막 마감 — 늦으면 "안 닫힘"이 는다
    counts: dict[str, mw.OnsetCount] = field(default_factory=dict[str, mw.OnsetCount])
    stats: list[mw.Stat] = field(default_factory=list[mw.Stat])

    @property
    def events(self) -> int:
        return sum(c.onsets for c in self.counts.values())


def _dt(epoch: int) -> datetime:
    return datetime.fromtimestamp(epoch, UTC)


def run(snaps: Sequence[mw.Snapshot], closes: Mapping[str, CloseSeries], as_of: datetime) -> RunOutput:
    if not mw.first_look_passed(as_of):
        return RunOutput(looked=False)
    t = int(as_of.timestamp())
    known = [s for s in snaps if s.fetched_at <= t]
    times = sorted({s.fetched_at for s in known})
    out = RunOutput(looked=True, snapshots=len(times))
    if not times:
        return out
    out.window = (_dt(times[0]), _dt(times[-1]))
    out.gaps = sum(1 for a, b in pairwise(times) if b - a > mw.MAX_GAP)
    grid = mw.bar_grid({sym: c.as_of(t) for sym, c in closes.items()})
    out.last_bar = _dt(int(grid[-1])) if grid.size else None
    onsets, out.counts = mw.detect_onsets(known)
    out.stats = mw.stats(onsets, closes, t)
    return out


# ── 리포트 ─────────────────────────────────────────────────────────────────


def _pct(x: float) -> str:
    return "—" if x != x else f"{x * 100:+.2f}%"


def _utc(d: datetime) -> str:
    return d.astimezone(UTC).strftime("%Y-%m-%d %H:%M UTC")


def render_report(key: str, sha: str, as_of: datetime, out: RunOutput) -> str:
    lines = [
        f"# 업비트 거래 유의 · 주의 라이브 통계 — `{key}` ({as_of.astimezone(UTC).date().isoformat()})",
        "",
        f"- 사전등록: `salt-forecast/preregistration/2026-09-30-market-warning.toml` · 실행 코드 `{sha}`",
        "- 질문: 표시가 켜진 뒤 1 · 7일 초과 로그수익(업비트 원화 동일가중 대비)이 음인가",
        f"- 지표: 사건 평균 · 날짜 블록 부트스트랩(블록 {mw.BOOT_BLOCK_DAYS}일 · {mw.N_BOOT}회 · seed {mw.SEED}) "
        f"95% CI. 사건 < {mw.MIN_EVENTS} 이면 판정 보류. **통계는 기록만 한다 — 규칙 반영은 새 등록으로**",
        "",
    ]
    if not out.looked:
        lines += [f"첫 확인일({mw.FIRST_LOOK}) 전이다 — 등록이 엿보기를 막아 계산하지 않았다.", ""]
        return "\n".join(lines)
    if out.window is None:
        lines += ["스냅샷이 없다 — `ingest_market --only upbit_warning` 이 돌았는지 본다.", ""]
        return "\n".join(lines)
    held = [s for s in out.stats if s.held]
    neg = [s for s in out.stats if s.negative]
    head = "판정 보류(전 칸 사건 부족)" if len(held) == len(out.stats) else f"음(CI 상한 < 0) {len(neg)}칸"
    lines += [
        f"- 표본: 스냅샷 {out.snapshots}회 · {_utc(out.window[0])} ~ {_utc(out.window[1])} · "
        f"앞 회차와 {mw.MAX_GAP // 3600}시간 넘게 떨어진 회차 {out.gaps}",
        f"- 업비트 원화 일봉 마지막 마감: {_utc(out.last_bar) if out.last_bar else '없음'} — "
        "끝 봉이 이보다 뒤면 안 닫힘으로 센다",
        f"- 켜짐 사건 {out.events}건(구멍 뒤 켜짐 · 7일 안 재켜짐은 뺐다 — 아래 표)",
        "",
        f"## 결과 — **{head}**",
        "",
        "| 표시 | 지평 | 사건 | 날 | 평균 초과 | 95% CI | 음인가 | 안 닫힘 | 봉 없음 |",
        "|---|---|---|---|---|---|---|---|---|",
    ]
    for s in out.stats:
        if s.held:
            verdict = f"보류 — 사건 {s.events} < {mw.MIN_EVENTS}"
            mean = ci = "—"
        else:
            verdict = "예" if s.negative else "아니오"
            mean, ci = _pct(s.mean), f"[{_pct(s.lo)}, {_pct(s.hi)}]"
        lines.append(
            f"| {LABEL[s.kind]} | {s.horizon}일 | {s.events} | {s.days} | {mean} | {ci} | {verdict} | "
            f"{s.open_events} | {s.missing_bars} |"
        )
    lines += [
        "",
        "## 사건 고르기",
        "",
        "| 표시 | 켜짐 사건 | 구멍 뒤 켜짐(뺌) | 7일 안 재켜짐(뺌) |",
        "|---|---|---|---|",
    ]
    for kind in mw.KINDS:
        c = out.counts[kind]
        lines.append(f"| {LABEL[kind]} | {c.onsets} | {c.after_gap} | {c.cooldown} |")
    lines += [
        "",
        "## 알아둘 것",
        "",
        "- 원천(업비트 `market_event`)은 지금 상태만 준다 — 표본은 쌓아 둔 스냅샷뿐이고 과거를 새로 만들지 않는다",
        "- 스냅샷이 11-16 부터만 있다 — `forecast` 의 `job_run` · 사전등록 기록도 모두 그날부터라 09-30 ~ 11-15 회차는 "
        "DB 에 없다. 첫 회차에 이미 켜져 있던 표시는 켜진 때를 몰라 사건이 아니다",
        f"- 전날 = 직전 스냅샷({mw.MAX_GAP // 3600}시간 안). 진입 = 켜짐을 본 뒤 마감한 첫 일봉 종가. "
        "동일가중 = 진입 · 끝 봉이 다 있는 원화 종목의 매수 보유 평균",
        "- 봉 없음 = 진입 뒤 거래가 끊긴 종목(유의 → 거래 종료가 흔하다). 지어내지 않고 빼서 세므로 평균은 "
        "살아남은 종목 쪽으로 기운다",
        "- 투자유의 종목에 판정을 내지 않는 정책은 이 결과와 무관하다",
        f"- 재현: `uv run python -m salt_forecast.jobs.market_warning --as-of {as_of.astimezone(UTC).isoformat()}`",
        "",
    ]
    return "\n".join(lines)
