import type { KrFeed, KrMarket, KrSession, KrStatusBadge, KrViKind } from "@repo/core/marketKr";

/**
 * 국내 주식 문구(F011 `FE-REQ-041`). 확신 · 매매 지시 문구 0건 — 시세 사실만 말한다.
 * 상태 배지는 **글자로** 말한다(색만으로 상 · 하 · 거래정지를 가르지 않는다, F011 비기능 접근성).
 */
export const KR_STOCK_MESSAGES = {
  tabLabel: "국내 주식",
  /** 다가오는 국내 시장 일정 줄(F008 슬라이스 24, `FE-REQ-046` FR-5) — 일정만, 분포 · 판정 없음 */
  schedule: {
    label: "다가오는 일정",
    regionLabel: "다가오는 국내 시장 일정",
    dday: (days: number) => (days <= 0 ? "오늘" : `D-${days}`),
  },
  regionLabel: "국내 주식 시세",
  loading: "국내 주식 시세를 불러오는 중입니다.",
  loadFailed: "국내 주식 시세를 불러오지 못했습니다.",
  /** BFF `unavailable` — 서버 5xx · 계약 깨짐. 0원으로 채운 표를 그리지 않는다 */
  unavailable: "국내 주식 시세를 잠시 볼 수 없습니다. 잠시 뒤 다시 불러와요.",
  retry: "다시 불러오기",
  empty: "보여 줄 국내 주식이 아직 없습니다.",
  tableHeaders: {
    name: "종목",
    price: "현재가",
    changeRate: "등락률",
    tradeValue: "거래대금",
    marketCap: "시가총액",
  },
  priceUnknown: "—",
  more: "더 보기",

  /** 장 상태 줄(FR-41) */
  session: {
    live: "정규장 · 실시간",
    liveRefused: "정규장 · 1분마다 갱신",
    /** 받지 않는 종목의 상세 — 장은 열려 있지만 이 값은 지난 종가다 */
    liveDaily: "정규장 · 이 종목은 종가만 보여요",
    notRegular: "정규장 아님",
    /** 평일 휴장 사유가 있으면 상태 이름 뒤에(FR-41) — 없으면 "휴장일"만 */
    holidayWithName: (name: string) => `휴장일(${name})`,
    lastClose: (when: string) => `마지막 체결 ${when}`,
    nextOpen: (day: string, time: string) => `다음 개장 ${day} ${time}`,
    calendarGuess: "개장일은 평일 기준 추정",
    calendarGuessTitle: "오늘 휴장 여부를 아직 확인하지 못해 평일을 개장일로 봤어요",
    degraded: (since: string) => `시세 제공 지연 중 · ${since}부터`,
  },
  sessionNames: {
    pre_open: "장 시작 전",
    regular: "정규장",
    closing_auction: "장 마감 동시호가",
    after_hours_close: "시간외 종가",
    after_hours_single: "시간외 단일가",
    closed: "장 마감",
    holiday: "휴장일",
  } satisfies Record<KrSession, string>,
  /** 다음 개장 요일 — 오늘 · 내일은 글자로, 그 뒤는 요일 */
  relativeDay: (diff: number, weekday: number) =>
    diff === 0 ? "오늘" : diff === 1 ? "내일" : `${"일월화수목금토"[weekday]}요일`,

  markets: { KOSPI: "코스피", KOSDAQ: "코스닥" } satisfies Record<KrMarket, string>,

  /** 종목 상태 배지(FR-44) */
  statusBadges: {
    halted: "거래정지",
    paused: "임시정지",
    vi: "VI 발동",
    administrative: "관리종목",
    caution: "투자주의",
    warning: "투자경고",
    danger: "투자위험",
    attention: "투자유의",
    liquidation: "정리매매",
    overheat: "단기과열",
  } satisfies Record<KrStatusBadge, string>,
  /** VI 칩(F016 단계 A · FE-REQ-063 FR-3) — 종류를 알면 괄호로, 약 2분 단일가는 title 로 */
  vi: {
    kinds: { static: "정적", dynamic: "동적", both: "정적 · 동적" } satisfies Record<KrViKind, string>,
    badge: (kind: string | null) => (kind ? `VI 발동(${kind})` : "VI 발동"),
    title: (since: string | null) =>
      since ? `${since}부터 변동성완화장치로 약 2분 단일가 매매 중이에요` : "변동성완화장치로 약 2분 단일가 매매 중이에요",
  },
  /** 표 행에서 접힌 상태 칩 수(이름은 title · 숨은 글자) */
  moreStatus: (count: number) => `+${count}`,
  /** 마지막 체결 — 서버가 값이 멈춘 이유가 있을 때만 시각을 준다 */
  lastTrade: (when: string) => `마지막 체결 ${when}`,
  /**
   * 시장 조치 띠(F016 단계 A · FE-REQ-063 FR-2). 사실만 — 원인 · 앞날 · 매매 지시 0.
   * `inferred` 는 지수가 멈춘 것을 보고 우리가 추정한 것이라 "추정"을 붙인다
   */
  marketAction: {
    regionLabel: "시장 매매 정지 알림",
    haltActive: (market: string, stage: number, since: string) =>
      `${market} 매매 정지 · 서킷브레이커 ${stage}단계 · ${since}부터`,
    resumes: (at: string) => `재개 예정 ${at}`,
    dayEnded: (market: string, since: string) => `${market} 오늘 매매 종료 · 서킷브레이커 3단계 · ${since}부터`,
    haltEnded: (market: string, stage: number, from: string, to: string) =>
      `오늘 ${market} 서킷브레이커 ${stage}단계 · ${from}~${to} 매매 정지`,
    haltEndedOpen: (market: string, stage: number, from: string) =>
      `오늘 ${market} 서킷브레이커 ${stage}단계 · ${from}부터 매매 정지`,
    sidecarActive: (market: string, direction: string, since: string) =>
      `${market} 프로그램 매매 5분 정지 · 사이드카(${direction}) · ${since}부터`,
    sidecarEnded: (market: string, direction: string, at: string) => `오늘 ${market} 사이드카(${direction}) · ${at}`,
    directions: { up: "매수", down: "매도" },
    inferred: "추정",
    inferredTitle: "거래소 알림이 아니라 지수가 멈춘 것을 보고 추정했어요",
  },
  /** 상하한가(FR-43) — 배지는 한 글자, 스크린리더는 title · 숨은 글자로 전부 읽는다 */
  limit: {
    upper: { badge: "상", label: "상한가" },
    lower: { badge: "하", label: "하한가" },
  },
  /** 시세 출처(FR-45) — 실시간은 배지 없음 */
  feed: {
    poll_1m: { badge: "1분", title: "실시간 대신 1분마다 갱신되는 시세" },
    stale: { badge: (minutes: number) => `${minutes}분 전 시세`, title: "시세 제공이 늦어져 마지막으로 받은 값이에요" },
    /** 받지 않는 종목 — 지난 종가를 지금 가격으로 읽지 않게 날짜를 말한다 */
    daily_close: { badge: (day: string) => `${day} 종가`, title: "실시간으로 받지 않는 종목이라 마지막 거래일 종가를 보여요" },
  } satisfies Record<Exclude<KrFeed, "realtime">, unknown>,

  /** 상세(FR-42 · 43 · 44 · 46) */
  detail: {
    blockName: "국내 주식 상세",
    back: "국내 주식으로 돌아가기",
    notFound: "이 종목의 시세를 볼 수 없습니다.",
    /**
     * 값이 멈춘 이유 + 마지막 체결(F016 단계 A). ~~`halted(when)` 은 시세 받은 시각을 "마지막 체결"로 썼다~~ — 2026-11-06
     * 서킷브레이커 날 그 시각이 매분 바뀌어 멈춘 값을 실시간처럼 읽게 했다. 이제 시각은 서버 `lastTradeAt` 이다
     */
    stopped: (reason: string, when: string) => `${reason} · 마지막 체결 ${when}`,
    /** 거래정지인데 체결을 아직 한 번도 못 봤을 때 */
    haltedNoTrade: "거래정지 중이에요",
    stopReasons: { halted: "거래정지", paused: "임시정지", vi: "VI 단일가 매매 중", market: "시장 매매 정지" },
    changeVsBase: "전일 대비",
    tickSize: (won: string) => `호가 단위 ${won}원`,
    stats: {
      open: "시가",
      high: "고가",
      low: "저가",
      basePrice: "기준가",
      upperLimit: "상한가",
      lowerLimit: "하한가",
      week52High: "52주 최고",
      week52Low: "52주 최저",
      marketCap: "시가총액",
      tradeValue: "거래대금",
      volume: "거래량",
      per: "PER",
      pbr: "PBR",
      foreignRate: "외국인 보유율",
      updatedAt: "시세 기준",
    },
    chartHeading: "차트",
    chartPeriods: { "1d": "일봉", "5m": "5분봉" },
    chartPeriodLabel: "차트 기간",
    chartName: (name: string, period: string) => `${name} ${period}`,
    chartUnavailable: "차트를 불러올 수 없습니다.",
    chartEmpty: "아직 쌓인 봉이 없습니다.",
    /** 5분봉은 실시간 집계부터 쌓인다 — 숨기지 않는다(FR-46) */
    coverage: (days: number) => `5분봉은 ${days}거래일치가 쌓였어요`,
    adjusted: "일봉은 수정주가 기준",
    /** 국내 주식 코치 판단(F011 슬라이스 4) — 장기만 · 국내 주식 표본만. 전망은 아직(슬라이스 5) */
    /** 2026-11-10 국내 단타 개방(`ADR-010` v2) — 단타 채점 기준(다음 거래일 종가)은 원장 채점이 들어갈 때(`SRV-REQ-040` FR-63) 이 문장에 더한다 */
    coachNote: "국내 주식은 국내 주식 판단 기록으로만 채점해요",
  },

  /** 국내 주식 탭 지수 요약(F011 슬라이스 6 · FR-48) — 값 · 등락 · 종목 수 사실만. 방향 해석 문구 없음 */
  indices: {
    regionLabel: "국내 지수",
    breadth: (up: number, down: number) => `상승 ${up.toLocaleString("ko-KR")} · 하락 ${down.toLocaleString("ko-KR")}`,
    /** 스크린리더용 — 화면은 숫자와 부호만 쓴다 */
    breadthLabel: (up: number, flat: number, down: number) =>
      `상승 ${up}종목, 보합 ${flat}종목, 하락 ${down}종목`,
    stale: "지연",
    staleTitle: "지수 제공이 늦어져 마지막으로 받은 값이에요",
    asOf: (when: string) => `${when} 기준`,
  },

  /** 상세 투자자 순매수(F011 슬라이스 6 · FR-29) — 매수 − 매도 사실만. "수급 좋다" 같은 해석 문구 없음 */
  investors: {
    heading: "투자자별 순매수",
    caption: (days: number) => `최근 ${days}거래일 · 순매수 금액 = 매수 − 매도`,
    columns: { date: "날짜", individual: "개인", foreign: "외국인", institution: "기관" },
    totalRow: (days: number) => `${days}거래일 합계`,
    empty: "아직 모인 기록이 없어요. 개장일 저녁 6시 뒤에 채워져요.",
    unavailable: "투자자별 순매수를 잠시 볼 수 없습니다.",
    collectedAt: (when: string) => `${when} 수집 · 개장일 저녁에 하루 한 번 모아요`,
    quantity: (shares: string) => `${shares}주`,
  },

  /** 장중 프로그램 매매(F016 단계 B · FR-5) — 오늘 누적 사실만(매수 − 매도). 해석 · 방향 문구 없음 */
  programToday: {
    label: "오늘 프로그램 순매수",
    asOf: (time: string) => `${time} 기준`,
    /** 스크린리더 · 마우스 — 매수 · 매도 금액과 수량 */
    detail: (buy: string, sell: string, shares: string) => `매수 ${buy} · 매도 ${sell} · 순매수 ${shares}주`,
  },

  /** 상세 오늘 소식(F016 단계 B · FR-4) — 시황 · 공시 **제목만**(원천에 본문 · 링크가 없다). 원인 단정 문구 없음 */
  news: {
    heading: "오늘 소식",
    recentHeading: "최근 소식",
    recentNote: "오늘 걸린 소식이 아직 없어 최근 7일 소식을 보여 줘요.",
    caption: "시황 · 공시를 모아요. 누르면 찾은 기사 본문을 함께 보여 줘요.",
    kind: { news: "시황", disclosure: "공시" },
    empty: "최근 7일 동안 이 종목에 걸린 소식이 없어요.",
    unavailable: "오늘 소식을 잠시 볼 수 없습니다.",
    collectedAt: (when: string) => `${when}까지 받은 소식`,
  },

  /** 상세 호가 10단계(F011 슬라이스 6b · FR-28) — 잔량 사실만. "매수세 우위" 같은 해석 문구 없음 */
  orderbook: {
    heading: "호가",
    columns: { ask: "매도 잔량", price: "호가", bid: "매수 잔량" },
    total: "총잔량",
    asOf: (when: string) => `${when} 기준`,
    stale: "지연",
    staleTitle: "호가를 새로 받지 못해 마지막으로 받은 값이에요",
    unavailable: "호가를 잠시 볼 수 없습니다.",
    pending: "호가를 받고 있어요.",
    empty: "지금은 호가가 없습니다.",
    /** 스크린리더용 — 화면은 막대 길이와 숫자로 보인다 */
    rowLabel: (side: "ask" | "bid", level: number, price: string, quantity: string) =>
      `${side === "ask" ? "매도" : "매수"} ${level}호가 ${price}원, 잔량 ${quantity}주`,
    current: "현재가",
  },

  /** 시간외 단일가(F011 슬라이스 6b · FR-27) — 정규장 현재가와 따로 한 줄 */
  afterHours: {
    label: "시간외 단일가",
    asOf: (when: string) => `${when} 기준`,
  },
} as const;
