"""뉴스 RSS — 서버 크롤러와 같은 피드(F010 슬라이스 6 3차 · FC-REQ-016).

서버 `news` 크롤러는 서버가 떠 있을 때만 돈다(로컬 서버는 2026-09-29 뒤로 꺼져 있었다 — 뉴스 테이블이 그날 멈췄다).
라이브 사전등록(news-sentiment@1)은 빈 주가 생기면 안 되므로 이 작업이 **직접** 받는다. 같은 피드를 쓰지만
서버 테이블(`public.news_articles`)과 섞지 않는다 — 시각 규칙이 다르다(아래).

## 두 개의 시각

- `published_at` = RSS `pubDate`(원천 게시 시각, observed_at). 없거나 받은 시각보다 미래면 받은 시각.
- `fetched_at` = 우리가 받은 시각(available_at). 첫 수집 때 며칠 묵은 기사가 섞여 오므로 둘은 다르다 —
  채점은 `fetched_at` 으로 자른다. 같은 기사를 다시 받아도 처음 행이 남는다(DO NOTHING).

본문은 받지 않는다 — 제목 · RSS 요약만(피처 전용, 화면 표시 없음).
"""

from __future__ import annotations

import html
import re
import xml.etree.ElementTree as ET
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from email.utils import parsedate_to_datetime
from urllib.parse import quote

import httpx

from salt_forecast.domain.news_text import SUMMARY_MAX, detect_lang, item_id, title_key
from salt_forecast.ingest.http import TIMEOUT, Pacer, SourceError

# 서버 KoreanNewsFeed 와 같은 검색어 — 피드 구성이 같아야 두 원장이 같은 세상을 본다
GOOGLE_KO_QUERIES = tuple(
    ["가상화폐", "암호화폐", "코인", "비트코인", "이더리움", "알트코인", "블록체인", "거래소", "업비트", "빗썸"]
)
EN_FEEDS = {
    "coindesk": "https://www.coindesk.com/arc/outboundfeeds/rss/",
    "cointelegraph": "https://cointelegraph.com/rss",
    "cryptoslate": "https://cryptoslate.com/feed/",
}
# 피드 하나에서 받는 최대 기사 수 — 서버와 같은 30
PER_FEED = 30
# 빈 기간 메우기 — 맥이 잠든 동안 RSS 는 최근 30건만 남는다. Google 뉴스 검색은 날짜 범위(after: · before:)를 받아
# 하루씩 다시 검색하면 그날 기사가 최대 100건 온다(2026-11-16 확인). 영어 매체 RSS 3개는 날짜 검색이 없어 못 메운다
GAP_AFTER = timedelta(hours=2)  # 매시 수집이 한 번 빠진 정도는 30건 안에 든다
GAP_CAP_DAYS = 14
GAP_PER_FEED = 100
MAX_BYTES = 2_000_000
_TAG = re.compile(r"<[^>]+>")


def google_news_url(query: str) -> str:
    return f"https://news.google.com/rss/search?q={quote(query)}&hl=ko&gl=KR&ceid=KR:ko"


def gap_days(last_ok: datetime | None, now: datetime) -> list[date]:
    """메울 날(UTC 날짜). 마지막 성공이 GAP_AFTER 안이면 없음 · 첫 수집(None)도 없음(과거 백필은 이 작업 몫이 아니다).

    앞뒤 하루씩 겹친다 — 검색 날짜 경계의 시간대가 UTC 와 다르다(2026-11-16 응답이 08:00 UTC 경계).
    같은 기사는 DO NOTHING.
    """
    if last_ok is None or now - last_ok < GAP_AFTER:
        return []
    first = max((last_ok - timedelta(days=1)).date(), now.date() - timedelta(days=GAP_CAP_DAYS))
    return [first + timedelta(days=i) for i in range((now.date() - first).days + 1)]


def gap_feeds(days: list[date]) -> list[tuple[str, str]]:
    """(source, url) — source 는 `rss:google-gap:<검색어>`. 등록 `news-sentiment@1` 의 원천은 매시 RSS 13개뿐이라
    집계는 `rss:google:` · 영어 3개만 센다 — 메운 기사는 화면 · 다른 측정용(FC-REQ-016 2026-11-16)."""
    return [
        (
            f"rss:google-gap:{q}",
            google_news_url(f"{q} after:{d.isoformat()} before:{(d + timedelta(days=1)).isoformat()}"),
        )
        for d in days
        for q in GOOGLE_KO_QUERIES
    ]


def feeds() -> list[tuple[str, str]]:
    """(source, url). source 이름은 news_item.source 에 그대로 간다."""
    return [(f"rss:google:{q}", google_news_url(q)) for q in GOOGLE_KO_QUERIES] + [
        (f"rss:{name}", url) for name, url in EN_FEEDS.items()
    ]


def fetch_ok(failed: Sequence[str]) -> bool:
    """이번 회차가 성공인가 — 한글 검색(구글) 묶음과 영문 묶음 중 하나라도 **통째로** 실패하면 실패다(FC-REQ-068).

    전엔 13개 중 하나만 받아도 성공이라, 구글이 한글 10개를 전부 막은 회차(12-18 13:37)가 성공으로 남았고
    그 뒤 긴 잠이면 빈 날 메우기도 건너뛸 수 있었다.
    """
    down = set(failed)
    names = [s for s, _ in feeds()]
    google = [s for s in names if s.startswith("rss:google:")]
    english = [s for s in names if not s.startswith("rss:google:")]
    return not any(group and down.issuperset(group) for group in (google, english))


@dataclass(frozen=True, slots=True)
class NewsItem:
    item_id: str
    source: str
    lang: str
    title: str
    summary: str | None
    url: str
    title_key: str
    published_at: datetime
    fetched_at: datetime


def _text(el: ET.Element | None) -> str:
    return "" if el is None or el.text is None else el.text.strip()


def _clean(raw: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(_TAG.sub(" ", raw))).strip()


def _published(raw: str, fetched_at: datetime) -> datetime:
    try:
        d = parsedate_to_datetime(raw)
    except (TypeError, ValueError):
        return fetched_at
    d = d.astimezone(UTC) if d.tzinfo else d.replace(tzinfo=UTC)
    return min(d, fetched_at)  # 미래 게시 시각은 믿지 않는다


def parse_feed(body: bytes, source: str, fetched_at: datetime, limit: int = PER_FEED) -> list[NewsItem]:
    """RSS 2.0 `channel/item`. 제목이나 링크가 없는 항목은 건너뛴다. 모양이 아예 다르면 SourceError."""
    if len(body) > MAX_BYTES:
        raise SourceError(f"{source} 응답이 너무 크다({len(body)}B)", retryable=False)
    try:
        root = ET.fromstring(body)
    except ET.ParseError as e:
        raise SourceError(f"{source} XML 파싱 실패", retryable=False) from e
    channel = root.find("channel")
    if channel is None:
        raise SourceError(f"{source} RSS channel 없음", retryable=False)
    out: list[NewsItem] = []
    for el in channel.findall("item")[:limit]:
        title = _clean(_text(el.find("title")))
        url = _text(el.find("link"))
        if not title or not url.startswith(("http://", "https://")):
            continue
        summary = _clean(_text(el.find("description")))[:SUMMARY_MAX] or None
        out.append(
            NewsItem(
                item_id=item_id(url),
                source=source,
                lang=detect_lang(title),
                title=title,
                summary=summary,
                url=url,
                title_key=title_key(title),
                published_at=_published(_text(el.find("pubDate")), fetched_at),
                fetched_at=fetched_at,
            )
        )
    return out


def fetch_feed(
    client: httpx.Client, source: str, url: str, pacer: Pacer, fetched_at: datetime, limit: int = PER_FEED
) -> list[NewsItem]:
    """피드 하나. 재시도는 연결 오류 · 429 · 5xx 한 번만 — 매시 다시 돈다."""
    for attempt in range(2):
        pacer.wait()
        try:
            res = client.get(url, timeout=TIMEOUT, follow_redirects=True)
        except httpx.TransportError as e:
            if attempt == 1:
                raise SourceError(f"{source} 연결 실패: {type(e).__name__}", retryable=True) from e
            continue
        if res.status_code == 200:
            return parse_feed(res.content, source, fetched_at, limit)
        if res.status_code != 429 and res.status_code < 500:
            raise SourceError(f"{source} {res.status_code}", retryable=False)
        if attempt == 1:
            raise SourceError(f"{source} {res.status_code} 재시도 소진", retryable=True)
    raise AssertionError("unreachable")
