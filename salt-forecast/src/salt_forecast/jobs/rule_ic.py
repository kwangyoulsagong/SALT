"""규칙 항목별 IC — 사전등록 파일을 등록하고, 백테스트 IC 를 계산해 forecast.rule_ic 와 리포트로 남긴다(FC-REQ-008).

첫 확인일([live].first_look)이 지나면 서버 판단 원장으로 라이브 IC 도 잰다
(source = live · 리포트 라이브 절, FC-REQ-061).

등록은 한 번이다. 같은 key 에 다른 내용이 오면 실패한다 — 결과를 보고 판정 규칙을 고치지 못하게.
"""

from __future__ import annotations

import hashlib
import json
import subprocess
import tomllib
from dataclasses import asdict
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Any

from sqlalchemy import Engine

from salt_forecast.domain.calendar import report_day
from salt_forecast.domain.ic import IcResult
from salt_forecast.domain.rule_live import LiveOutput, run_live
from salt_forecast.jobs._common import base_parser, logger, parse_as_of, run_job
from salt_forecast.scoring.rule_ic import Primary, Protocol, render_live, render_report, run
from salt_forecast.store.db import engine
from salt_forecast.store.prices import load_close_series, load_ohlcv_series
from salt_forecast.store.rule_ic import Registration, load_live_ledger, register, save_results
from salt_forecast.store.series import load_vintaged

JOB = "rule_ic"
ROOT = Path(__file__).resolve().parents[3]
DEFAULT_PREREG = ROOT / "preregistration" / "2026-09-27-rule-ic.toml"
REPORTS = ROOT / "reports"


def _protocol(spec: dict[str, Any]) -> Protocol:
    primaries = tuple(
        Primary(str(p["item"]), str(p["mode"]), int(p["horizon_days"]), int(p.get("expected_sign", 1)))
        for p in spec["primary"]
    )
    explore = spec["exploratory"]
    horizons = tuple(sorted({int(h) for h in explore["horizons_days"]} | {p.horizon_days for p in primaries}))
    kinds = tuple(str(k) for k in explore["label_kinds"])
    return Protocol(primaries, horizons, kinds, int(spec["protocol"]["min_dates"]))


def _git_sha() -> str:
    try:
        return subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True, check=True
        ).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return "unknown"


def _first_look(spec: dict[str, Any]) -> date:
    v = spec["live"]["first_look"]
    return v if isinstance(v, date) else date.fromisoformat(str(v))


def _live(eng: Engine, spec: dict[str, Any], as_of: datetime) -> LiveOutput:
    ledger = load_live_ledger(eng, as_of)
    closes = load_close_series(eng, "upbit", "1h", sorted({r.symbol for r in ledger}))
    return run_live(ledger, closes, as_of, int(spec["protocol"]["min_dates"]))


def _save(
    eng: Engine,
    key: str,
    as_of: datetime,
    source: str,
    regime: str,
    window: tuple[date, date] | None,
    results: list[IcResult],
    dry_run: bool,
) -> int:
    if dry_run or window is None:
        return len(results)
    return save_results(eng, key, as_of, source, regime, window, results)


def _fields(r: IcResult) -> dict[str, object]:
    return {
        "job": JOB, "item": r.item, "mode": r.mode, "h": r.horizon_days, "ic": round(r.ic_mean, 4),
        "ci": [round(r.ci_low, 4), round(r.ci_high, 4)], "n": r.n_dates, "verdict": r.verdict,
    }  # fmt: skip


def main(argv: list[str] | None = None) -> int:
    p = base_parser("규칙 항목별 IC 백테스트(사전등록 실행)")
    p.add_argument("--prereg", default=str(DEFAULT_PREREG), help="사전등록 TOML")
    p.add_argument("--start", default="2018-01-01", help="패널 시작(ISO)")
    p.add_argument("--no-report", action="store_true", help="리포트 파일을 쓰지 않는다")
    p.add_argument("--live-only", action="store_true", help="라이브 원장 절만 계산한다(백테스트 · 리포트 없음)")
    args = p.parse_args(argv)
    log = logger(JOB)

    def body() -> int:
        eng = engine()
        as_of = parse_as_of(args.as_of)
        raw = Path(args.prereg).read_bytes()
        spec = tomllib.loads(raw.decode())
        key = str(spec["key"])
        registered = spec["registered"]
        reg_at = (
            datetime(registered.year, registered.month, registered.day, tzinfo=UTC)
            if isinstance(registered, date)
            else parse_as_of(str(registered))
        )
        sha = _git_sha()
        if not args.dry_run:
            # TOML 날짜는 JSON 이 아니다 — 저장본은 ISO 문자열. 동일성은 원문 해시가 맡는다
            stored = json.loads(json.dumps(spec, default=str))
            new = register(eng, Registration(key, reg_at, sha, hashlib.sha256(raw).hexdigest(), stored))
            log.info("사전등록", extra={"fields": {"job": JOB, "key": key, "new": new}})

        live = _live(eng, spec, as_of) if as_of.date() >= _first_look(spec) else None
        rows = 0
        if live is not None:
            rows += _save(eng, key, as_of, "live", "all", live.window, live.results, args.dry_run)
            for r in (x for x in live.results if x.primary):
                log.info("라이브 1차", extra={"fields": _fields(r)})
            log.info("라이브 빈 날", extra={"fields": {"job": JOB, **asdict(live.coverage)}})
        else:
            log.info(
                "라이브 첫 확인일 전 — 계산 안 함", extra={"fields": {"job": JOB, "first_look": str(_first_look(spec))}}
            )
        if args.live_only:
            return rows

        ohlcv = load_ohlcv_series(eng, "upbit", "1d")
        series = load_vintaged(eng)
        out = run(ohlcv, series, _protocol(spec), parse_as_of(args.start), as_of)
        for regime, results in out.results.items():
            rows += _save(eng, key, as_of, "backtest", regime, out.window, results, args.dry_run)
        for r in out.results["all"]:
            if r.primary:
                log.info("1차", extra={"fields": _fields(r)})
        if not args.no_report:
            path = REPORTS / f"rule-ic-{key.replace('@', '-')}-{report_day(as_of)}.md"
            section = render_live(_first_look(spec), as_of, live, out.results["all"])
            path.write_text(render_report(key, sha, as_of, out, section), encoding="utf-8")
            log.info("리포트", extra={"fields": {"job": JOB, "path": str(path)}})
        return rows

    return run_job(JOB, args, body)


if __name__ == "__main__":
    raise SystemExit(main())
