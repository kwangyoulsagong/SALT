import { Router } from "express";

import { authMiddleware } from "../../shared/presentation/authMiddleware";
import { marketReaderMiddleware } from "../../shared/presentation/marketReaderMiddleware";
import type { MarketUseCases } from "../application/api";
import { InvestmentController } from "./investment.controller";

/**
 * 시세·관심목록 경로. **`/api/investment` 을 그대로 유지한다** (FR-35).
 *
 * 컨텍스트 이름(`market`)과 경로 이름(`investment`)이 다르다 — 경로 변경은 BFF·프론트
 * 계약 변경이고 프론트가 먼저다 (`ddd-presentation.md` §7).
 */
export const createInvestmentRouter = (useCases: MarketUseCases): Router => {
  const router = Router();
  const investmentController = new InvestmentController(useCases);

  // ==================== 🔓 PUBLIC ENDPOINTS (인증 불필요) ====================

  /**
   * @swagger
   * /api/investment/market/overview:
   *   get:
   *     summary: 암호화폐 마켓 전체 조회 (필터/정렬/페이지네이션) - PUBLIC
   *     tags: [Investment - Public]
   *     parameters:
   *       - in: query
   *         name: page
   *         schema:
   *           type: number
   *           default: 1
   *       - in: query
   *         name: limit
   *         schema:
   *           type: number
   *           default: 100
   *       - in: query
   *         name: sort
   *         schema:
   *           type: string
   *           enum: [trade_value, change, price, name]
   *         description: 정렬 기준 (거래대금, 변동률, 가격, 이름)
   *       - in: query
   *         name: order
   *         schema:
   *           type: string
   *           enum: [asc, desc]
   *         description: 정렬 방향
   *       - in: query
   *         name: period
   *         schema:
   *           type: string
   *           enum: ["", realtime, 1d, 7d, 1m, 3m, 6m, 1y]
   *         description: |
   *           변동률 기간. 비우거나 `realtime` 이면 거래소 전일 대비 변동률이다.
   *           `1d` 는 5분봉 롤링 24시간, 그 이상은 일봉 종가 기준이다.
   *           `sort=change` 와 함께 주면 이 기간 변동률로 정렬한다(기준이 없는 종목은 뒤로).
   *       - in: query
   *         name: search
   *         schema:
   *           type: string
   *         description: 심볼/한글/영문명 검색
   *     responses:
   *       200:
   *         description: |
   *           마켓 전체 정보. 각 항목에 `periodChange`(선택한 기간의 변동률 %)가 있다.
   *           기준 캔들이 없으면(상장 기간이 짧거나 수집 누락) `null` 이다.
   *       422:
   *         description: 모르는 `period` (`MARKET_OVERVIEW_PERIOD_UNSUPPORTED`)
   */
  router.get("/market/overview", investmentController.getMarketOverview);

  /**
   * @swagger
   * /api/investment/market/summary:
   *   get:
   *     summary: 투자 화면 시장 요약 띠 (대표 1 + 항목) - PUBLIC
   *     tags: [Investment - Public]
   *     description: |
   *       **무엇을 요약할지는 서버 설정(`MARKET_SUMMARY_SYMBOLS`)이 정한다** — 첫 심볼이 `featured` 다.
   *       값은 저장 시세이고, `sparkline` 은 5분봉 종가(시간순, `sparklineWindowMinutes` 분)다.
   *       `tags` 는 코드다(`wide_move` — 전일 대비 변동률이 임계 이상). 방향을 말하지 않는다.
   *       `change24hAmount` 는 원 단위 정수로 반올림한 전일 대비 등락 금액이다.
   *       `breadth` 는 활성 종목의 24시간 오름 · 내림 · 그대로 수(과거 사실). 세지 못하면 `null`.
   *       `headlines` 는 대표 종목의 최근 뉴스 최대 3건(매체 꼬리를 떼고 같은 제목은 합친다).
   *       스파크라인 · 분위기를 못 받으면 그 자리만 `null` + `degraded: true`.
   *     responses:
   *       200:
   *         description: "`{ featured, items[], sparklineWindowMinutes, breadth, headlines[], degraded }`"
   */
  router.get("/market/summary", investmentController.getMarketSummary);

  /**
   * @swagger
   * /api/investment/crypto/{symbol}/price:
   *   get:
   *     summary: 실시간 가격 조회 - PUBLIC
   *     tags: [Investment - Public]
   *     parameters:
   *       - in: path
   *         name: symbol
   *         required: true
   *         schema:
   *           type: string
   *         description: 암호화폐 심볼 (예 BTC, ETH)
   *     responses:
   *       200:
   *         description: 실시간 가격 정보
   */
  router.get("/crypto/:symbol/price", investmentController.getRealTimePrice);

  /**
   * @swagger
   * /api/investment/crypto/{symbol}/chart:
   *   get:
   *     summary: 차트 데이터 조회 - PUBLIC
   *     tags: [Investment - Public]
   *     parameters:
   *       - in: path
   *         name: symbol
   *         required: true
   *         schema:
   *           type: string
   *       - in: query
   *         name: period
   *         schema:
   *           type: string
   *           enum: [day, minute, week]
   *         description: |
   *           없으면 `day`. **모르는 값은 422 다** — 조용히 기본값으로 떨어뜨리지 않는다
   *           (`SRV-REQ-008` FR-51). `week` 는 주봉(`date` = 그 주 첫날, 2026-10-30). `month` 는 아직 없다.
   *       - in: query
   *         name: unit
   *         scehma: number
   *         enum: [1,3,5, 15, 30, 60, 240]
   *       - in: query
   *         name: count
   *         schema:
   *           type: number
   *     responses:
   *       200:
   *         description: 차트 데이터
   *       404:
   *         description: 거래소가 모르는 종목 (`MARKET_SYMBOL_NOT_FOUND`, 2026-10-28 — 전에는 500)
   *       422:
   *         description: 알 수 없는 `period` (`MARKET_CHART_PERIOD_UNSUPPORTED`)
   */
  router.get("/crypto/:symbol/chart", investmentController.getChartData);

  /**
   * @swagger
   * /api/investment/crypto/{symbol}/why-moved:
   *   get:
   *     summary: 코인 오늘 왜 움직였나 — ① BTC 몫 · 종목 몫 · ② 같은 날 사실 · 카드 조건(로그인 사용자)
   *     description: |
   *       저장값만 읽는다(F016 단계 C). 등락은 업비트 전일 대비(KST 09:00 기준). BTC 몫 = β × BTC 등락(β = 예측 배치 `realized_vol.btc_beta`),
   *       종목 몫 = 나머지. BTC 자신은 `method: benchmark`(시장 몫이 전부). 사실 — 그날(09:00 KST 뒤) 기사 제목 · 거래소 유의/주의(매일 스냅샷, 2일 안).
   *       `cause` — 원인 → 근거 → 결과(F017 v4 순서 1b · `SRV-REQ-053` FR-11 · 17, 서버 계산 · LLM 0) `{ causes: [{ kind, strength: likely | possible | none, headline, note, factId, at,
   *       evidence: [{ kind, value, compare, gloss, source, at, supports }] }], result: { changeRate, text, past } }`. 단계는 받치는 근거(`supports`) 수 —
   *       가장 유력 = 시각이 맞는 근거를 포함해 둘 이상 · 가능성 = 하나. 받치는 원인이 없으면 `none` 하나("확인된 소식이 없어요" · 평소 범위 안). 늘 하나 이상.
   *       코인 원인 순서: 비트코인 몫 · 거래소 경보 · 유의 · 상장 나이(첫 일봉) · 종류가 맞은 기사 — 공시 · 업종 · 수급은 없다.
   *     tags: [Investment]
   *     security: [{ bearerAuth: [] }]
   *     parameters:
   *       - { in: path, name: symbol, required: true, schema: { type: string, pattern: "^[0-9A-Za-z]{1,15}$" }, description: "BTC · ETH" }
   *     responses:
   *       200:
   *         description: "`{ symbol, date, show, reasons[], usualRate, split: { total, market, sector: null, idio, method, marketIndex: KRW-BTC, sectorIndex: null, sectorName: null } | null, facts[], unavailable[], cause }`"
   *       401: { description: 로그인 필요 }
   *       404: { description: 모르는 종목(`MARKET_SYMBOL_NOT_FOUND`) }
   */
  router.get("/crypto/:symbol/why-moved", marketReaderMiddleware, investmentController.getCryptoWhyMoved);

  // ==================== 🔒 PROTECTED ENDPOINTS (인증 필요) ====================

  /**
   * @swagger
   * /api/investment/watchlist:
   *   post:
   *     summary: 관심 목록에 추가
   *     description: |
   *       `kr_stock`(F011) 은 6자리 코드(마스터에 없으면 404) · 이름은 서버가 마스터 이름으로 정한다(`name` 생략 가능).
   *       KIS 키가 없으면 503 · 조회는 국내 행을 빼고 준다.
   *     tags: [Investment - Protected]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - assetType
   *               - symbol
   *             properties:
   *               assetType:
   *                 type: string
   *                 enum: [crypto, stock, kr_stock]
   *               symbol:
   *                 type: string
   *               name:
   *                 type: string
   *     responses:
   *       201:
   *         description: 관심 목록 추가 성공
   *       409:
   *         description: |
   *           `MARKET_WATCHLIST_DUPLICATE` 이미 있음 · `TRACKED_ASSET_LIMIT` 추적 상한 — 보유가 아닌 관심 수가 상한에 닿았다.
   *           보유 종목은 상한과 무관하게 담긴다. 본문에 `trackedCount` · `trackedLimit`(정수)
   */
  router.post("/watchlist", authMiddleware, investmentController.addToWatchlist);

  /**
   * @swagger
   * /api/investment/search:
   *   get:
   *     summary: 종목 검색 — 코인 + 국내 주식 한 검색(추적 자산 고르기)
   *     description: |
   *       심볼 · 코드 · 한글명 · 영문명 부분 일치. 같음 → 시작 → 포함 순, 같은 순위 안은 코인 거래대금 · 국내 시총 순.
   *       읽는 사람(사람 · 게스트 토큰)이면 누구나 — 게스트는 `isTracked` · `isHeld` · `tracked` 가 `null`. `q` 가 비면 추적 목록(관심 ∪ 보유)을 준다. 검색어는 로그에 남기지 않는다.
   *       `isTracked` = 관심 또는 보유, `isHeld` = 보유(수량 > 0). `tracked.count` = 보유가 아닌 관심 수, `tracked.limit` = 설정값.
   *     tags: [Investment - Protected]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - { in: query, name: q, schema: { type: string, maxLength: 30, default: "" } }
   *       - { in: query, name: assetType, schema: { type: string, enum: [crypto, kr_stock] } }
   *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 30, default: 20 } }
   *     responses:
   *       200:
   *         description: 검색 결과
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success: { type: boolean }
   *                 data:
   *                   type: object
   *                   properties:
   *                     items:
   *                       type: array
   *                       items:
   *                         type: object
   *                         properties:
   *                           assetType: { type: string, enum: [crypto, stock, kr_stock] }
   *                           symbol: { type: string }
   *                           name: { type: string }
   *                           logoUrl: { type: string, nullable: true }
   *                           currentPrice: { type: number, nullable: true, description: "저장 시세. 없으면 null(0 을 만들지 않는다)" }
   *                           changeRate: { type: number, nullable: true, description: "% — 코인 24시간 · 국내 전일 대비" }
   *                           isTracked: { type: boolean }
   *                           isHeld: { type: boolean }
   *                     tracked:
   *                       type: object
   *                       properties:
   *                         count: { type: integer }
   *                         limit: { type: integer }
   *       400: { description: q · assetType · limit 형식 오류 }
   *       401: { description: 인증 실패 }
   */
  router.get("/search", marketReaderMiddleware, investmentController.searchAssets);

  /**
   * @swagger
   * /api/investment/search/groups:
   *   get:
   *     summary: 검색 모달 결과 묶음 — 업종 · 지수 · 뉴스
   *     description: |
   *       `SRV-REQ-055` FR-1. 종목 묶음은 `/api/investment/search`. 업종 = 업종 지수 이름 부분 일치(가장 늦은 거래일 값 · 등락률 높은 순 5),
   *       지수 = 코스피 · 코스닥 · 코스피 200 이름 · 별칭(KOSPI 등), 뉴스 = 일주일 안 제목 부분 일치(국내 시황 · 공시 + 코인 기사, 최신 6).
   *       업종 · 지수 · 국내 제목은 국내 키가 켜져 있을 때(아니면 빈 배열). 게스트 토큰도 받는다. `q` 가 비면 셋 다 빈 배열. 검색어는 로그에 남기지 않는다.
   *     tags: [Investment - Protected]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - { in: query, name: q, schema: { type: string, maxLength: 30, default: "" } }
   *     responses:
   *       200:
   *         description: 묶음 셋
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success: { type: boolean }
   *                 data:
   *                   type: object
   *                   properties:
   *                     sectors:
   *                       type: array
   *                       items:
   *                         type: object
   *                         properties:
   *                           code: { type: string, description: KIS 업종 지수 코드 }
   *                           name: { type: string }
   *                           changeRate: { type: number, description: "% 전일 대비" }
   *                           asOf: { type: string, format: date-time }
   *                     indices:
   *                       type: array
   *                       items:
   *                         type: object
   *                         properties:
   *                           code: { type: string }
   *                           name: { type: string }
   *                           value: { type: number, description: 포인트 }
   *                           changeRate: { type: number }
   *                           asOf: { type: string, format: date-time }
   *                     news:
   *                       type: array
   *                       items:
   *                         type: object
   *                         properties:
   *                           id: { type: string, description: "국내 = 원천 일련번호 · 코인 = 기사 id" }
   *                           market: { type: string, enum: [kr, crypto] }
   *                           kind: { type: string, enum: [news, disclosure], nullable: true, description: 국내만 }
   *                           title: { type: string }
   *                           source: { type: string }
   *                           publishedAt: { type: string, format: date-time }
   *                           url: { type: string, nullable: true, description: 코인만 }
   *                           summary: { type: string, nullable: true }
   *                           imageUrl: { type: string, nullable: true }
   *                           related:
   *                             type: array
   *                             items:
   *                               type: object
   *                               properties:
   *                                 assetType: { type: string, enum: [crypto, kr_stock] }
   *                                 symbol: { type: string }
   *                                 name: { type: string }
   *                                 changeRate: { type: number, nullable: true }
   *       400: { description: q 형식 오류 }
   *       401: { description: 인증 실패 }
   */
  router.get("/search/groups", marketReaderMiddleware, investmentController.searchGroups);

  /**
   * @swagger
   * /api/investment/search/rising-sectors:
   *   get:
   *     summary: 지금 뜨는 업종 — 검색 모달 첫 화면
   *     description: |
   *       `SRV-REQ-055` FR-2. 업종 지수(유니버스 종목의 지수업종) 중 가장 늦은 거래일 값 · 이름 있는 것 · 등락률 높은 순.
   *       국내 키가 없으면 `{ asOf: null, items: [] }`(404 아님). 게스트 토큰도 받는다.
   *     tags: [Investment - Protected]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 20, default: 5 } }
   *     responses:
   *       200:
   *         description: 순위
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success: { type: boolean }
   *                 data:
   *                   type: object
   *                   properties:
   *                     asOf: { type: string, format: date-time, nullable: true, description: 줄 값 중 가장 늦은 시각 }
   *                     items:
   *                       type: array
   *                       items:
   *                         type: object
   *                         properties:
   *                           code: { type: string }
   *                           name: { type: string }
   *                           changeRate: { type: number }
   *                           asOf: { type: string, format: date-time }
   *       400: { description: limit 형식 오류 }
   *       401: { description: 인증 실패 }
   */
  router.get("/search/rising-sectors", marketReaderMiddleware, investmentController.risingSectors);

  /**
   * @swagger
   * /api/investment/search/related:
   *   get:
   *     summary: 검색 모달 곁 칸 — 고른 줄의 관련 종목
   *     description: |
   *       `SRV-REQ-055` FR-3. 종목(`assetType` + `symbol`) 또는 업종(`sector`) 중 하나.
   *       국내 종목 = 같은 업종 유니버스 종목 3(등락률 높은 순 · 자기 제외) · 업종 = 구성 종목 5 · 코인 = 30일 안 같은 기사에 함께 태그된 코인 3.
   *       원천이 없거나 국내 키가 없으면 `basis: none` · 빈 목록.
   *     tags: [Investment - Protected]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - { in: query, name: assetType, schema: { type: string, enum: [crypto, kr_stock] } }
   *       - { in: query, name: symbol, schema: { type: string, maxLength: 15 } }
   *       - { in: query, name: sector, schema: { type: string, pattern: "^\\d{4}$" } }
   *     responses:
   *       200:
   *         description: 관련 종목
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success: { type: boolean }
   *                 data:
   *                   type: object
   *                   properties:
   *                     basis: { type: string, enum: [sector, co_tagged, none] }
   *                     sector:
   *                       type: object
   *                       nullable: true
   *                       properties:
   *                         code: { type: string }
   *                         name: { type: string }
   *                         changeRate: { type: number }
   *                     items:
   *                       type: array
   *                       items:
   *                         type: object
   *                         properties:
   *                           assetType: { type: string, enum: [crypto, kr_stock] }
   *                           symbol: { type: string }
   *                           name: { type: string }
   *                           logoUrl: { type: string, nullable: true }
   *                           currentPrice: { type: number, nullable: true }
   *                           changeRate: { type: number, nullable: true }
   *       400: { description: 종목 · 업종 둘 다 또는 둘 다 없음 · 형식 오류 }
   *       401: { description: 인증 실패 }
   */
  router.get("/search/related", marketReaderMiddleware, investmentController.searchRelated);

  /**
   * @swagger
   * /api/investment/watchlist:
   *   get:
   *     summary: 관심 목록 조회
   *     tags: [Investment - Protected]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: assetType
   *         schema:
   *           type: string
   *           enum: [crypto, stock, kr_stock]
   *       - in: query
   *         name: page
   *         schema:
   *           type: number
   *       - in: query
   *         name: limit
   *         schema:
   *           type: number
   *         description: 기본 20
   *     responses:
   *       200:
   *         description: |
   *           관심 목록. `currentPrice`·`priceChange24h` 는 **숫자 또는 null** 이다 —
   *           행에 적힌 값과 자산 표의 저장 시세 중 `priceUpdatedAt` 이 늦은 쪽을 담는다
   *           (`SRV-REQ-008` FR-33). 없으면 `null` 이고 0 으로 떨어뜨리지 않는다.
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 data:
   *                   type: object
   *                   properties:
   *                     items:
   *                       type: array
   *                       items:
   *                         type: object
   *                         properties:
   *                           id:
   *                             type: string
   *                           assetType:
   *                             type: string
   *                             enum: [crypto, stock, kr_stock]
   *                           symbol:
   *                             type: string
   *                           name:
   *                             type: string
   *                           currentPrice:
   *                             type: number
   *                             nullable: true
   *                           priceChange24h:
   *                             type: number
   *                             nullable: true
   *                           priceUpdatedAt:
   *                             type: string
   *                             format: date-time
   *                             nullable: true
   *                           logoUrl:
   *                             type: string
   *                             nullable: true
   *                             description: 크립토만. 주식은 null
   *                           addedAt:
   *                             type: string
   *                             format: date-time
   *                           isHeld:
   *                             type: boolean
   *                             description: 보유 종목(수량 > 0) — 늘 추적돼 화면이 ★ 해제를 막는다
   *                     tracked:
   *                       type: object
   *                       description: 사용자 전체(필터 · 페이지 무관) — `count` 보유가 아닌 관심 수, `limit` 상한 설정값
   *                       properties:
   *                         count:
   *                           type: integer
   *                         limit:
   *                           type: integer
   *                     pagination:
   *                       type: object
   *                       properties:
   *                         page:
   *                           type: number
   *                         limit:
   *                           type: number
   *                         total:
   *                           type: number
   *                         totalPages:
   *                           type: number
   *       401:
   *         description: 인증 실패
   */
  router.get("/watchlist", authMiddleware, investmentController.getWatchlist);

  /**
   * @swagger
   * /api/investment/watchlist/{id}:
   *   delete:
   *     summary: 관심 목록에서 제거
   *     tags: [Investment - Protected]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: 제거 성공
   */
  router.delete(
    "/watchlist/:id",
    authMiddleware,
    investmentController.removeFromWatchlist
  );

  // ==================== 🔧 INTERNAL API (BFF용 - 인증 없음) ====================

  /**
   * @swagger
   * /api/investment/internal/symbols:
   *   get:
   *     summary: 모든 관심목록 심볼 조회 (내부 API)
   *     tags: [Investment - Internal]
   *     responses:
   *       200:
   *         description: 심볼 목록
   */
  router.get("/internal/symbols", investmentController.getAllSymbols);

  /**
   * @swagger
   * /api/investment/internal/update-prices:
   *   post:
   *     summary: 관심목록 가격 일괄 업데이트 (내부 API)
   *     description: 가격(양의 유한수) · 변동률(유한수)이 숫자가 아닌 행(체결 전 신규 상장 등)은 건너뛰고 나머지를 반영한다. 건너뛴 심볼은 `data.skipped`. priceData 가 배열이 아니면 400
   *     tags: [Investment - Internal]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - priceData
   *             properties:
   *               priceData:
   *                 type: array
   *                 items:
   *                   type: object
   *                   properties:
   *                     symbol:
   *                       type: string
   *                     currentPrice:
   *                       type: number
   *                     priceChange24h:
   *                       type: number
   *     responses:
   *       200:
   *         description: 업데이트 성공
   */
  router.post("/internal/update-prices", investmentController.updatePrices);

  /**
   * @swagger
   * /api/investment/internal/market/symbols:
   *   get:
   *     summary: 모든 마켓 심볼 조회 (내부 API)
   *     tags: [Investment - Internal]
   *     description: BFF Worker가 전체 실시간 구독을 위해 사용하는 API입니다. 인증이 필요하지 않습니다.
   *     responses:
   *       200:
   *         description: 심볼 목록
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 data:
   *                   type: array
   *                   items:
   *                     type: string
   *                   example: ["BTC", "ETH", "DOGE", "XRP", "SOL"]
   */
  router.get(
    "/internal/market/symbols",
    investmentController.getAllMarketSymbols
  );

  return router;
};
