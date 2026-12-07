"""업비트 거래 유의 · 주의 라이브 통계 — 사전등록 market-warning@1 [live] 을 매일 잰다(FC-REQ-062).

DB 에 쓰는 것은 사전등록 한 행(처음 한 번)과 `job_run` 뿐이다. 결과는 리포트 파일이 근거다.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from pathlib import Path

from salt_forecast.domain.calendar import report_day
from salt_forecast.domain.market_warning import HORIZONS, first_look_passed
from salt_forecast.domain.series import CloseSeries
from salt_forecast.jobs._common import base_parser, logger, parse_as_of, run_job
from salt_forecast.jobs.target_weight import register_prereg
from salt_forecast.scoring.market_warning import render_report, run
from salt_forecast.store.db import engine
from salt_forecast.store.market_warning import load_snapshots
from salt_forecast.store.prices import load_ohlcv_window

JOB = "market_warning"
ROOT = Path(__file__).resolve().parents[3]
DEFAULT_PREREG = ROOT / "preregistration" / "2026-09-30-market-warning.toml"
REPORTS = ROOT / "reports"


def main(argv: list[str] | None = None) -> int:
    p = base_parser("업비트 거래 유의 · 주의 라이브 통계(사전등록 실행)")
    p.add_argument("--prereg", default=str(DEFAULT_PREREG), help="사전등록 TOML")
    p.add_argument("--no-report", action="store_true", help="리포트 파일을 쓰지 않는다")
    args = p.parse_args(argv)
    log = logger(JOB)

    def body() -> int:
        eng = engine()
        as_of = parse_as_of(args.as_of)
        key, sha = register_prereg(eng, Path(args.prereg), dry_run=args.dry_run, log=log, job=JOB)
        snaps = load_snapshots(eng, as_of) if first_look_passed(as_of) else []
        closes: dict[str, CloseSeries] = {}
        if snaps:
            # 첫 스냅샷 하루 전 ~ as_of 일봉만(종가만 쓴다) — 진입 봉 · 끝 봉이 이 안에 있다
            frm = datetime.fromtimestamp(min(x.fetched_at for x in snaps), UTC) - timedelta(days=1)
            bars = load_ohlcv_window(eng, "upbit", "1d", frm, as_of)
            closes = {s: CloseSeries(s, o.available_at, o.close) for s, o in bars.items()}
        out = run(snaps, closes, as_of)
        fields = {
            "job": JOB,
            "looked": out.looked,
            "snapshots": out.snapshots,
            "events": out.events,
            "closed": {f"{s.kind}:{s.horizon}": s.events for s in out.stats if s.horizon in HORIZONS},
        }
        log.info("통계", extra={"fields": fields})
        if not args.no_report:
            path = REPORTS / f"market-warning-{key.replace('@', '-')}-{report_day(as_of)}.md"
            path.write_text(render_report(key, sha, as_of, out), encoding="utf-8")
            log.info("리포트", extra={"fields": {"job": JOB, "path": str(path)}})
        return out.events

    return run_job(JOB, args, body)


if __name__ == "__main__":
    raise SystemExit(main())
