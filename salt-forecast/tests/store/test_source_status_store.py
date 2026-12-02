"""source_status 쓰기(FC-REQ-030 FR-3 · FR-4).

부분 실패는 성공 + 메모, 깨끗한 성공은 메모 비움, 전체 실패는 성공 시각을 지킨다.

실제 Postgres 가 필요하다. 테스트 전용 소스 이름으로 쓰고 끝에 지운다.
"""

from __future__ import annotations

import os
from collections.abc import Iterator

import pytest
from sqlalchemy import Engine, create_engine, select, text

from salt_forecast.config import Settings
from salt_forecast.store.runs import mark_attempts
from salt_forecast.store.tables import source_status

pytestmark = pytest.mark.db
SRC = "test:fc-req-030"


@pytest.fixture
def eng() -> Iterator[Engine]:
    e = create_engine(Settings().sqlalchemy_url())  # pyright: ignore[reportCallIssue]
    yield e
    with e.begin() as conn:
        conn.execute(text("DELETE FROM forecast.source_status WHERE source = :s"), {"s": SRC})


def _row(eng: Engine) -> tuple[object, object, object]:
    with eng.connect() as conn:
        r = conn.execute(
            select(source_status.c.last_success_at, source_status.c.last_failure_at, source_status.c.last_error).where(
                source_status.c.source == SRC
            )
        ).one()
    return r[0], r[1], r[2]


@pytest.mark.skipif(not os.environ.get("FORECAST_DATABASE_URL"), reason="FORECAST_DATABASE_URL 없음")
def test_partial_then_clean_then_total_failure(eng: Engine) -> None:
    mark_attempts(eng, SRC, attempted=234, failed=["spot:AKT", "spot:ARX"])
    ok_at, fail_at, err = _row(eng)
    assert ok_at is not None and fail_at is None
    assert err == "부분 실패 2/234: spot:AKT, spot:ARX"

    mark_attempts(eng, SRC, attempted=234, failed=[])
    ok2, fail2, err2 = _row(eng)
    assert err2 is None and fail2 is None  # 깨끗한 성공 — 지난 메모가 남지 않는다
    assert ok2 is not None and ok_at is not None and ok2 >= ok_at  # pyright: ignore[reportOperatorIssue]

    mark_attempts(eng, SRC, attempted=1, failed=["fred 500"])
    ok3, fail3, err3 = _row(eng)
    assert ok3 == ok2  # 전체 실패는 마지막 성공 시각을 건드리지 않는다
    assert fail3 is not None and err3 == "전체 실패 1/1: fred 500"
