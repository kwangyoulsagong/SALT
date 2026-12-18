import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

// Accept either GEMINI_API_KEY or GEMINI_FLASH for the Gemini key
if (!process.env.GEMINI_API_KEY && process.env.GEMINI_FLASH) {
  process.env.GEMINI_API_KEY = process.env.GEMINI_FLASH;
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.string().default("4000").transform(Number),
  DATABASE_URL: z.string(),
  /**
   * 토큰 검증(`SRV-REQ-048` FR-8, 서버 S3b 2026-11-12) — **Express 는 토큰을 만들지 않는다.** 발급은 identity(Kotlin), 여기는 검증만.
   * - `IDENTITY_JWKS_URL` — identity 공개키(RS256). 기본값 0 — 서비스 주소는 운영 설정이 정한다
   * - `JWT_SECRET` · `LEGACY_HS_UNTIL` — 옛 HS 토큰(이중 기간). 끝 시각부터 HS 는 401 — 그 뒤 이 둘을 지운다
   */
  IDENTITY_JWKS_URL: z.string().url(),
  JWT_SECRET: z.string(),
  LEGACY_HS_UNTIL: z.coerce.date(),
  LOG_LEVEL: z.string().default("info"),
  GEMINI_API_KEY: z.string().min(10),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash-lite"),
  /**
   * 한국투자증권 Open API — 국내 주식 **시세 조회 전용**(주문 · 계좌 API 는 부르지 않는다, 공통 수용 기준 2).
   * 키가 없으면 국내 주식 시세는 꺼진다(선택값). 실전 도메인이 기본, 모의는 `KIS_BASE_URL` 로 바꾼다.
   */
  // 빈 값(`KIS_APP_KEY=`)은 "없음" 이다 — `min(1)` 만 두면 빈 줄 하나가 서버 기동을 막는다(F011 FR-6: 꺼진 채 기동)
  // 포털 뉴스 검색 키(기사 본문 — SRV-REQ-054). 없으면 본문 기능만 꺼진다(503 → 화면은 요약 · 원문 링크)
  NAVER_CLIENT_ID: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional()),
  NAVER_CLIENT_SECRET: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional()),
  KIS_APP_KEY: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional()),
  KIS_APP_SECRET: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional()),
  KIS_BASE_URL: z.string().url().default("https://openapi.koreainvestment.com:9443"),
  KIS_WS_URL: z.string().default("ws://ops.koreainvestment.com:21000"),
  /** 국내 주식 시세 수집 유니버스의 시총 상위 N(F011 FR-11) — 관심 종목은 별도로 더한다 */
  /**
   * KIS 호출 출발 상한(건/s). 2026-10-07 실측 — 이 키의 실제 처리량은 설정과 무관하게 약 2건/s 에서 막혔다(동시 1~6 ·
   * 1.8~10건/s). 3 이 6 과 소요 시간이 거의 같고 초과 재시도가 적어 기본값이다. 실전 한도(20건/s, 근거 [약])가 확인되면 올린다.
   * 2026-10-27 장중 10분 창 현재가 초과율: 3건/s 23% · 2건/s 19% · 1.5건/s 21% — 속도로 줄지 않아 3 그대로 둔다(F011 슬라이스 6b).
   * 초과는 5분 전체 갱신 분 머리에 몰린다 — 원인은 미확인
   */
  // 2026-11-11 정정(`SRV-REQ-057` FR-3) — 3 에서 80분 EGW00201 1,087건 · 기동 일봉 50 중 8 실패(11-10). 비우면 모의 주소 1 · 실 주소 3
  // (장중 실측: 1.8 초과 31% → 1 초과 6.5% · 기동 일봉 실패 0)
  // (`kisDefaultRequestsPerSecond`). 위 10-27 실험은 같은 키로 다른 프로세스가 돌던 때일 수 있다 — 초과율은 `kr-provider-metrics` 줄로 다시 잰다
  KIS_REQUESTS_PER_SECOND: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().positive().max(15).optional()),
  /**
   * KIS 동시 대기 호출 상한(`SRV-REQ-057` FR-3) — 비우면 무제한(기본). 2026-11-11 장중 실측(1건/s): 무제한 초과 6.5% · 시세 폴링 170건/10분,
   * 2 → 초과 2.6% · 폴링 112건, 1 → 초과 0 · 폴링이 매분 밀림. 초과는 줄지만 받는 양이 줄어 무제한을 둔다 — 실 키에서 다시 잰다
   */
  KIS_MAX_IN_FLIGHT: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().int().positive().max(20).optional()),
  /**
   * KIS 초과 뒤 감속 창(`SRV-REQ-071`) — `window` 면 초과가 몰린 구간만 간격을 2배로 넓혔다가 약 10건에 걸쳐 설정값으로 돌아온다.
   * 기본 `off`(지금과 같다): 재생 시뮬레이션에서 초과 ≤ 1% 를 받는 양을 안 깎고 내는 안이 모형마다 달라(spec 결정 표) 실측으로 정한다.
   * 켜면 `KIS 10분` 줄 끝에 지금 간격이 붙는다
   */
  KIS_ADAPTIVE_PACING: z.enum(["off", "window"]).default("off"),
  KIS_UNIVERSE_TOP_N: z.coerce.number().int().min(0).max(200).default(50),
  /**
   * 시간외 단일가 수집(F011 FR-27 · `SRV-REQ-040` FR-52)을 돌릴지. 기본 끔 — 앱 키가 모의투자용이라 KIS 가 시간외 단일가를
   * 늘 0 으로 주고(2026-10-29 확인), 실전 키는 계좌가 노출돼 쓰지 않는다(사용자 결정). 켜 두면 평일 16:11~18:01 에
   * 유니버스 × 12회(약 600호출)가 같은 키의 초당 한도(약 2건/s — 요금은 없다)를 차지해 저녁 투자자 · 5분봉 보정 회차가 한도 초과에 더 걸린다. 실전 키를 쓰게 되면 `true`
   */
  KIS_AFTER_HOURS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  /**
   * 국내 주식 탭 요약 띠의 지수 — KIS 업종 코드, 쉼표 구분 · 설정 순서 = 화면 순서(F011 FR-48). 0001 코스피 · 1001 코스닥 ·
   * 2001 코스피 200. 이름을 모르는 코드는 조립 지점(`parseKrSummaryIndices`)이 버린다. 비우면 요약 띠가 없다
   */
  KIS_SUMMARY_INDICES: z.string().default("0001,1001"),
  /**
   * 국내 탭 요약 띠(`SRV-REQ-042`) — 대표 지수 · 작은 칸 앞자리 지수(쉼표 구분). 나머지 칸은 수집 유니버스 순서(보유 → 관심 →
   * 시총)로 9칸을 채운다. 여기 적은 지수는 조립 지점이 수집 대상(`KIS_SUMMARY_INDICES`)에 더한다 — 분 기록이 쌓이게
   */
  KR_SUMMARY_FEATURED: z.string().default("0001"),
  KR_SUMMARY_ITEMS: z.string().default("1001"),
  /** 국내 요약 태그 `wide_move` 임계(전일 대비 변동률 %, 절댓값) — 코인 임계와 따로 둔다(시장이 다르다) */
  KR_SUMMARY_WIDE_MOVE_RATE: z.coerce.number().positive().default(5),
  /**
   * "왜 움직였나" 카드 조건(F016 단계 C · `SRV-REQ-051` FR-8) — |등락| ≥ max(MOVE_CARD_MIN_RATE %, MOVE_CARD_K × 평소 하루 변동 σ) 또는
   * 그날 VI · 시장 조치 · 정지 · 경보. 국내 · 코인 같은 값(σ 가 시장 차이를 담는다). 기본값은 분포를 보고 정했다(체크리스트 `F016-C`)
   */
  MOVE_CARD_K: z.coerce.number().positive().default(2.5),
  MOVE_CARD_MIN_RATE: z.coerce.number().positive().default(3),
  /**
   * 국내 시황 제목 광고성 패턴(F016 단계 B · `SRV-REQ-051` FR-1) — 정규식 하나(`|` 로 묶음, 대소문자 무시). 맞으면 행은 남기고 "오늘 소식"에서만
   * 뺀다. 2026-11-06 표본(삼성전자 하루 40건 중 1건 — "시장 역전의 기회, 이 정보 하나로 결정!!")에서 시작한 값이라 1주 표본 뒤 다시 본다.
   * 빈 값이면 거르지 않는다. 틀린 정규식이면 기동이 멈춘다(조용히 다 통과시키지 않게)
   */
  KR_NEWS_PROMO_PATTERNS: z
    .string()
    .default("!!|리딩\\s*방|무료\\s*(공개|추천|상담|체험)|이 정보 하나로|선착순|카톡\\s*방|텔레그램|급등주\\s*(공개|포착|추천)")
    .refine((v) => {
      try {
        new RegExp(v, "i");
        return true;
      } catch {
        return false;
      }
    }, "정규식이 아닙니다"),
  /**
   * 국내 주식 위탁 수수료 **한쪽**(비율, 유관기관 제비용 포함) — 코치 판단 채점의 적중 경계 · 기저율 · 사이즈 계산(F011 FR-44).
   * 증권사가 바뀌면 이 값만 바꾼다. 기본 0.000186 = 비대면 기본 0.015% + 유관기관 약 0.0036%. 매도 거래세는 env 가 아니라
   * 매도일로 정해지는 도메인 표(`KR_STOCK_SELL_TAX`)다 — 2026-10-26 까지는 둘을 합친 왕복 `KR_STOCK_ROUND_TRIP_FEE_RATE`(0.0023)였다
   */
  KR_STOCK_COMMISSION_RATE_PER_SIDE: z.coerce.number().min(0).max(0.01).default(0.000186),
  /**
   * 국내 주식 로고 — logo.dev **퍼블리셔블** 키(`pk_…`, 브라우저에 실려도 되는 키). 없으면 로고 없이 이니셜(F011 FR-47).
   * 비밀 키(`sk_…`)를 넣지 않는다 — 로고 주소에 실려 화면으로 나간다
   */
  /**
   * DART 오픈API 인증키(opendart.fss.or.kr) — 국내 주식 로고를 회사 도메인으로 찾을 때 홈페이지(`hm_url`)를 받는다. 없으면 티커 조회만
   * (원본이 작은 종목은 이니셜). 서버 밖으로 나가지 않는다
   */
  DART_API_KEY: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional()),
  /**
   * GitHub 토큰(선택, 권한 없는 읽기 전용이면 충분) — 코인 공식 원천의 릴리스 목록(`SRV-REQ-264`). 없으면 인증 없이 부른다(한도 시간당 60 —
   * 원천 17곳 × 6시간마다면 남는다). 서버 밖으로 나가지 않는다
   */
  GITHUB_TOKEN: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional()),
  KR_LOGO_DEV_TOKEN: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().startsWith("pk_", "logo.dev 퍼블리셔블 키(pk_)만 넣는다").optional(),
  ),
  /**
   * 코치 수동 재생성 쿨다운(초) — `SRV-REQ-024` FR-82 **설정값**. 기본 5분(FR-80).
   * 워커 생성에는 걸리지 않는다(FR-83).
   */
  COACH_REGENERATE_COOLDOWN_SECONDS: z.coerce.number().int().positive().default(300),
  /**
   * 투자 화면 시장 요약 띠의 종목(쉼표 구분, 첫 심볼이 대표, 나머지는 화면에서 3줄씩 열) — `SRV-REQ-036`. **코드 상수 금지** —
   * 무엇을 요약할지는 화면 배포 없이 바꿀 수 있어야 한다.
   */
  MARKET_SUMMARY_SYMBOLS: z
    .string()
    .default("BTC,ETH,XRP,SOL,DOGE,ADA,TRX,SUI,AVAX,LINK")
    // 빈 칸 · 중복은 버리고 대문자로 맞춘다. 비면 기동을 막는다 — 요약할 것이 없는 설정은 오타다
    .transform((raw) =>
      Array.from(
        new Set(
          raw
            .split(",")
            .map((symbol) => symbol.trim().toUpperCase())
            .filter((symbol) => symbol !== "")
        )
      )
    )
    .pipe(z.array(z.string()).min(1)),
  /**
   * 추적 자산 상한 — 보유가 아닌 관심 종목 수(`FEATURE-000` FR-41 · `SRV-REQ-008` FR-81). **코드 상수 금지**, 기본 10.
   * 낮추면 이미 넘은 사용자의 관심 종목을 지우지 않고 새 등록만 막는다(FR-85)
   */
  TRACKED_ASSET_LIMIT: z.coerce.number().int().positive().default(10),
  /**
   * 코인 판단 대상 고정 유니버스(`SRV-REQ-068`) — 그날(UTC) 처음 고른 **거래대금 상위 N**(일봉 `CRYPTO_JUDGMENT_MIN_DAILY_BARS` 이상)을
   * 관심 · 보유와 합쳐 판단 원장 · 스냅샷 · 심리 계산 대상으로 쓴다. 관심 · 보유만 보던 때 둘 다 비자 원장 코인 행이 11-20 뒤로 0 이었다.
   * 30 = `rule-ic@1` 사전등록의 업비트 체결 대리 유니버스(거래대금 상위 30) · 라이브 IC 의 날짜당 최소 20 종목보다 크게. 0 이면 끔(관심 · 보유만)
   */
  CRYPTO_JUDGMENT_UNIVERSE_TOP_N: z.coerce.number().int().min(0).max(100).default(30),
  /** 유니버스에 드는 최소 일봉 수 — `rule-ic@1` 의 "상장 60일이 지난 종목"(`salt-forecast` `MIN_AGE_DAYS`)과 같은 문턱 */
  CRYPTO_JUDGMENT_MIN_DAILY_BARS: z.coerce.number().int().min(1).max(400).default(60),
  /** 코인 판단 유니버스에서 빼는 종목(쉼표) — 스테이블코인. 가격이 묶여 판단 · 심리가 뜻이 없다(`SRV-REQ-068`, 2026-12-02) */
  CRYPTO_JUDGMENT_EXCLUDE: z
    .string()
    .default("USDT,USDC,USDS,USDE,DAI,FDUSD,TUSD,PYUSD,USD1")
    .transform((v) => v.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean)),
  /**
   * 저장된 시장 심리를 판단 재료로 쓰는 최대 나이(분, `SRV-REQ-069`). 넘으면 **없는 재료**(`missing: sentiment`) — 옛 값을 쓰지 않는다.
   * 심리는 매시 계산하니(`crypto-sentiment-refresh`) 120 = 한 회차를 놓쳐도 이어지고 두 회차를 놓치면 빈다. 정기 계산도 이보다
   * 오래된 저장 시세로는 계산하지 않는다
   */
  SENTIMENT_MAX_AGE_MINUTES: z.coerce.number().int().min(10).max(1440).default(120),
  /**
   * 대량 체결을 판단 재료로 쓰는 최대 나이(시간, `SRV-REQ-251`). 넘은 체결은 **없는 재료**(`missing: whale_flow`).
   * 24 = 단타 관찰 기간(24시간)이자 규칙 IC 사전등록(`rule-ic@1`)이 대리로 잰 창(직전 1일)
   */
  WHALE_MAX_AGE_HOURS: z.coerce.number().int().min(1).max(168).default(24),
  /**
   * 포트폴리오 리스크 레이더(F006 G절 FR-73 · `SRV-REQ-028` FR-82) — 축 정의 · 상한은 여기 한 곳(코드 상수 0).
   * 점수는 0~100. 집중도 · 뉴스는 % 그대로, 변동성 · 낙폭은 "만점 기준" 대비. 상한 = 그 점수 이상이면 넘음.
   * 첫 값: 집중도 60 은 스토리보드 그대로, 나머지는 판단값(2026-11-18) — 연율 변동성 80% · 낙폭 50% 를 100 점으로
   */
  PORTFOLIO_RADAR_CONCENTRATION_LIMIT: z.coerce.number().positive().max(100).default(60),
  PORTFOLIO_RADAR_VOLATILITY_FULL_SCALE_PCT: z.coerce.number().positive().default(80),
  PORTFOLIO_RADAR_VOLATILITY_LIMIT: z.coerce.number().positive().max(100).default(60),
  PORTFOLIO_RADAR_DRAWDOWN_FULL_SCALE_PCT: z.coerce.number().positive().default(50),
  PORTFOLIO_RADAR_DRAWDOWN_LIMIT: z.coerce.number().positive().max(100).default(60),
  PORTFOLIO_RADAR_NEWS_LIMIT: z.coerce.number().positive().max(100).default(40),
  /** 뉴스 축 — 종목 하나가 들어가려면 감성 붙은 기사 몇 건 이상 · 그 종목들이 평가금의 몇 % 이상이어야 값을 내나 */
  PORTFOLIO_RADAR_NEWS_MIN_ARTICLES: z.coerce.number().int().positive().default(3),
  PORTFOLIO_RADAR_NEWS_MIN_COVERAGE_PCT: z.coerce.number().positive().max(100).default(50),
  /** 창(일) — 30일 수익률 · 변동성 30 · 낙폭 90 · 뉴스 7(FR-82 정의). 변동성은 하루 수익률 20개 이상일 때만 */
  PORTFOLIO_RETURN_DAYS: z.coerce.number().int().positive().default(30),
  PORTFOLIO_VOLATILITY_DAYS: z.coerce.number().int().positive().default(30),
  PORTFOLIO_VOLATILITY_MIN_DAYS: z.coerce.number().int().positive().default(20),
  PORTFOLIO_DRAWDOWN_DAYS: z.coerce.number().int().positive().default(90),
  PORTFOLIO_NEWS_DAYS: z.coerce.number().int().positive().default(7),
  /** 평가금 흐름이 수량 복원에 읽는 거래 상한 — 넘으면 `degraded`(수기 입력이라 수백 건 이하) */
  PORTFOLIO_TIMELINE_LIMIT: z.coerce.number().int().positive().default(5000),
  /** 요약 태그 `wide_move` 임계(전일 대비 변동률 %, 절댓값 — 코인도 업비트 전일 종가 대비) */
  MARKET_SUMMARY_WIDE_MOVE_RATE: z.coerce.number().positive().default(5),
  /**
   * 전망 배치(`salt-forecast/ops/daily.sh`)를 서버가 부팅 · 매시 걸어 줄지 — F008 `FC-REQ-004`.
   * 사용자 결정(2026-09-23) "서버 키면 자동으로". 기본은 개발 환경에서만 켠다. 배치가 스스로 "20시간 안에 성공했으면 건너뜀"을 판단한다.
   */
  FORECAST_RUNNER_ENABLED: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  /** 기본: 서버 작업 디렉터리 기준 `../salt-forecast/ops/daily.sh` */
  FORECAST_RUNNER_SCRIPT: z.string().optional(),
  /**
   * LLM 비용 상한 덮어쓰기(F010 슬라이스 7 · `SRV-REQ-025` FR-62). 비우면 코드 기준(`DEFAULT_LLM_BUDGET`) —
   * 지난 24시간 전체 시도 · 전체 토큰(`LLM_DAILY_*`). ~~사용자 시도 `LLM_USER_DAILY_CALL_LIMIT`~~ · ~~`COACH_LLM_LOCAL_USERS`~~ 는
   * 2026-11-11 지웠다 — 해설이 배치 하나가 돼 사람마다 세거나 고를 일이 없다(`SRV-REQ-053` FR-3)
   */
  /**
   * 해설 LLM 다듬기 켜기(`SRV-REQ-037` FR-16 · FEATURE-008 FR-45). 기본 켜짐 — 지금 동작(Gemini) 그대로. `off` 면 템플릿만.
   * 블라인드 A/B(2026-11-02, 독립 평가자 3 다수결 템플릿 20/20)는 끄는 근거였지만, 사용자 결정(같은 날)으로 다듬기 계층은
   * 로컬 CLI(Claude · Codex) / Gemini 로 나눠 남긴다 — 라우팅은 `SRV-REQ-050`
   */
  COACH_EXPLAIN_LLM: z.enum(["on", "off"]).default("on"),
  /**
   * 오늘 등락 한 줄(③ — F016 단계 D · `SRV-REQ-052` FR-7 · `ADR-009` §4). `off` 면 배치 0 · 읽기 `disabled` — ①②(분해 · 사실)는 그대로.
   * 켜는 조건이 아니라 끄는 스위치다(2026-11-06 사용자 결정 — 품질은 쓰면서 잰다, `FC-REQ-027`)
   */
  MOVE_SUMMARY: z.enum(["on", "off"]).default("on"),
  /**
   * 다듬기 로컬 CLI(`SRV-REQ-050` FR-2) — `auto` 는 PATH 에서 `claude` → `codex`. `off` 면 전부 Gemini.
   * 배포 컨테이너엔 CLI 가 없어 감지 실패 → Gemini(`OPS-001`)
   */
  COACH_LLM_LOCAL: z.enum(["auto", "claude", "codex", "off"]).default("auto"),
  /** CLI 기본 모델을 덮는다(선택) */
  COACH_LLM_LOCAL_MODEL: z.string().min(1).optional(),
  LLM_DAILY_CALL_LIMIT: z.coerce.number().int().positive().optional(),
  LLM_DAILY_TOKEN_LIMIT: z.coerce.number().int().positive().optional(),
  /**
   * 가격 전망을 볼 수 있는 계정(쉼표 구분 이메일) — `ADR-003` 소유자 전용. **코드 상수 금지.**
   * 비우면 아무도 못 본다(되돌리기 — ADR-003 §5).
   */
  /**
   * 판단 성적에 **합성 표본(시드)도 셀지** — F009 슬라이스 0 C06 (`DB-REQ-017` FR-60). 기본 끔.
   * 로컬에서 `npm run judgments:seed` 로 게이트를 열어 렌더 경로를 볼 때만 켠다. **운영에서 켜면 기동을 막는다** —
   * 지어낸 실적이 추천을 여는 길을 설정 한 줄로도 열 수 없어야 한다.
   */
  JUDGMENT_COUNT_SYNTHETIC: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  FORECAST_OWNER_EMAILS: z
    .string()
    .default("")
    .transform((raw) => raw.split(",").map((email) => email.trim()).filter((email) => email !== "")),
});

const parsedEnv = envSchema.parse(process.env);

/**
 * KIS 출발 상한 기본값 — 모의 서버(`openapivts`)는 1(11-11 장중 실측: 1.8 이면 초과 31%, 1 이면 6.5% — 받은 양은 같은 수준),
 * 실 서버는 3(실전 한도 20건/s — 근거 약해 보수적으로).
 * 한도가 앱 키 단위라 정확한 값은 실측 · 설정이 정한다(`SRV-REQ-057` FR-3)
 */
export const kisDefaultRequestsPerSecond = (baseUrl: string): number =>
  new URL(baseUrl).hostname.includes("openapivts") ? 1 : 3;

if (parsedEnv.NODE_ENV === "production" && parsedEnv.JUDGMENT_COUNT_SYNTHETIC) {
  throw new Error("JUDGMENT_COUNT_SYNTHETIC 는 운영에서 켤 수 없다 — 합성 표본이 판단 게이트를 연다");
}

export const env = {
  ...parsedEnv,
  KIS_REQUESTS_PER_SECOND: parsedEnv.KIS_REQUESTS_PER_SECOND ?? kisDefaultRequestsPerSecond(parsedEnv.KIS_BASE_URL),
  FORECAST_RUNNER_ENABLED: parsedEnv.FORECAST_RUNNER_ENABLED ?? parsedEnv.NODE_ENV === "development",
};
