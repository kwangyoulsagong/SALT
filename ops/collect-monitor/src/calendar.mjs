// 달력 · 활동 시간(OPS-006 FR-3) — 순수 함수. 지금 시각은 인자로 받는다(테스트가 날짜에 따라 바뀌지 않게).
//
// "나이"는 now − 마지막 데이터가 아니라 **마지막 데이터 뒤로 데이터가 있어야 했던 시간(활동 시간)** 이다.
// 장 밖 · 주말 · 휴장 · 맥 수면에는 활동 시간이 흐르지 않으니 나이도 자라지 않는다 — 그 상태가 "쉼".
//
// 달력:
//   crypto24     — 늘 활동(맥 수면만 뺀다)
//   krx_session  — KRX 개장일의 창(기본 09:00-15:30 KST)
//   krx_day      — KRX 개장일 하루 전체(KST 자정 ~ 자정)
//   bizday       — 평일 하루 전체(KST)
//   none         — crypto24 와 같다(달력 없음)
// 창을 뒤집을 수도 있다(invert) — 백필의 "대기 창"(개장일 08:30-16:00 엔 일부러 쉰다)의 바깥이 백필 활동 시간이다.

const MIN = 60_000;
const DAY = 86_400_000;
const KST = 9 * 60 * MIN;

/** KST 날짜 문자열 'YYYY-MM-DD' */
export const kstDate = (ms) => new Date(ms + KST).toISOString().slice(0, 10);
/** KST 그날 자정의 UTC ms */
export const kstMidnight = (ms) => Math.floor((ms + KST) / DAY) * DAY - KST;
/** KST 요일 1(월)~7(일) */
export const kstIsoDow = (ms) => ((new Date(ms + KST).getUTCDay() + 6) % 7) + 1;
/** 'HH:MM' → 분 */
const hm = (s) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};
export const parseWindow = (w) => {
  if (!w) return null;
  const [a, b] = w.split("-");
  return [hm(a), hm(b)];
};

/** 그 KST 날이 개장일인가 — 표(market_holidays)에 있으면 표, 없으면 평일 */
export const isKrxOpen = (dayMs, ctx) => {
  const d = kstDate(dayMs);
  if (ctx?.krxDays && d in ctx.krxDays) return ctx.krxDays[d];
  return kstIsoDow(dayMs) <= 5;
};
const isBizday = (dayMs) => kstIsoDow(dayMs) <= 5;

/** 하루(KST 자정 midnight)의 활동 구간들 [[s,e]] — 뒤집기 전 */
const dayIntervals = (midnight, cal, ctx) => {
  switch (cal.calendar) {
    case "krx_session": {
      if (!isKrxOpen(midnight, ctx)) return [];
      const [a, b] = parseWindow(cal.window ?? "09:00-15:30");
      return [[midnight + a * MIN, midnight + b * MIN]];
    }
    case "krx_day":
      return isKrxOpen(midnight, ctx) ? [[midnight, midnight + DAY]] : [];
    case "bizday":
      return isBizday(midnight) ? [[midnight, midnight + DAY]] : [];
    default:
      return [[midnight, midnight + DAY]];
  }
};

const subtract = (intervals, holes) => {
  let out = intervals;
  for (const [hs, he] of holes) {
    const next = [];
    for (const [s, e] of out) {
      if (he <= s || hs >= e) next.push([s, e]);
      else {
        if (hs > s) next.push([s, hs]);
        if (he < e) next.push([he, e]);
      }
    }
    out = next;
  }
  return out;
};

/**
 * [from, to] 안의 활동 구간 — 달력(뒤집기 포함) − 맥 수면.
 * cal = { calendar, window?, invert? } · ctx = { krxDays?: {날짜: 개장}, sleeps?: [[s,e]] }
 * 40일보다 먼 과거는 자른다(그만큼 묵었으면 어차피 중단이다).
 */
export const activeIntervals = (from, to, cal, ctx = {}) => {
  if (!(to > from)) return [];
  const lo = Math.max(from, to - 40 * DAY);
  const out = [];
  for (let m = kstMidnight(lo); m < to; m += DAY) {
    let iv = dayIntervals(m, cal, ctx);
    if (cal.invert) iv = subtract([[m, m + DAY]], iv);
    for (const [s, e] of iv) {
      const a = Math.max(s, lo);
      const b = Math.min(e, to);
      if (b > a) out.push([a, b]);
    }
  }
  return subtract(out, ctx.sleeps ?? []);
};

/** [from, to] 안의 활동 분 */
export const activeMinutes = (from, to, cal, ctx) =>
  activeIntervals(from, to, cal, ctx).reduce((n, [s, e]) => n + (e - s), 0) / MIN;

/** now 가 활동 시간 안인가(수면 중이면 아니다) */
export const isActive = (now, cal, ctx) => activeMinutes(now, now + MIN, cal, ctx) > 0.99;

/** now 뒤 첫 활동 시작(10일 안) — 없으면 null */
export const nextActiveStart = (now, cal, ctx = {}) => {
  if (isActive(now, cal, ctx)) return now;
  const iv = activeIntervals(now, now + 10 * DAY, cal, { ...ctx, sleeps: [] });
  return iv.length ? iv[0][0] : null;
};

/** 활동 분 n 을 now 에서 거꾸로 쌓아 올라간 시각(진척률 창 · "최근 24시간 활동") */
export const backActive = (now, minutes, cal, ctx) => {
  let need = minutes * MIN;
  let to = now;
  for (let i = 0; i < 40 && need > 0; i++) {
    const from = to - DAY;
    const iv = activeIntervals(from, to, cal, ctx).reverse();
    for (const [s, e] of iv) {
      if (e - s >= need) return e - need;
      need -= e - s;
    }
    to = from;
  }
  return to;
};

export { MIN, DAY };
