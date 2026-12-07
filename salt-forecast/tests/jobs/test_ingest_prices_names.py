"""업비트 봉 길이마다 작업 이름(락 · job_run)과 수집 상태 키가 따로다(FC-REQ-064).

1시간봉이 일봉과 같은 이름이던 때 매시 증분이 일봉 회차를 "이미 실행 중"으로 건너뛰게 했고, 그 성공이 운영 점검 ·
`source_status('upbit')` 를 채워 일봉이 나흘 멈춘 것이 가려졌다(2026-12-07).
"""

from __future__ import annotations

import pytest

from salt_forecast.domain.ops_health import EXPECTATIONS
from salt_forecast.ingest.upbit import FIVE, HOUR, INTERVAL
from salt_forecast.jobs.ingest_prices import names


@pytest.mark.parametrize(
    ("interval", "job", "source"),
    [
        (INTERVAL, "ingest_prices", "upbit"),  # 일봉 — 운영 점검 · 신선도의 기준 이름 그대로
        (HOUR, "ingest_prices_1h", "upbit_1h"),
        (FIVE, "ingest_prices_5m", "upbit_5m"),  # 5분봉 락 이름은 전과 같다
    ],
)
def test_names_per_interval(interval: str, job: str, source: str) -> None:
    assert names(interval) == (job, source)


def test_every_interval_has_its_own_lock_and_status() -> None:
    all_names = [names(i) for i in (INTERVAL, HOUR, FIVE)]
    assert len({j for j, _ in all_names}) == 3
    assert len({s for _, s in all_names}) == 3


def test_ops_health_watches_daily_and_hourly_separately() -> None:
    cadence = {e.job: e.cadence for e in EXPECTATIONS}
    assert cadence[names(INTERVAL)[0]] == "daily"
    assert cadence[names(HOUR)[0]] == "hourly"
