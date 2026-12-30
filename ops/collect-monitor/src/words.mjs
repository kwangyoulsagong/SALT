// 판정 문장의 말(OPS-006-05) — 원천 이름(예측 점검 주제 · 작업 이름 · 3종 칸 · 상태 낱말)을 사람 말로 바꾸는 사전 한 곳.
// 화면 · CLI · 알림이 같은 문장을 읽는다(판정 결과에 이미 사람 말로 들어간다). 사전에 없는 이름은 원래 이름 그대로 둔다.

/** 예측 점검(forecast.ops_check) 주제 */
export const SUBJECT = {
  "ledger:judgment_ledger": "판단 원장",
  "ledger:target_weight_live": "목표 비중 원장",
  "personal_coverage:household_landing": "가계부 착지 덮임",
  "personal_coverage:savings_reach": "저축 도달 덮임",
  backfill_whale: "대형 체결 백필",
  daily: "매일 배치",
  events: "사건 표",
  ingest_kr_stock: "국내 주식 수집",
  ingest_market: "시장 지표 수집",
  ingest_prices: "업비트 일봉",
  ingest_prices_1h: "업비트 1시간봉",
  kr_daily: "국내 일봉",
  kr_volatility: "국내 변동성",
  market_regime: "시장 국면",
  news: "뉴스",
  rule_ic: "규칙 IC",
  signals: "신호",
  target_weight_live: "목표 비중",
  volatility: "변동성",
};

/** 예측 점검 상태 낱말 */
export const STATUS = { ok: "정상", never: "한 번도 안 돎", late: "늦음", overdue: "기한 지남", failed: "실패", missing: "빠짐", due: "마감 전" };

/** 실행 원장(collector_run) 작업 이름 */
export const JOB = {
  "coach-trade-decisions": "코치 판단 원장",
  "coach-triad-gaps": "3종 빈칸",
  "crypto-sentiment-refresh": "코인 심리",
  "explanation-snapshots": "해설 스냅샷",
  "kr-calendar-sync": "국내 장 달력",
  "kr-full-daily-candles": "국내 전 종목 일봉",
  "kr-index-daily": "국내 지수 일별",
  "kr-index-ticks-prune": "지수 분 기록 정리",
  "kr-investor-flows": "투자자 동향",
  "kr-logo-resolve": "종목 로고",
  "kr-market-status": "국내 지수 · VI",
  "kr-master-sync": "종목 마스터",
  "kr-minute-bars": "국내 5분봉",
  "kr-move-sources-prune": "움직임 원인 정리",
  "kr-news-backfill": "국내 제목 백필",
  "kr-news-titles": "국내 제목",
  "kr-program-flows": "프로그램 매매",
  "kr-provider-metrics": "KIS 호출 지표",
  "kr-quote-poll": "국내 현재가",
  "kr-realtime": "국내 실시간",
  "kr-sector-indices": "업종 지수",
  "kr-sector-indices-close": "업종 지수 마감",
  "kr-slotless-minute-bars": "빈 칸 5분봉",
  "kr-universe-joiners": "새로 든 종목",
  "market-price-update": "코인 시세 갱신",
  "market-sync": "코인 종목 목록",
  "move-cause-snapshot": "원인 스냅샷",
  "news-ai-body": "AI 본문",
  "news-crawl": "뉴스 크롤",
  "news-dart": "DART 공시",
  "news-dart-earnings": "DART 실적",
  "news-dart-refetch": "DART 다시 받기",
  "news-gap-refill": "뉴스 빈칸 채우기",
  "panel-cell-check": "패널 칸 실측",
  "price-history-catchup": "봉 따라잡기",
  "price-history-collect": "봉 수집",
  "price-history-purge": "봉 정리",
  "technical-indicators": "기술 지표",
  "universe-snapshot": "유니버스 스냅샷",
  "whale-trades-collect": "대형 체결",
};

/** 3종 결함 칸 — `crypto.long_term` */
const MARKET = { crypto: "코인", kr_stock: "국내" };
const MODE = { long_term: "장기", scalp: "단타" };

const kstOfIso = (iso) => {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? iso : new Date(t + 9 * 3_600_000).toISOString().slice(5, 16).replace("T", " ");
};
/** 글 안의 ISO 시각(`2026-12-08T00:00:00+00:00` · `…Z`)을 서울 `12-08 09:00` 으로 */
export const kstTimes = (s) => String(s).replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})/g, kstOfIso);

/** ISO 시각 → 서울 `2026-08-06 03:47` — 해가 걸리는 자리(백필 위치) */
export const kstFull = (iso) => {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? String(iso) : new Date(t + 9 * 3_600_000).toISOString().slice(0, 16).replace("T", " ");
};

export const jobName = (j) => JOB[j] ?? j;

/** 예측 점검 한 줄 — `판단 원장 빠짐 — 최근 7일 중 2일 없음(11-30, 12-01)` */
export const opsCheckLine = ({ subject, status, detail }) =>
  `${SUBJECT[subject] ?? subject} ${STATUS[status] ?? status}${detail ? ` — ${kstTimes(detail)}` : ""}`;

/** 3종 결함 로그 꼬리 — `crypto.long_term 0/30 · … · 합 0` → `코인 장기 0/30 · …`(합은 앞에 따로 쓰므로 뺀다) */
export const triadLine = (raw) =>
  String(raw)
    .replace(/\s*·\s*합 \d+\s*$/, "")
    .replace(/\b(crypto|kr_stock)\.(long_term|scalp)\b/g, (_, m, k) => `${MARKET[m]} ${MODE[k]}`);

/** 분 → `45분` · `2시간 30분` · `4시간` · `3일` */
export const dur = (min) => {
  if (min == null) return "—";
  if (min < 90) return `${Math.round(min)}분`;
  // 이틀 안은 시간 + 분 — 반올림하면 150분이 "3시간"이 되어 문턱(2 · 4시간) 사이 위치가 틀려 보였다
  if (min < 2880) {
    const h = Math.floor(min / 60);
    const m = Math.round(min - h * 60);
    return m === 60 ? `${h + 1}시간` : m ? `${h}시간 ${m}분` : `${h}시간`;
  }
  return `${Math.round(min / 1440)}일`;
};
