"""수집 소스 회차 판정 — 전부 실패했을 때만 실패(FC-REQ-030 FR-3). 경계 표."""

from __future__ import annotations

import pytest

from salt_forecast.domain.source_status import source_result


@pytest.mark.parametrize(
    ("attempted", "failed", "ok", "error"),
    [
        (0, [], True, None),  # 할 일 없음 — 돈 것이다
        (234, [], True, None),  # 깨끗한 성공 — 메모 비움
        (234, ["spot:AKT"], True, "부분 실패 1/234: spot:AKT"),  # 하나 실패 — 성공 + 메모
        (287, [f"m{i}" for i in range(286)], True, None),  # 하나만 받아도 성공(문구는 아래에서)
        (2, ["a", "b"], False, "전체 실패 2/2: a, b"),  # 전부 실패
        (1, ["fred 500"], False, "전체 실패 1/1: fred 500"),
        (0, ["FORECAST_FRED_API_KEY 없음"], False, "전체 실패 1/1: FORECAST_FRED_API_KEY 없음"),  # 시도 없이 실패
    ],
)
def test_failure_only_when_everything_failed(attempted: int, failed: list[str], ok: bool, error: str | None) -> None:
    res = source_result(attempted, failed)
    assert res.ok is ok
    if error is not None:
        assert res.error == error
    elif failed:
        assert res.error is not None and res.error.startswith(f"부분 실패 {len(failed)}/{attempted}")
    else:
        assert res.error is None


def test_error_lists_at_most_sample_names() -> None:
    res = source_result(50, [f"s{i}" for i in range(20)])
    assert res.ok
    assert res.error == "부분 실패 20/50: " + ", ".join(f"s{i}" for i in range(10)) + " …"


def test_negative_attempts_rejected() -> None:
    with pytest.raises(ValueError):
        source_result(-1, [])
