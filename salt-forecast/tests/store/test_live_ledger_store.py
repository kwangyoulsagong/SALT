"""서버 판단 원장 읽기(FC-REQ-061) — 실제 Postgres. 원장은 서버 소유 · 불변이라 읽기만 한다(쓰기 권한 없음)."""

from __future__ import annotations

import os
from datetime import UTC, datetime

import pytest
from sqlalchemy import create_engine, text

from salt_forecast.config import Settings
from salt_forecast.store.rule_ic import load_live_ledger

pytestmark = [
    pytest.mark.db,
    pytest.mark.skipif(not os.environ.get("FORECAST_DATABASE_URL"), reason="FORECAST_DATABASE_URL 없음"),
]


def test_ledger_reads_crypto_live_rows_up_to_as_of() -> None:
    eng = create_engine(Settings().sqlalchemy_url())  # pyright: ignore[reportCallIssue]
    assert load_live_ledger(eng, datetime(2000, 1, 1, tzinfo=UTC)) == []  # 그 전엔 원장이 없다
    now = datetime.now(UTC)
    rows = load_live_ledger(eng, now)
    with eng.connect() as conn:
        n = conn.execute(
            text(
                "SELECT count(*) FROM public.judgment_ledger WHERE asset_class = 'crypto' AND sample_origin = 'live'"
                " AND created_at <= :t AND decided_at <= :t"
            ),
            {"t": now.replace(tzinfo=None)},
        ).scalar_one()
    assert len(rows) == n  # 국내 행 · 다른 표본은 섞이지 않는다
    assert all(r.symbol.startswith("KRW-") and r.decided_at <= int(now.timestamp()) for r in rows)
    if rows:
        cut = datetime.fromtimestamp(rows[-1].decided_at - 1, tz=UTC)
        assert all(r.decided_at <= int(cut.timestamp()) for r in load_live_ledger(eng, cut))
