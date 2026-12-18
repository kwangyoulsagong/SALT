/**
 * 시각 글자 — 모두 서울 시간. 지금 시각은 부르는 쪽이 넘긴다(렌더 중에 시계를 읽지 않는다 — `no-render-read`).
 */
const KST_OFFSET_MS = 9 * 3_600_000;
const iso = (ms: number) => new Date(ms + KST_OFFSET_MS).toISOString();

/** `12-18 11:45` */
export const kstDateTime = (ms: number | null | undefined): string =>
  ms == null ? "—" : iso(ms).slice(5, 16).replace("T", " ");

/** `11:45` */
export const kstTime = (ms: number): string => iso(ms).slice(11, 16);

/** `12.18` */
export const kstDay = (ms: number): string => iso(ms).slice(5, 10).replace("-", ".");

/** `25-12-18` */
export const kstShortDate = (ms: number): string => iso(ms).slice(2, 10);

/** `11` (시) */
export const kstHour = (ms: number): string => iso(ms).slice(11, 13);

export interface AgoWords {
  justNow: string;
  minutes: (n: number) => string;
  hours: (n: number) => string;
  days: (n: number) => string;
}

/** 얼마 전 — `방금` · `12분 전` · `3시간 전` · `2일 전` */
export const ago = (ms: number | null | undefined, now: number, words: AgoWords): string => {
  if (ms == null) return "—";
  const minutes = (now - ms) / 60_000;
  if (minutes < 1) return words.justNow;
  if (minutes < 90) return words.minutes(Math.round(minutes));
  if (minutes < 2_880) return words.hours(Math.round(minutes / 60));
  return words.days(Math.round(minutes / 1_440));
};

export interface DurationWords {
  unknown: string;
  minutes: (n: number) => string;
  hours: (h: number, m: number) => string;
  days: (n: number) => string;
}

/** 분 → `45분` · `3시간 20분` · `2일` */
export const duration = (minutes: number | null | undefined, words: DurationWords): string => {
  if (minutes == null || !Number.isFinite(minutes)) return words.unknown;
  if (minutes < 90) return words.minutes(Math.round(minutes));
  if (minutes < 2_880) {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes - h * 60);
    return m === 60 ? words.hours(h + 1, 0) : words.hours(h, m);
  }
  return words.days(Math.round(minutes / 1_440));
};

export const formatCount = (value: number | null | undefined): string =>
  value == null || !Number.isFinite(value) ? "—" : value.toLocaleString("ko-KR");
