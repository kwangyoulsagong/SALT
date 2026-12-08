# 보안 · 소스 약관 · 소유자 전용

## 1. 소스 표 (새 소스는 여기 한 줄이 먼저다)

| 소스 | 용도 | 키 | 무료 한도 | 약관 메모 | 상태 |
|---|---|---|---|---|---|
| 업비트 공개 API | 코인 시세 · 체결 · 일봉 · **1시간봉**(`short-direction@1` — 2024-11 백필 1회 약 2.6만 요청 · 매시 증분 약 300요청, 2026-11-11) | 없음 | 초당 제한 — 서버와 같은 IP 를 나눠 써 `Remaining-Req` 를 본다 | 공개 시세 | 서버에 이미 있음 |
| OpenDART DS005 · DS004 | 자사주 취득/처분 결정 · 임원 · 주요주주 소유 보고 | `FORECAST_DART_API_KEY` | 약 2만 건/일 | 공공 공시 | 예정(슬라이스 20) |
| SEC EDGAR `data.sec.gov` | Form 4 · 8-K · 10-Q 자사주 표 · 13F | 없음, **User-Agent(이름+이메일) 필수** | 초당 10 — 넘으면 IP 10분 차단 | 공공 | 예정(슬라이스 20) |
| Finnhub 회사 뉴스 | 외신 | `FORECAST_FINNHUB_API_KEY` | 분당 60 | 표시 조건 확인 전까지 **피처 전용** | 예정(슬라이스 21) |
| GDELT | 외신 대량 | 없음 | — | 공개 | 후보 |
| 온체인 거래소 입출금 | 고래 | — | Whale Alert 무료 API 없음. Arkham 무료 약관 미확인 → 공개 익스플로러 + 거래소 주소 라벨 직접 집계 | 후보 |
| Alpaca Market Data 무료 | 미국 일봉(SIP 15분 지연 · 2016~) · IEX 실시간 | `FORECAST_ALPACA_KEY_ID` · `_SECRET` | 분당 200 · 실시간 30종목 | **개인 사용 · 재배포 금지 → 소유자 전용**. 브로커라 데이터 클라이언트만 | **TBA** |
| Tiingo 무료 | 미국 일봉 2016 이전 1회 백필 | `FORECAST_TIINGO_API_KEY` | 월 500종목 | 개인 사용 | **TBA** |
| FINRA 공매도 잔고 | 공매도 | — | — | 공공 | **TBA** |
| FRED · ALFRED | 금리 · 환율 · 지수 · CPI · VIX | `FORECAST_FRED_API_KEY` | 분당 120 | 공공(일부 시리즈 저작권 표기 — 지수는 표시 전 확인) | 슬라이스 16b |
| FRED 발표 일정 `release/dates` | CPI(10) · 고용보고서(50) 발표일 — 미래 예정일 포함 | `FORECAST_FRED_API_KEY` | 위와 같음 | 공공 | 슬라이스 22 |
| 연준 FOMC 일정 페이지 `federalreserve.gov/monetarypolicy/fomccalendars.htm` | FOMC 결정일 | 없음. User-Agent 는 서비스 이름만(개인 정보 싣지 않음) | 하루 1회 | 공공(미 정부 저작물) · HTML 구조가 바뀌면 0건 → 실패로 기록 | 슬라이스 22 |
| 한국은행 「통화정책방향 결정회의」 연도별 페이지 `bok.or.kr/portal/singl/crncyPolicyDrcMtg/listYear.do?pYear=` | 금통위 결정일(2021~ · 다음 해는 공표 뒤) | 없음. User-Agent 는 서비스 이름만 | 명시 한도 없음 → 하루 1회 · 초당 1(연도 7쪽) | 공공 · HTML 구조가 바뀌면 0건 → 실패로 기록 | 슬라이스 24 |
| 국가데이터처 보도계획(`mods.go.kr/newsPln.es`, 올해 전체 · POST) · 물가 보도자료 게시판(`board.es?bid=213`, 과거 게시일) | 소비자물가동향 보도일 · 시각 | 없음 | 명시 한도 없음 → 하루 1회 · 초당 1(11쪽) | 공공 · 게시일이 수정일로 바뀐 행이 있다 → 범위 검사로 거르고 버린 수를 로그에 | 슬라이스 24 |
| 한국은행 ECOS `StatisticSearch` | 소비자물가지수 901Y009 총지수(월, 1965~ · 기준 2020=100) — 저축 오늘 돈(원/달러는 ECB 로 대체) | `FORECAST_ECOS_API_KEY`(URL 경로 — 오류 · 로그에 URL 0) | 일 한도 → 하루 1요청 · 초당 1 | 공공 · available_at = 국가데이터처 보도 시각(없으면 다음 달 15일) · 기준 개편은 통째 교체 | O4 2026-11-18 |
| 한국은행 ECOS `StatisticSearch` | 코스피 PER(901Y014 · 1110000) · 배당수익률(1100000) 월 2004~ · 코스피 지수(802Y001 · 0001000) 일 1995~ — 밴드 적립(`FC-REQ-029`). KRX 정보데이터시스템은 이용약관 제10조(자동 수집 금지)라 쓰지 않는다 | `FORECAST_ECOS_API_KEY` | 하루 3요청 · 초당 1 | 공공 · 화면 표시(출처 "한국은행 ECOS") · available_at 월값 = 말일 + 50일 · 일값 = 다음 날 00:00 UTC · 통째 교체 | F003 v2 2026-11-19 |
| 바이낸스 선물 공개 API | 펀딩비 · 미결제약정 | 없음 | 가중치 한도 | 공개 시세. **미결제약정 이력 30일** | 슬라이스 16b |
| 바이낸스 현물 공개 API `api/v3/klines` · `exchangeInfo?symbolStatus=TRADING` | 현물 일봉(김치 프리미엄) — **업비트 ∩ 선물 ∩ 현물 거래 중**만(선물 전용 종목은 400, `FC-REQ-030`) | 없음 | 가중치 한도 · 선물과 같은 pacer | 공개 시세 | 슬라이스 16b |
| DefiLlama | 스테이블코인 발행량 | 없음 | — | 공개 | 슬라이스 16b |
| ECB 기준 환율(Frankfurter `api.frankfurter.dev`) | 원/달러 — 김치 프리미엄 분모 | 없음 | 명시 한도 없음 → 하루 1요청 · 초당 1 | 공공(ECB 기준 환율 재사용 허용) · 영업일 16:00 CET 공표 → available_at 다음 날 00:00 UTC | 슬라이스 23 |
| 공포탐욕 지수 `api.alternative.me/fng` | 크립토 공포탐욕 전체 이력(2018-02~) — 규칙 IC | 없음 | 명시 한도 없음 → 하루 1요청 | 공개 · 출처 표기 요청 — **피처 · 채점 전용**(화면 표시는 서버가 이미 같은 원천을 쓴다) | 슬라이스 F010-1 |
| 바이낸스 공개 덤프 `data.binance.vision` | 현물 aggTrades 일 파일 → 대형 체결 하루 합(원문 저장 안 함) | 없음 | 명시 한도 없음 → 동시 6 · 1년 1회 백필 | 공개 시장 데이터 · `.CHECKSUM` 대조 | 슬라이스 F010-1 |
| Deribit 공개 API `public/get_volatility_index_data` | DVOL(BTC · ETH 30일 내재 변동성) 1D 이력(2021-03-24~) — 사전등록 `dvol-sigma@1` | 없음 | 비인증 크레딧 한도 → 초당 2 · 하루 1회 증분 | 공개 시장 데이터 · **피처 · 채점 전용**(화면 표시 없음) | 슬라이스 F010-6 |
| 업비트 공개 API `/v1/market/all?is_details=true` | `market_event` 투자유의 · 주의 5종 — **지금 상태만**(이력 없음) → 매일 스냅샷 | 없음 | 업비트 한도 공유 · 하루 1요청 | 공식 공개 API(공지 JSON 과 다름) | 슬라이스 F010-6 |
| Coin Metrics Community `community-api.coinmetrics.io/v4/timeseries/asset-metrics` | BTC MVRV · 거래소 입출금 · 활성주소 · 해시레이트 일 이력(2010~) — 사전등록 `onchain-regime@1` | 없음 | 10요청/6초 → 초당 1 · 하루 1회 증분 | **CC BY-NC 4.0** — 출처 표기 · 비상업. 피처 · 채점 + **2026-11-19 부터 파생 지표 MVRV Z 한 값만 화면 표시**(밴드 적립 `FC-REQ-029` — 출처 "Coin Metrics · CC BY-NC 4.0" 을 같은 칸에, 원 시계열 표시 0 · 제품이 비공개 · 비상업이라 라이선스 안). 상업 전환 시 재검토. 입출금은 주소 라벨 소급 → 판정 금지. `CapMrktCurUSD` · `PriceUSD` 추가(2026-11-19) | 슬라이스 F010-6 2차 · F003 v2 |
| CoinGecko 공개 API `/api/v3/global`(키 없음) | BTC · ETH 도미넌스 · 전체 시가총액 — **지금 값만**(이력은 유료) → 매일 스냅샷 · `dominance@1` 라이브 | 없음 | 무키 한도 미공개 → 하루 1요청 | 출처 표기 조건 — **피처 · 채점 전용**(표시하려면 표기부터) | 슬라이스 F010-6 2차 |
| 뉴스 RSS — Google 뉴스 한국어 검색 10 · coindesk · cointelegraph · cryptoslate | 뉴스 원장 · 감성 · 사건 태그 — `news-sentiment@1` 라이브 | 없음 | 명시 한도 없음 → 매시 13요청 · 초당 1 · 잠든 뒤 빈 날 날짜 검색 10요청/일(최대 14일) | 서버 크롤러와 같은 피드. 제목 · 요약 500자만(본문 미수집) — **피처 · 채점 전용**(화면 표시 없음) | 슬라이스 F010-6 3차 |
| 감성 모델 `snunlp/KR-FinBert-SC` · `ProsusAI/finbert`(Hugging Face) | 한국어 · 영어 금융 감성 3분류 | 없음 | 로컬 CPU | FinBERT: 코드 저장소 Apache-2.0, 미세조정 데이터 Financial PhraseBank 는 비상업(CC BY-NC-SA) · KR-FinBert-SC: 모델 카드 · 저장소 모두 라이선스 표기 없음(2026-10-06 확인 — 기본은 모든 권리 유보) → **비공개 · 소유자 전용 · 재배포 안 함**으로만 쓴다. 상업 전환 · 공개 전에 저작자 허락. safetensors 자동 변환 리비전 · sha256 고정 | 슬라이스 F010-6 3차 |
| 네이버 데이터랩 검색어트렌드 — NAVER API HUB `naverapihub.apigw.ntruss.com/search-trend/v1/search`(개발자센터는 2026-07-31 신규 키 중단) | 종목 한글명 검색 관심(상대 지수, 2016~) — `search-interest@1` | `FORECAST_NAVER_CLIENT_ID` · `_SECRET`(HUB 앱 Client ID/Secret) | 월 5만 회 · 50 RPS → 한 번에 400 · 초당 1 | 공식 · 이관기 무료(유료 전환 시 사전 공지). **피처 · 채점 전용**(표시하려면 출처 표기부터) | 슬라이스 F010-6 3차 — **키 있음 · 수집 꺼짐**(`search-interest@1` 근거 없음 — `FC-REQ-017` FR-6 결정, `ops/daily.sh` 에서 뺌) |
| 네이버 뉴스 검색 — NAVER API HUB `naverapihub.apigw.ntruss.com/search/v1/news`(데이터랩과 같은 HUB 앱 키, `openapi.naver.com` 은 이 키로 401) | 국내 코인 뉴스 보조 — 잠든 뒤 빈 기간 메우기(날짜 지정 없음 · 최신순 최대 1,100건) | `FORECAST_NAVER_CLIENT_ID` · `_SECRET` | 데이터랩과 공유 월 5만 회 · 50 RPS → 초당 5 · 매시 10요청 + 깨어날 때 최대 110 | 제목 · 요약만(본문 0) · `naver:<검색어>` — **`news-sentiment@1` 원천 아님**(집계에서 뺀다) | FC-REQ-016 2026-11-16 |
| 업비트 공지 JSON | 상장 · 유의 · 유통량 공지 | 없음 | — | 비공식 · 약관 제10조 | **사용 안 함 (사용자 결정 2026-09-23)** — 호출 코드 0건 |
| 국내 주식 일봉 — 서버가 KIS 에서 받은 `public.price_history(kr_stock, 1d)` · `public.market_holidays`(**실행 날짜까지만** — 서버가 미래 개장일을 KRX 공시 표로 미리 쓴다, 2026-10-30) · `public.kr_stock_master`(상태 플래그 · `synced_at`, FC-REQ-020 FR-9 · 시장 · 업종 중분류, FC-REQ-027) · `public.kr_sector_index_daily`(지수 · 업종 일별 종가 — 서버가 KIS 기간별 시세로 받음, 2026-11-09 FC-REQ-027) **읽기** | 국내 주식 변동 범위 · 채점(FC-REQ-009) | **없음 — KIS 키는 서버에만**(키 보유처 한 곳, FEATURE-011 FR-80) | 외부 호출 0 | KIS 시세 — 재배포 해석 미확정 → **소유자 전용**(FEATURE-011 OQ) | F011 슬라이스 5 |
| 국내 시황 · 공시 제목 — 서버가 KIS 에서 받은 `public.kr_news_title`(+ 관련 종목) · 코인 뉴스 `public.news_articles` — export 뷰 `v_kr_news_title_export` · `v_news_article_export` **읽기** | 소식 측정 태그(`news-reaction@1`) — 사건 종류 · 같은 종류 초과 반응 | 없음(KIS 키는 서버에만) | 외부 호출 0 — 서버가 1년 백필(2025-11 ~, 보관 400일) | 제목만(본문 0) · 화면엔 서버가 이미 보이는 소식 행에 칩으로 | F017 단계 6 |
| 오늘 등락 한 줄(③) 시도 — 서버 coach `public.move_explanation` 의 export 뷰 `v_move_explanation_export` **읽기** | 주간 운영 리포트(게이트 분포 · 걸린 사유 · 인용 수 · 나빠짐 판정 · 사람 표시 양식 — `FC-REQ-027` FR-4~6) | 없음 | 외부 호출 0 · DB 쓰기 0 | 문장 · 인용 id 만(기사 본문 0) | F016 단계 D |
| 원인 스냅샷 — 서버 coach `public.cause_snapshot` 의 export 뷰 `v_cause_snapshot_export` **읽기** | 온톨로지 ② · ③ · 원인 설명 채점(`cause-explain@1`) | 없음 | 외부 호출 0 · 국내 장 뒤 · 코인 하루 끝 직전 하루 한 번 | 서버가 만든 원인 · 근거 문구 · 숫자 그대로(기사 문장 0) · available_at = 찍은 시각 | F017 v4 순서 5 |
| 온톨로지 원천 — export 뷰 `v_extracted_fact_export`(본문 추출 사실) · `v_crypto_name_export`(코인 한글 · 영문명) · `v_dart_filing_export` · `v_kr_news_title_export` · `v_news_article_export` **읽기** | 온톨로지 ① 문서 · 언급 · 사실 · 별칭(`FC-REQ-022` FR-5 · 16) | 없음 | 외부 호출 0 | 문장 0 — 제목 200자 · 추출 숫자 · 단위 그대로. available_at = 처음 본 시각(공시) · 게시 시각(제목) · 추출 시각(사실) | F017 v4 순서 5b-2 |
| 국내 실적 공시 · 일정 — 서버 `dart_earnings_filing` 의 export 뷰 `v_dart_earnings_export` **읽기** | 종목 실적 사건 · 확정 일정 · 예상 창(`FC-REQ-021` FR-11~15) | 없음(DART 키는 서버에만 쓴다) | 외부 호출 0 | 접수번호 · 이름 · 날짜 · 본문에서 읽은 일정만(원문 0) · 알게 된 시각 = `dart_published` | F008 슬라이스 24 2단계 |
| 국내 수급 — export 뷰 `v_kr_investor_flow_export`(투자자 확정 30거래일) · `v_kr_program_flow_export`(프로그램 장중) **읽기** | 온톨로지 ① `flow.*` 사실 | 없음(KIS 키는 서버에만) | 외부 호출 0 | 원 금액 그대로 · available_at = 서버가 받은 시각 | F017 v4 순서 5b-3 |
| 투자자별 수급(KRX) | 국내 수급 | — | 공식 API 미제공 · 증권사 API 는 계좌 필요 → **§1-2 충돌로 보류** | — | 보류 |

- 한도는 문서 값의 **80%** 로 pacer 설정. **IP 단위 한도를 같은 맥의 서버와 같이 쓰는 소스는 합이 한도 이하** — 업비트는 서버 5 + 여기 5(`SRV-REQ-256`, 둘 다 8 이면 5분 경계에 429)
- 약관이 재배포 · 표시를 금지하는 소스는 **피처로만** 쓰고 원문 · 요약을 화면 · 에이전트 도구 경로(`ontology.md` §6 뷰)에 싣지 않는다 — 표에 표시.

## 2. 키

- 키는 `salt-forecast` env 에만. 서버 · BFF · 프론트로 가지 않는다.
- `.env` 는 gitignore, `.env.example` 에 이름만.
- **거래소 · 증권사 계좌 키를 받지 않는다**(글로벌 플랜 §1-2 영구 Non-Goal). 공개 · 조회 전용 키만.

## 3. 개인 데이터

- `public` 에서 읽는 것은 보유 수량 · 평단 · 관심 목록의 `user_id` 와 `symbol` 뿐. 이메일 · 비밀번호 해시 컬럼에 SELECT 권한을 주지 않는다.
- **예외 하나 — 개인 투영 채점(`ADR-007` §1-3 · `FC-REQ-024`).** 저축 도달 · 가계부 착지 구간은 도메인 서비스가 계산하고, 이 서비스는 ~~이벤트로~~ **export 뷰(`savings.v_projection_outcome_export` · `household.v_landing_outcome_export`, 2026-11-18)로** 읽어 **채점만** 한다. 사용자는 해시(~~솔트는 서버 비밀~~ 뷰의 `sha256(user_id)` — identity 계측과 같은 식) · 원천에서 사라지면 사본도 지운다 — 원 사용자 ID · 금액 원본 0, 리포트엔 집계만, 사용자별 결과는 서비스로만
- 예측은 **종목 단위**다. 위 예외 밖에서 사용자별 예측 행을 만들지 않는다(도달 확률도 규칙 가격 × 종목 분포로 서버가 조합 가능하게 설계 — 불가하면 `user_id` 없는 가격 격자로 저장).

## 4. 소유자 전용 (ADR-003)

- 전망을 누구에게 보일지는 **서버**가 정한다(`FORECAST_OWNER_EMAILS`). 이 서비스는 모른다 — 모든 종목 결과를 만들 뿐.
- 그래서 `forecast.*` 는 사용자에게 직접 노출되는 경로가 없어야 한다. BFF · 프론트가 이 스키마를 부르는 코드 0건.

## 5. 공급망

- 새 패키지는 PyPI 다운로드 · 유지 상태 · 라이선스 확인 후 추가, PR 본문에 한 줄.
- 모델 가중치 다운로드는 해시 고정. `trust_remote_code=True` 금지.
- `pickle` 로 외부에서 받은 파일을 열지 않는다. 우리 아티팩트는 해시 확인 후만.
