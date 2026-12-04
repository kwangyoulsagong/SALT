/** 코치 슬라이스가 소유하는 쿼리 키. 슬라이스 밖에서 만들지 않는다. */
export const coachQueryKeys = {
  /**
   * 종목 판단. **모드가 키에 없다** (`FE-REQ-028` FR-81) — 응답에 두 모드가 다 있어서
   * 모드 전환은 같은 캐시를 다르게 읽을 뿐이다.
   */
  symbol: (symbol: string) => ["coach", "symbol", symbol] as const,
  /** 점검 — 방향(사기 전 · 팔기 전)마다 다른 응답이라 키에 있다. 문턱 · 기저율은 하루 1회, 시세만 움직인다 */
  tradeCheck: (symbol: string, side: "buy" | "sell") => ["coach", "trade-check", symbol, side] as const,
  /** 종목 판단 전체 — 기본 모드를 저장하면 버린다(주소에 모드가 없을 때 서버가 고른 모드가 바뀐다) */
  symbolAll: () => ["coach", "symbol"] as const,
  /** 코치 리포트. 재생성이 끝나면 이 키만 무효화한다 */
  report: () => ["coach", "report"] as const,
  generationStatus: () => ["coach", "generation-status"] as const,
  /**
   * 한 장 패널(F017 v4 1d) — 칸 일곱이 한 응답. 거래를 저장하면 내 기준이 바뀌니 `plans` 와 같이 버린다
   */
  panel: (symbol: string) => ["coach", "panel", symbol] as const,
  /** 지난 날 해설 — 그날 원문은 바뀌지 않고 "그 뒤 등락"만 움직인다. 사용자 행동으로 버리지 않는다 */
  explanationHistory: (symbol: string, mode: "scalp" | "long_term") => ["coach", "explanation-history", symbol, mode] as const,
  /** 판단 피드백 이유 목록 — 서버 상수라 사람 · 종목마다 같다 */
  feedbackReasons: () => ["coach", "feedback-reasons"] as const,
  /** 패널 전체 — 매입가 숨김을 바꾸면 모든 종목 패널의 내 기준이 바뀐다 */
  panelAll: () => ["coach", "panel"] as const,
  /** 주요 사건(거시 일정) · 과거 반응. 배치가 하루 1회 만든다 */
  events: (symbol: string) => ["coach", "events", symbol] as const,
  /** 리스크 예산 게이지. 거래 · 예산을 저장하면 무효화한다 */
  riskBudget: () => ["coach", "risk-budget"] as const,
  /** 코치 설정(매입가 숨김 · 기본 모드 · 매도 돌아보는 기간). 저장 응답을 그대로 넣는다 */
  profile: () => ["coach", "profile"] as const,
  /** 종목별 거래 계획. 거래 + 계획을 저장하면 그 종목 키를 무효화한다 */
  plans: (symbol: string) => ["coach", "plans", symbol] as const,
  /**
   * 사이즈 계산(서버 미리보기, `features/record-transaction`). 계산은 저장하지 않지만 보유 · 예산이 바뀌면
   * 결과가 달라진다 — 거래 · 예산 저장 뒤 이 접두사 전체를 버린다
   */
  sizeCheckAll: () => ["coach", "size-check"] as const,
  /** 내 거래 미러. 거래 저장 · 태그 확정 뒤 무효화한다(결과 · 라벨은 배치가 6시간마다 다시 만든다) */
  mirror: () => ["coach", "mirror"] as const,
  /** 국내 주식 미러 — `mirror()` 아래라 거래 저장 · 태그 확정의 미러 무효화가 같이 걸린다 */
  krMirror: () => ["coach", "mirror", "kr-stock"] as const,
  /** 청산별 결과 · 태그. 태그를 확정하면 무효화한다 */
  outcomes: () => ["coach", "outcomes"] as const,
  /** 국내 청산 결과 · 태그 — `outcomes()` 아래라 태그 확정의 무효화가 같이 걸린다 */
  krOutcomes: () => ["coach", "outcomes", "kr-stock"] as const,
  /** 판정 성적표. 채점은 배치가 하루 한 번 — 사용자 행동으로 무효화하지 않는다 */
  scoreboard: () => ["coach", "scoreboard"] as const,
  /** 목표 비중 안내. 보유 · 투자금 · 목표 변동성 · 상한으로 계산된다 — 거래 · 예산을 저장하면 무효화한다 */
  /**
   * 월간 복기. 한 번 만든 복기는 서버가 고치지 않는다(W06) — 태그를 확정해도 무효화하지 않는다.
   * `null` 은 "서버가 고른 지난달"이다
   */
  monthlyReview: (month: string | null) => ["coach", "monthly-review", month ?? "latest"] as const,
  /** 국내판(F011 FR-48) — 코인판과 따로 저장되고 따로 바뀌지 않는다 */
  krMonthlyReview: (month: string | null) => ["coach", "monthly-review", "kr-stock", month ?? "latest"] as const,
  /** 코치 대화(F006) — 묻기가 끝나면 목록 · 그 대화 메시지를 버린다 */
  conversations: () => ["coach", "conversations"] as const,
  messages: (conversationId: string) => ["coach", "conversations", conversationId, "messages"] as const,
  /** 오늘의 브리핑 — 보유 · 위험 · 저장 추천에서. 묻기가 끝나도 그대로(브리핑은 화면을 연 때의 것) */
  briefing: () => ["coach", "briefing"] as const,
  panelLayout: () => ["coach", "panel-layout"] as const,
} as const;
