"use client";

import { useState } from "react";

import type { EventScope, SymbolEventsResult } from "@repo/core/coach";

import { EVENT_MESSAGES as M, eventsCardHead, type EventsCardMarket } from "../model";
import { StatusLine } from "@repo/ui/statusLine";
import { EarningsDetail, formatDay, formatShortDay } from "./EarningsDetail";
import * as s from "./EventsCard.css";
import { ReactionDetail } from "./ReactionDetail";

const KST = "Asia/Seoul";
/** 이 종목 일정(2단계 실적 공시) → 시장 일정(`FE-REQ-046` FR-2) */
const SCOPE_ORDER: readonly EventScope[] = ["symbol", "market"];
const whenFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: KST,
  month: "numeric",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dayKey = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: KST }).format(d);
/** 달력 날짜 차이(서울 기준) — 시각이 아니라 날짜로 센다 */
const daysUntil = (iso: string, now: Date) =>
  Math.round(
    (Date.parse(dayKey(new Date(iso))) - Date.parse(dayKey(now))) / 86_400_000,
  );

/**
 * 주요 사건 카드 — 표시 전용 (`fsd-entities.md`, F008 `FE-REQ-038` FR-13 · FEATURE-008 FR-29~31).
 *
 * 다가오는 일정마다 과거 같은 일정 뒤의 수익률 분포를 **평소 날과 같은 축에** 둔다. 코인 상세엔 미국 거시만,
 * 국내 상세엔 국내 시장 일정 + 미국 거시(지역 표시, `FE-REQ-046` FR-1 · 2). "호재 · 악재"는
 * 판정하지 않는다. 숫자는 전부 서버 값 — 여기서 하는 계산은 그리기 좌표와 D-day 뿐이다.
 * 한 번에 한 일정만 펼친다(첫 일정이 펼쳐져 있다).
 */
export const EventsCard = ({
  result,
  market,
  className,
}: {
  result: SymbolEventsResult;
  /** 놓인 상세 화면 — 머리 설명을 고른다(`eventsCardHead`) */
  market: EventsCardMarket;
  className?: string;
}) => {
  const [open, setOpen] = useState(0);

  if (result.status !== "ok") {
    return (
      <section className={className}>
        <StatusLine kind="error">{M.unavailable}</StatusLine>
      </section>
    );
  }
  // 사건은 소유자 전용 조회라 마운트 뒤 브라우저에서만 온다(`useSymbolEvents`) — 서버 렌더에 이 카드가 없어 수화가 갈리지 않는다
  // eslint-disable-next-line @repo/fsd/no-render-read
  const now = new Date();
  // 다음 실적 공시(2단계)는 '이 종목 일정' 맨 앞 한 줄 — 국내 종목만 온다. 펼침 번호 0
  const earnings = result.earnings ?? null;
  const offset = earnings ? 1 : 0;
  // 서버가 이미 종목 사건 → 시장 일정, 시각 순으로 준다. 펼침 번호는 묶음을 넘어 하나로 센다
  const indexed = result.events.map((event, index) => ({ event, index: index + offset }));
  const groups = SCOPE_ORDER.map((scope) => ({
    scope,
    events: indexed.filter(({ event }) => event.scope === scope),
  })).filter((group) => group.events.length > 0 || (group.scope === "symbol" && earnings !== null));
  const { lead, showRegion: mixedRegions } = eventsCardHead(market, result.events);

  return (
    <section
      className={`${className ?? ""} ${s.section}`}
      aria-labelledby="events-heading"
    >
      <div className={s.head}>
        <h2 id="events-heading" className={s.title}>
          {M.heading}
        </h2>
        <span className={s.badge}>{M.badge}</span>
      </div>
      <p className={s.lead}>{lead}</p>

      {result.events.length === 0 && !earnings ? (
        <StatusLine kind="empty">{M.empty}</StatusLine>
      ) : (
        groups.map((group) => (
          <div key={group.scope}>
            {groups.length > 1 && <h3 className={s.groupTitle}>{M.scope[group.scope]}</h3>}
            <ul className={s.list}>
              {group.scope === "symbol" && earnings && (
                <li className={s.item}>
                  <button
                    type="button"
                    className={s.rowButton}
                    aria-expanded={open === 0}
                    aria-controls="event-earnings"
                    onClick={() => setOpen(open === 0 ? -1 : 0)}
                  >
                    <span className={s.dday}>
                      {earnings.confirmed ? M.dday(daysUntil(earnings.confirmed.at, now)) : M.earnings.ddayExpected}
                    </span>
                    {/* 이 종목 실적이라 지역 칩은 두지 않는다 — 390 앱 웹뷰에서 이름 칸이 밀려 사라졌다(2026-11-17 실화면) */}
                    <span className={s.eventName}>{M.earnings.name}</span>
                    <span className={s.when}>
                      {earnings.confirmed
                        ? earnings.confirmed.timeKnown
                          ? whenFormat.format(new Date(earnings.confirmed.at))
                          : formatDay(dayKey(new Date(earnings.confirmed.at)))
                        : earnings.expected
                          ? M.earnings.expected(formatShortDay(earnings.expected.from), formatShortDay(earnings.expected.to))
                          : (M.earnings.blocked[earnings.blockedReason ?? ""] ?? M.blockedFallback)}
                    </span>
                    <span className={open === 0 ? `${s.chevron} ${s.chevronOpen}` : s.chevron} aria-hidden="true">
                      ›
                    </span>
                  </button>
                  {open === 0 && (
                    <div id="event-earnings">
                      <EarningsDetail earnings={earnings} />
                    </div>
                  )}
                </li>
              )}
              {group.events.map(({ event, index: i }) => {
                const expanded = i === open;
                const id = `event-${event.kind}-${i}`;
                return (
                  <li
                    key={`${event.kind}-${event.eventAt}`}
                    className={s.item}
                    style={{ animationDelay: `${i * 80}ms` }}
                  >
                    <button
                      type="button"
                      className={s.rowButton}
                      aria-expanded={expanded}
                      aria-controls={id}
                      onClick={() => setOpen(expanded ? -1 : i)}
                    >
                      <span className={s.dday}>
                        {M.dday(daysUntil(event.eventAt, now))}
                      </span>
                      <span className={s.eventName}>
                        {mixedRegions && (
                          <span className={s.regionTag}>{M.region[event.region]}</span>
                        )}
                        {mixedRegions ? M.kindShort[event.kind] : M.kind[event.kind]}
                      </span>
                      <span className={s.when}>
                        {whenFormat.format(new Date(event.eventAt))}
                      </span>
                      <span
                        className={
                          expanded ? `${s.chevron} ${s.chevronOpen}` : s.chevron
                        }
                        aria-hidden="true"
                      >
                        ›
                      </span>
                    </button>
                    {expanded && (
                      <div id={id}>
                        <ReactionDetail
                          horizons={event.horizons}
                          labels={{
                            kind: M.kind[event.kind],
                            row: M.rowEvent,
                            pre: M.preReturn,
                          }}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
      <p className={s.disclaimer}>{result.disclaimer}</p>
    </section>
  );
};
