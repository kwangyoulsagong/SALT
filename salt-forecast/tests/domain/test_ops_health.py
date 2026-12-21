"""운영 점검 판정(FC-REQ-018) — 고정 시각 · DB 없음."""

from __future__ import annotations

import re
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

import pytest

from salt_forecast.domain.ops_health import (
    EXPECTATIONS,
    JUDGMENT_LEDGER,
    WEEKLY_LEDGER,
    JobExpectation,
    JobState,
    check_daily_ledger,
    check_job,
    check_jobs,
    check_weekly_ledger,
    error_kind,
    is_healthy,
    last_monday,
    weekly_weights_due,
)

NOW = datetime(2026, 10, 7, 2, 0, tzinfo=UTC)  # 수요일
DAILY = JobExpectation("volatility", "daily", timedelta(hours=26))
LIVE_START = datetime(2026, 10, 5, tzinfo=UTC)


def state(
    *,
    ok_h: float | None,
    last_h: float | None = None,
    last_ok: bool | None = True,
    error: str | None = None,
) -> JobState:
    """ok_h · last_h — 몇 시간 전(None 이면 없음). last_h 를 안 주면 마지막 실행 = 마지막 성공."""
    ok_at = NOW - timedelta(hours=ok_h) if ok_h is not None else None
    last_at = NOW - timedelta(hours=last_h) if last_h is not None else ok_at
    return JobState("volatility", ok_at, last_at, last_ok if last_h is not None else (True if ok_at else None), error)


def test_ok_overdue_never() -> None:
    assert check_job(DAILY, state(ok_h=20), NOW).status == "ok"
    overdue = check_job(DAILY, state(ok_h=30), NOW)
    assert overdue.status == "overdue"
    assert overdue.detail == "30.0h 전 성공 · 기준 26h"
    assert check_job(DAILY, None, NOW).status == "never"


def test_failure_after_last_success_wins_over_lateness() -> None:
    failed = check_job(DAILY, state(ok_h=30, last_h=1, last_ok=False, error="CheckViolation: row (secret)"), NOW)
    assert failed.status == "failed"
    # 오류 원문은 남기지 않는다 — 타입만
    assert failed.detail == "CheckViolation · 마지막 성공 30.0h 전"
    # 실패 뒤 다시 성공했으면 실패가 아니다
    recovered = JobState("volatility", NOW - timedelta(hours=1), NOW - timedelta(hours=1), True, None)
    assert check_job(DAILY, recovered, NOW).status == "ok"


def test_error_kind_keeps_type_only() -> None:
    assert error_kind("TypeError: Object of type date") == "TypeError"
    assert error_kind("interrupted") == "interrupted"
    assert error_kind(None) is None


def test_every_scheduled_step_has_an_expectation() -> None:
    """FC-REQ-068 — daily.sh 에 단계를 더하고 여기 안 넣으면 실패해도 모니터가 모른다(2026-12-21 15개가 그랬다)."""
    ops = Path(__file__).parents[2] / "ops"
    daily = (ops / "daily.sh").read_text()
    steps = set(re.findall(r"^steps=\((.*?)\)", daily, re.M)[0].split())
    steps |= set(re.findall(r"steps\+=\((\w+)\)", daily)) - {"ops_monitor"}
    known = {e.job for e in EXPECTATIONS}
    assert steps - known == set()
    assert {"short_direction_live", "short_direction_replay", "short_direction", "base_rate_intraday_stats"} <= known


def test_expectations_cover_daily_steps_once() -> None:
    jobs = [e.job for e in EXPECTATIONS]
    assert len(jobs) == len(set(jobs))
    assert {"news", "daily", "target_weight_live", "rule_ic"} <= set(jobs)
    findings = check_jobs({}, NOW)
    assert [f.status for f in findings] == ["never"] * len(EXPECTATIONS)
    assert not is_healthy(findings)


def test_last_monday_is_utc_midnight() -> None:
    assert last_monday(NOW) == datetime(2026, 10, 5, tzinfo=UTC)
    assert last_monday(datetime(2026, 10, 5, 0, 0, tzinfo=UTC)) == datetime(2026, 10, 5, tzinfo=UTC)
    assert last_monday(datetime(2026, 10, 4, 23, 59, tzinfo=UTC)) == datetime(2026, 9, 28, tzinfo=UTC)


@pytest.mark.parametrize(
    ("as_of", "recorded_after_h", "status"),
    [
        (datetime(2026, 10, 5, 12, tzinfo=UTC), None, "due"),  # 마감 전 — 지금 돌면 늦지 않는다
        (datetime(2026, 10, 6, 1, tzinfo=UTC), None, "missing"),
        (NOW, 26.5, "late"),  # 2026-10-05 실제 사건(t+26.5h)
        (NOW, 3.0, "ok"),
        (datetime(2026, 10, 4, tzinfo=UTC), None, "ok"),  # 라이브 시작 전
    ],
)
def test_weekly_ledger(as_of: datetime, recorded_after_h: float | None, status: str) -> None:
    monday = last_monday(as_of)
    recorded = {} if recorded_after_h is None else {monday: monday + timedelta(hours=recorded_after_h)}
    finding = check_weekly_ledger(recorded, as_of, LIVE_START)
    assert finding.subject == WEEKLY_LEDGER
    assert finding.status == status


def test_due_counts_as_healthy() -> None:
    due = check_weekly_ledger({}, datetime(2026, 10, 5, 12, tzinfo=UTC), LIVE_START)
    assert is_healthy([due])


ALL_DEC = {date(2026, 12, d) for d in range(1, 32)}
ALL_AWAKE = {date(2026, 9, 1) + timedelta(days=k) for k in range(60)}


def test_daily_ledger_gaps_since_first_publish() -> None:
    # 2026-10-07 실제 상태 — 09-27 시작, 10-01~10-05 빈 날. 그 닷새 맥이 깨어 있었다면 서버가 따라잡았어야 한다 → 결함
    real = {date(2026, 9, d) for d in range(27, 31)} | {date(2026, 10, 6), date(2026, 10, 7)}
    finding = check_daily_ledger(real, ALL_AWAKE, NOW)
    assert finding.subject == JUDGMENT_LEDGER
    assert finding.status == "missing"
    assert finding.detail == "최근 7일 중 5일 없음(10-01, 10-02, 10-03, 10-04, 10-05)"
    # 오늘 몫은 아직 안 나왔어도 빈 날이 아니다 · 첫 발행 전은 세지 않는다
    assert check_daily_ledger({date(2026, 10, 5), date(2026, 10, 6)}, ALL_AWAKE, NOW).status == "ok"
    assert check_daily_ledger(set(), ALL_AWAKE, NOW).status == "never"


D12_18 = datetime(2026, 12, 18, 2, 0, tzinfo=UTC)
PUBLISHED = {date(2026, 12, d) for d in (9, 10, 11, 13, 14, 15, 16, 17, 18)}


@pytest.mark.parametrize(
    ("published", "active", "status", "detail"),
    [
        # 2026-12-18 실제 — 12-12(UTC) 하루 내내 맥 꺼짐(예측 작업 0회) → 결함 아님, 꺼짐으로 적는다
        (PUBLISHED, ALL_DEC - {date(2026, 12, 12)}, "ok", "맥 꺼진 날 1일(12-12) — 표본에서 빠짐"),
        # 같은 날 맥이 잠깐이라도 깨어 있었으면 서버가 따라잡았어야 한다 → 결함
        (PUBLISHED, ALL_DEC, "missing", "최근 7일 중 1일 없음(12-12)"),
        # 꺼진 날과 깨어 있던 빈 날이 섞이면 결함 · 꺼진 날도 같이 적는다
        (
            PUBLISHED - {date(2026, 12, 15)},
            ALL_DEC - {date(2026, 12, 12)},
            "missing",
            "최근 7일 중 1일 없음(12-15) · 맥 꺼진 날 1일(12-12) — 표본에서 빠짐",
        ),
        # 빈 날이 없으면 꺼진 날이 있어도 적을 것 없음
        (PUBLISHED | {date(2026, 12, 12)}, ALL_DEC - {date(2026, 12, 12)}, "ok", None),
        # 오늘(12-18) 은 창 밖 — 오늘 맥이 꺼져 있었어도 세지 않는다
        (PUBLISHED - {date(2026, 12, 18)} | {date(2026, 12, 12)}, ALL_DEC - {date(2026, 12, 18)}, "ok", None),
    ],
)
def test_daily_ledger_off_days_are_not_defects(
    published: set[date], active: set[date], status: str, detail: str | None
) -> None:
    finding = check_daily_ledger(published, active, D12_18)
    assert (finding.status, finding.detail) == (status, detail)
    assert is_healthy([finding]) == (status == "ok")


MON_1130 = datetime(2026, 11, 30, tzinfo=UTC)
MON_1207 = datetime(2026, 12, 7, tzinfo=UTC)


@pytest.mark.parametrize(
    ("as_of", "recorded", "due"),
    [
        (datetime(2026, 12, 7, 0, 2, tzinfo=UTC), {MON_1130: MON_1130}, True),  # 월 09:02 KST 첫 매시 회차
        (datetime(2026, 12, 6, 23, 30, tzinfo=UTC), {MON_1130: MON_1130}, False),  # 월 08:30 KST — 이번 주 봉 마감 전
        (datetime(2026, 12, 8, 0, 42, tzinfo=UTC), {MON_1130: MON_1130}, True),  # 마감 뒤도 쓴다
        (datetime(2026, 12, 7, 5, tzinfo=UTC), {MON_1207: datetime(2026, 12, 7, 0, 3, tzinfo=UTC)}, False),
        (datetime(2026, 10, 4, tzinfo=UTC), {}, False),  # 라이브 시작 전
    ],
)
def test_weekly_weights_due(as_of: datetime, recorded: dict[datetime, datetime], due: bool) -> None:
    assert weekly_weights_due(recorded, as_of, LIVE_START) is due
