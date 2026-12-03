/**
 * 국내 5분봉 종목 · 날을 다시 받나(`SRV-REQ-073` · `DB-REQ-049`).
 *
 * **불변식: 원천을 마감 뒤에 끝까지 받은 종목 · 날은, 새 자료가 있을 수 있다는 신호가 없으면 다시 받지 않는다.**
 *
 * 봉 수 · 종가 봉만 보던 때(2026-12-02 실측) 원천이 원래 덜 주는 날 — 거래 정지(010120 04-08 ~ 10 봉 0) · 마감 분봉이 없는 날
 * (11-30 4종목 76봉 · 15:15 끝) — 은 문턱에 영영 못 닿아 회차마다 같은 것을 다시 받았고, 마감 뒤 이미 다 받은 **오늘**(약 53종목)도
 * 15:40 · 16:20 · 20:40 · 22:00 · 재기동 · 깸마다 다시 받았다(회차당 약 231호출 중 거의 전부). 새 종목 합류 백필은 15분마다 같은 오늘을.
 *
 * 받음 표(mark)는 그 받기에서 원천이 준 봉 수 · 마감 분 유무 · 받은 시각이다. 표를 믿는 조건은 셋 다:
 * - DB 가 아직 그만큼 갖고 있다(지워졌으면 다시 — 보관 · 정리가 지운 날)
 * - 마감 분(평상일 15:30 종가 단일가)이 있었다, **또는** 그날보다 뒤 날에 받았다 — 같은 날 15:40 엔 마감 분이 아직 없는 때가 있어
 *   다음 회차가 채운다(2026-10-30 실측). 다음 날 받아도 없으면 원천에 없는 것이다(10-08 8종목 — KIS 직접 조회)
 * 표가 없거나 못 믿으면 지난 규칙 그대로(오늘 · 봉 없음 · 봉 모자람 · 최근 개장일 안의 종가 봉 없음).
 */

export interface KrMinuteDayMark {
  /** 그 받기에서 원천이 준 5분봉 수 */
  bars: number;
  /** 원천 분봉에 마감 분이 있었나 */
  hasClose: boolean;
  fetchedAt: Date;
}

export interface KrMinuteDayCoverage {
  count: number;
  /** 마지막 5분 버킷 시작(KST 분) */
  lastMinute: number;
}

const KST_OFFSET_MS = 9 * 3_600_000;
const kstDate = (at: Date): string => new Date(at.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);

/** 받음 표를 믿어 건너뛰나 */
export const krMinuteDaySettled = (date: string, coverage: KrMinuteDayCoverage | undefined, mark: KrMinuteDayMark | undefined): boolean => {
  if (!mark) return false;
  if ((coverage?.count ?? 0) < mark.bars) return false;
  return mark.hasClose || kstDate(mark.fetchedAt) > date;
};

export const krMinuteDayNeedsFetch = (input: {
  date: string;
  today: string;
  coverage: KrMinuteDayCoverage | undefined;
  mark: KrMinuteDayMark | undefined;
  /** 그날 마감(KST 분 — 평상일 15:30) */
  close: number;
  /** 다 찼다고 보는 봉 수(그날 칸 수 − 여유) */
  complete: number;
  /** 종가 봉 없는 날을 다시 받는 최근 개장일 창 안인가 */
  closeRetry: boolean;
}): boolean => {
  const { date, today, coverage: c, mark, close, complete, closeRetry } = input;
  if (krMinuteDaySettled(date, c, mark)) return false;
  const missingClose = (!c || c.lastMinute < close - 5) && closeRetry;
  return date === today || !c || c.count < complete || missingClose;
};

/** 원천 1분봉에 그날 마감 분(KST 분 `close`)이 있나 — 5분 버킷으로는 마감 직전 분봉과 가를 수 없어 1분봉으로 본다 */
export const krMinutesHaveClose = (minutes: ReadonlyArray<{ timestamp: Date }>, close: number): boolean =>
  minutes.some((m) => Math.floor(((m.timestamp.getTime() + KST_OFFSET_MS) % 86_400_000) / 60_000) === close);
