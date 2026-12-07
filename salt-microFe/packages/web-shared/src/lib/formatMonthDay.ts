/**
 * 날짜 한 칸 **표시** — "12.10(목)" 한 모양(주요 사건 카드 `FE-REQ-046` · 국내 요약 띠 `FE-REQ-364`, 2026-12-07).
 *
 * `Intl` 기본 모양("12. 10. (목)")은 띄어쓰기가 많아 좁은 칸에 안 들어가고, 국내 요약 띠와 주요 사건 카드가 서로 다른 모양이었다.
 * 앞으로 올 일정 · 기한처럼 **해가 뻔한 날짜**에만 쓴다 — 여러 해에 걸친 지난 날짜는 해를 붙인다.
 * 시각은 서울로 고정 — 서버 · 브라우저 시간대와 무관하게 같은 글자다.
 */
const seoulParts = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;
const pad = (n: number) => String(n).padStart(2, "0");

const partsOf = (iso: string) =>
  Object.fromEntries(seoulParts.formatToParts(new Date(iso)).map((p) => [p.type, p.value])) as Record<string, string>;

/** 시각(ISO) → 서울 날짜 "12.10(목)" */
export const formatMonthDay = (iso: string): string => {
  const p = partsOf(iso);
  return `${p.month}.${p.day}(${p.weekday})`;
};

/** 시각(ISO) → 서울 날짜 · 시각 "12.10(목) 04:00" */
export const formatMonthDayTime = (iso: string): string => {
  const p = partsOf(iso);
  return `${p.month}.${p.day}(${p.weekday}) ${p.hour}:${p.minute}`;
};

/** 서버가 준 서울 날짜(`YYYY-MM-DD`) → "03.31(화)" — 시간대로 하루가 밀리지 않게 글자로 읽는다 */
export const formatYmdMonthDay = (ymd: string): string => {
  const [y, m, d] = ymd.split("-").map(Number) as [number, number, number];
  return `${pad(m)}.${pad(d)}(${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})`;
};

/** 서울 날짜(`YYYY-MM-DD`) → 요일 없는 "01.23" — 기간("01.23 ~ 02.01")처럼 둘을 나란히 둘 때 */
export const formatYmdShort = (ymd: string): string => `${ymd.slice(5, 7)}.${ymd.slice(8, 10)}`;
