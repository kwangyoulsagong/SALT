"""거래 유의 · 주의 스냅샷 읽기(FC-REQ-062) — 실제 Postgres. 스냅샷은 불변이라 읽기만 시험한다."""

from __future__ import annotations

import os
from datetime import UTC, datetime

import pytest
from sqlalchemy import create_engine, text

from salt_forecast.config import Settings
from salt_forecast.store.market_warning import load_snapshots

pytestmark = [
    pytest.mark.db,
    pytest.mark.skipif(not os.environ.get("FORECAST_DATABASE_URL"), reason="FORECAST_DATABASE_URL 없음"),
]


def test_snapshots_up_to_as_of_only() -> None:
    eng = create_engine(Settings().sqlalchemy_url())  # pyright: ignore[reportCallIssue]
    assert load_snapshots(eng, datetime(2000, 1, 1, tzinfo=UTC)) == []
    now = datetime.now(UTC)
    rows = load_snapshots(eng, now)
    with eng.connect() as conn:
        n = conn.execute(
            text("SELECT count(*) FROM forecast.market_warning_snapshot WHERE fetched_at <= :t"), {"t": now}
        ).scalar_one()
    assert len(rows) == n
    if len(rows) < 2:
        return
    assert all(r.cautions == tuple(sorted(r.cautions)) for r in rows)
    cut_epoch = sorted({r.fetched_at for r in rows})[-1] - 1  # 마지막 회차 1초 전
    cut = datetime.fromtimestamp(cut_epoch, UTC)
    older = load_snapshots(eng, cut)
    assert older and all(r.fetched_at <= cut_epoch for r in older)
    assert len(older) < len(rows)
