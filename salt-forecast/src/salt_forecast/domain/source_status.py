"""수집 소스 한 회차의 판정 — `forecast.source_status` 에 무엇을 적나(FC-REQ-030 FR-3).

규칙 하나: **전부 실패했을 때만 실패다.** 항목(종목 · 시리즈) 하나가 실패해도 나머지를 받았으면 그 소스는 이번 회차에
돌았다 — `last_success_at` 을 찍고, 실패한 항목 수는 `last_error` 에 남긴다. 예전에는 항목 하나만 실패해도
소스 전체를 실패로 적어 `last_success_at` 이 영영 비었다(바이낸스 234 중 44 · 데이터랩 287 중 1, 2026-12-02).
업비트 일봉(`ingest_prices`)이 처음부터 이 규칙이었다.

`last_error` 는 **이번 회차의 메모**다 — 부분 실패면 "부분 실패 n/m: …", 깨끗한 성공이면 비운다(지난 실패 문구가
남아 지금도 실패 중인 것처럼 읽히지 않게). 마지막 전체 실패 시각은 `last_failure_at` 이 그대로 지닌다.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

SAMPLE = 10


@dataclass(frozen=True, slots=True)
class SourceResult:
    ok: bool
    error: str | None


def source_result(attempted: int, failed: Sequence[str], sample: int = SAMPLE) -> SourceResult:
    """attempted = 시도한 항목 수, failed = 실패한 항목 이름. 시도 없이 적힌 실패(키 없음)도 전체 실패다."""
    if attempted < 0:
        raise ValueError("attempted 는 0 이상")
    n = len(failed)
    total = max(attempted, n)
    if n == 0:
        return SourceResult(True, None)
    names = ", ".join(failed[:sample]) + (" …" if n > sample else "")
    if n >= total:
        return SourceResult(False, f"전체 실패 {n}/{total}: {names}")
    return SourceResult(True, f"부분 실패 {n}/{total}: {names}")
