import { contextUseCases } from "../composition";
import { env } from "../shared/config/env";
import { logger } from "../shared/config/logger";
import { runGuarded, schedule } from "../shared/infrastructure/scheduler";
import { crossedKst, onWake, type WakeEvent } from "../shared/infrastructure/wake";

/**
 * 국내 주식 주기 작업(F011 슬라이스 0 · `SRV-REQ-040`). 스케줄과 순서만 갖고 절차는 `market/application`.
 *
 * **KIS 키가 없으면 아무것도 등록하지 않는다**(FR-6). 코인 워커(`market.worker.ts`)와 파일을 나눈 이유:
 * KIS 장애 · 미설정이 코인 시세를 막지 않게 등록부터 격리한다.
 *
 * 시각은 전부 KST(`Asia/Seoul`) — 장 시간에 묶인 작업이라 서버 시간대를 따르면 배포 환경에서 틀린다.
 *
 * | 작업 | 언제 | 왜 |
 * |---|---|---|
 * | `kr-master-sync` | 매일 07:30 | 마스터는 영업일 장전 갱신(근거 [약]) |
 * | `kr-calendar-sync` | 평일 09:10 | KIS 휴장일 조회(권고 1일 1회) — 거부되면 일봉 역산 + 오늘 개장 관측 |
 * | `kr-daily-candles` | 평일 15:45 | 정규장 15:30 마감 + 정정 여유 |
 * | `kr-full-daily-candles` | 평일 16:15 · 18:00 · 주말 08:00 + 부팅 · 깸 → 다음 개장일 08:30 멈춤 | 상장 보통주 전 종목 일봉 5년(FR-40) — 모의 키 약 2건/s 라 **시세 창(개장일 08:30~16:00) 밖에서만**(아래 불변식). 회차가 겹치면 건너뛴다 |
 * | `kr-minute-bars` | 평일 15:40 · 20:40 | 오늘 5분봉을 KIS 분봉으로 덮어씀 + 지난 ~~30일~~ 1년 빈 날 백필(회차 1,200 호출 상한) |
 * | `kr-minute-backfill` | 평일 16:20 · 매일 22:00 + 부팅 · 깸 → 다음 개장일 08:30 멈춤 | 5분봉 1년 백필 큰 회차(2만 호출) — 장중 기저율 이력(F017 v4 순서 3, 2026-11-16). 시세 창 밖에서만 · 장 마감 보정(`kr-minute-bars`)과 락 하나. 다 차면 할 일 0 |
 * | `kr-quote-poll` | 매분 | 부를지는 유스케이스가 장 상태로 정한다(정규장 매분 · 장전/시간외 5분). 뒤이어 국내 주식 보유 평가 |
 * | `kr-provider-metrics` | 10분 | TR 별 호출 · 실패 · 초과 · 오늘 토큰 발급 수(FR-94) |
 * | `kr-realtime` | 매분 | 08:30~16:00 개장일이면 WS 를 붙이고 슬롯을 맞춘다 · 밖이면 끊는다(시간외 단일가는 REST 10분 — 아래) |
 * | `kr-quote-poll` 뒤 지수 | 매분 | 코스피 · 코스닥(FR-49) — 현재가와 같은 박자 · 부를지는 유스케이스가 정한다 |
 * | `kr-quote-poll` 뒤 시장 상태 | 매분 | VI 현황 · 서킷브레이커 추정(F016 단계 A) — 지수 뒤(추정이 방금 쌓은 분 기록을 본다) · 정규장만 · 한도 맨 뒤 |
 * | `kr-sector-indices` | 평일 9~15시 :15 · :45 + ~~15:40~~ 15:55(분봉 회차와 겹침 — 2026-11-09) | 업종 지수(F016 단계 B) — 15:55 가 그날 종가 · 프로그램(:x0)과 다른 분 · 한도 맨 뒤 |
 * | `kr-program-flows` | 평일 10분마다(:x3) | 장중 프로그램 매매(F016 단계 B) — 장 상태는 유스케이스가 본다 · 유니버스 종목마다라 한도 맨 뒤 |
 * | `kr-news-titles` | 매분 | 시황/공시 제목 — 시장 전체 한 번(07~20시 2분 · 그 밖 30분, 유스케이스가 정한다). 시세 회차와 따로 — 장 밖에도 돈다 |
 * | `kr-move-sources-prune` | 평일 15:55 | 제목 30일 · 장중 수급 7일 · VI 30일 나눠 지우기 |
 * | `kr-quote-poll` 뒤 시간외 | 16:11 … 18:01 10분마다 | 시간외 단일가(FR-27) — 체결 1분 뒤 유니버스만, 정규장 칸과 따로. **`KIS_AFTER_HOURS_ENABLED` 일 때만**(기본 끔 — 모의 키는 늘 0) |
 * | `kr-investor-flows` | 평일 18:40 · 21:40 | 투자자 순매수 30거래일(FR-50) — 당일 값이 18:00 뒤라 그 뒤 · 전 종목 일봉(18:00) 앞쪽이 대개 끝난 뒤. 한도 초과면 회차를 접고 21:40 이 남은 종목을 이어 받는다(FR-91) |
 *
 * 매분 작업이 아닌 것은 `catchUp` — 놓친 회차(맥 수면)를 깨어난 자리에서 한 번 돈다. 2026-10-26 18:40 투자자 회차가 그렇게 사라졌다(6b).
 *
 * **큰 백필 불변식(2026-11-16)** — 전 종목 일봉 · 5분봉 큰 백필은 **개장일 08:30~16:00 KST 엔 KIS 를 부르지 않고, 그 밖에서 깨거나
 * 불리면 이어 받는다**(`krBackfillWindow`). 판정은 유스케이스 안에 있어 cron · 부팅 · 깸 어느 길로 불려도 같다 — 워커는 언제 부를지만 정한다.
 * 맥이 평일 업무 시간(~09:00–19:00)에만 켜져(사용자 2026-11-16) 밤 회차(18:00 · 22:00 · 주말 08:00)만으로는 다시 돌지 않아,
 * 장 마감 뒤 회차(15:40 분봉 · 15:45 일봉 · 15:55 업종 · 16:05 지수 일별)가 끝난 16:15 · 16:20 에 시작한다. 한도는 페이서 하나를
 * 나눠 쓴다(`KisClient` `KIS_PRIORITY` — 오늘 일봉 · 분봉 3, 투자자 · 시황 제목 4, 전 종목 일봉 5, 유니버스 5분봉 1년 6).
 * ~~둘이 겹쳐도 처리량을 나눌 뿐이다~~ **거짓이었다(2026-11-17)** — 5분봉 1년 백필이 3 에 서서 몇 시간 동안 줄을 채우자 순수 우선순위
 * 페이서가 전 종목 일봉(18:40~18:50 3회) · 시황 제목(17~18시 회차 105번 건너뜀)을 굶겼다. 고친 것: 지난 날은 백필 줄 + 페이서
 * 나이 들이기(낮은 쪽도 단계당 30초 안팎에 나간다, `SRV-REQ-057` FR-9). 큰 백필끼리는 전 종목 일봉이 먼저다(국내 장기 3종이 기다린다).
 */
const TZ = "Asia/Seoul";

export const startKrStockWorkers = () => {
  const kr = contextUseCases.market.krStock;
  const portfolio = contextUseCases.portfolio;
  if (!kr) {
    logger.info("🇰🇷 국내 주식 꺼짐 — KIS_APP_KEY 없음");
    return;
  }

  const minuteBackfill = () => runGuarded("kr-minute-bars", () => kr.syncMinuteBars.backfillOffHours());

  /** `catchUp` — 하루 몇 번 도는 작업은 맥 수면 등으로 놓친 회차를 깨어난 자리에서 한 번 돈다(`scheduler.ts` 머리 주석) */
  const jobs: Array<{ name: string; expression: string; run: () => Promise<unknown>; catchUp?: boolean }> = [
    { name: "kr-master-sync", expression: "30 7 * * *", run: () => kr.syncMaster.execute(), catchUp: true },
    // 로고 판정 — 마스터 뒤. 판정할 종목(새 종목 · 30일 지난 것)만 본다
    { name: "kr-logo-resolve", expression: "50 7 * * *", run: () => kr.resolveLogos.execute(), catchUp: true },
    { name: "kr-calendar-sync", expression: "10 9 * * 1-5", run: () => kr.syncCalendar.execute(), catchUp: true },
    { name: "kr-daily-candles", expression: "45 15 * * 1-5", run: () => kr.syncDailyCandles.execute(), catchUp: true },
    // 전 종목 일봉 — 시세 창(개장일 08:30~16:00) 밖에서만(머리 주석 불변식 — 창 안이면 유스케이스가 호출 0 으로 끝낸다).
    // ~~밤 · 주말만, catchUp 없음(멈춤이 07:20 이라 낮에 따라 돌면 장중 내내 돈다)~~ 2026-11-16: 멈춤이 다음 개장일 08:30 이라
    // 낮에 깨도 창 안이면 돌지 않는다 — 그래서 16:15(장 마감 회차 뒤) · 부팅 · 깸에서도 부른다. 18:00 · 주말 08:00 은 맥이 켜져 있을 때 몫
    { name: "kr-full-daily-candles-after-close", expression: "15 16 * * 1-5", run: () => kr.syncFullDailyCandles.execute() },
    { name: "kr-full-daily-candles", expression: "0 18 * * 1-5", run: () => kr.syncFullDailyCandles.execute() },
    { name: "kr-full-daily-candles-weekend", expression: "0 8 * * 0,6", run: () => kr.syncFullDailyCandles.execute() },
    // 장 마감 보정 · 30일 백필 — 호출 상한에 걸리면 다음 회차(밤 · 다음 날)가 잇는다
    { name: "kr-minute-bars", expression: "40 15,20 * * 1-5", run: () => kr.syncMinuteBars.execute(), catchUp: true },
    // 5분봉 1년 백필(2026-11-16 F017 v4 순서 3) — 회차 2만 호출. 다 채우면 할 일이 0 이라 바로 끝난다. 시세 창 밖에서만(전 종목 일봉과 같다)
    // 락은 장 마감 보정과 하나(`kr-minute-bars`) — 둘이 같은 빈 날 목록을 동시에 받으면 같은 호출을 두 번 쓴다
    { name: "kr-minute-backfill-after-close", expression: "20 16 * * 1-5", run: () => minuteBackfill() },
    { name: "kr-minute-backfill", expression: "0 22 * * *", run: () => minuteBackfill() },
    // 실시간 슬롯 밖 종목 장중 5분봉(SRV-REQ-057 FR-5) — 장 밖이면 바로 끝난다
    { name: "kr-slotless-minute-bars", expression: "*/10 9-15 * * 1-5", run: () => kr.syncSlotlessMinuteBars.execute() },
    // 유니버스에 새로 든 종목 즉시 백필(FR-4) — 관심 추가 · 보유 · 시총 순위 변화. 새 종목이 없으면 조회 둘
    { name: "kr-universe-joiners", expression: "7-59/15 * * * *", run: () => kr.backfillUniverseJoiners.execute() },
    // 보유 평가는 시세 회차 바로 뒤 — 같은 분에 같은 값을 본다(F011 슬라이스 3b)
    {
      name: "kr-quote-poll",
      expression: "* * * * *",
      run: async () => {
        await kr.pollQuotes.execute();
        await portfolio.revalueKrStockHoldings.execute();
        // 부가 정보는 맨 뒤 — 지수가 실패해도 보유 평가는 이미 끝났다(FR-91)
        await kr.pollIndices.execute();
        // 시장 상태(F016 단계 A) — 서킷브레이커 추정은 방금 쌓은 지수 분 기록을 본다. VI 는 시장 전체 한 번(쪽 30건)
        // 둘 다 부가라 실패가 뒤 작업(시간외)을 막지 않게 따로 잡는다
        await kr.inferMarketActions.execute().catch((e) => logger.warn(`서킷브레이커 추정 실패 — ${(e as Error).message}`));
        await kr.pollViEvents.execute().catch((e) => logger.warn(`VI 현황 실패 — ${(e as Error).message}`));
        // 시간외 단일가 — 16:11 … 18:01 10분마다만(유스케이스가 정한다). 그 시간엔 현재가 회차가 쉰다.
        // 모의 키는 늘 0 이라 기본 끔 — 초당 한도만 차지한다(요금 없음, 2026-10-29)
        if (env.KIS_AFTER_HOURS_ENABLED) await kr.pollAfterHours.execute();
      },
    },
    // 21:40 은 이어 받기 — 18:40 이 한도에 양보했거나 놓쳤으면 남은 종목만, 다 받았으면 호출 0(6b)
    { name: "kr-investor-flows", expression: "40 18,21 * * 1-5", run: () => kr.syncInvestorFlows.execute(), catchUp: true },
    { name: "kr-realtime", expression: "* * * * *", run: () => kr.realtime.reconcile() },
    // 업종 · 프로그램(F016 단계 B)은 시세 사슬에 붙이지 않는다 — 사슬 한 회차가 1분을 넘기면(장중 초과 많을 때, 2026-11-06 12:01
    // 중복 건너뜀) 사슬 끝의 "10분 정각" 판정이 늦은 시각을 보고 회차를 통째로 놓쳤다. 순서는 페이서 우선순위가 지킨다(시세 먼저)
    // 업종은 30분마다 + 15:55(그날 종가). 5분이던 판에서 그 다음 분마다 시세 회차가 1분을 넘겨 건너뛰었다(2026-11-06 13:51~14:16 매 :x1 · :x6) —
    // 현재가 폴링이 한도 끝에 걸쳐 있어 같은 분에 8건만 더해도 넘친다. 분해(단계 C)는 그날 등락 · 종가만 쓴다
    { name: "kr-sector-indices", expression: "15,45 9-15 * * 1-5", run: () => kr.pollSectorIndices.execute() },
    // 종가 회차 15:55 — ~~15:40~~ 은 분봉 보정(`kr-minute-bars` 15:40 · 10분에 KIS 475회)과 같은 분이라 한도 초과로 양보해 업종 1개만 받았다
    // (2026-11-09 실측 25회 중 24 초과). 15:52 뒤 KIS 호출 0 · 장후 시간외 종가 창(~16:00) 안
    { name: "kr-sector-indices-close", expression: "55 15 * * 1-5", run: () => kr.pollSectorIndices.execute(), catchUp: true },
    // :x3 — :x0 엔 KIS 지표 보고 · 시황 제목(짝수 분)이 겹친다. 그래도 한 회차(50건 · 1초 간격 · 약 3분)가 걸친 분에 폴링 종목(실시간 슬롯 밖)
    // 현재가 회차가 한 번 건너뛴다(2026-11-06 :x0 → 14:31 · 41 · 51, :x3 → 15:06) — 10분에 한 번 약 1분 더 묵는 값. 실시간 종목은 무관(웹소켓)
    { name: "kr-program-flows", expression: "3-59/10 * * * 1-5", run: () => kr.pollProgramFlows.execute() },
    // 시황/공시 제목 — 시장 전체 한 번이라 시세 회차에 묶지 않는다(장 밖 공시도 받는다). 놓친 구간은 쪽 넘김이 메운다
    { name: "kr-news-titles", expression: "* * * * *", run: () => kr.pollNewsTitles.execute() },
    // 과거 제목 백필(F017 단계 6) — 1년 앞까지 닿으면 회차가 바로 끝난다(쿼리 한 번). 매분 수집과 30초 엇갈린다.
    // 매분 수집이 남긴 구멍(맥 수면 등)이 먼저 — 남아 있으면 그 회차 1년 백필은 건너뛴다(`SRV-REQ-064` FR-3)
    // 1년 백필은 시세 창(개장일 08:30~16:00) 밖에서만 KIS 를 부른다 — 판정은 유스케이스 안(`SRV-REQ-259`). 구멍 메우기는 장중에도 2쪽
    {
      name: "kr-news-backfill",
      expression: "30 * * * * *",
      run: async () => {
        const gaps = await kr.fillNewsTitleGaps.execute();
        if (!gaps.pending) await kr.backfillNewsTitles.execute();
      },
    },
    { name: "kr-move-sources-prune", expression: "55 15 * * 1-5", run: () => kr.pruneMoveSources.execute(), catchUp: true },
    // 지수 · 업종 일별(F016 단계 C β 재료) — 장 마감 뒤 공식 종가로. 15:55 업종 회차가 초과로 접혀도 여기서 다시 덮는다
    { name: "kr-index-daily", expression: "5 16 * * 1-5", run: () => kr.backfillIndexDaily.execute(), catchUp: true },
    // 지수 분 기록 정리(`DB-REQ-035` FR-2) — 장 마감 뒤 하루 한 번, 10일 앞을 지운다(하루 약 780행)
    { name: "kr-index-ticks-prune", expression: "50 15 * * 1-5", run: () => kr.pruneIndexTicks.execute() },
    // 관측 지표(FR-94) — 로그가 지표다
    { name: "kr-provider-metrics", expression: "*/10 * * * *", run: async () => kr.reportMetrics.execute() },
  ];
  for (const job of jobs) {
    schedule(job.name, job.expression, () => job.run().then(() => undefined), { timezone: TZ, catchUp: job.catchUp });
  }

  /** 큰 백필 둘을 띄우고 기다리지 않는다 — 락 · 유스케이스의 회차 겹침 건너뜀이 중복을 막는다 */
  const startBackfills = () => {
    void runGuarded("kr-full-daily-candles", () => kr.syncFullDailyCandles.execute());
    void minuteBackfill();
  };

  /**
   * 부팅 실행은 **순서가 있다** — 마스터가 있어야 유니버스(시총 상위)가 서고, 달력이 있어야 장 상태가
   * 맞는다. 각 단계 실패는 다음 단계를 막지 않는다(이전 마스터 · 추정 달력으로 진행). 서버 기동은 기다리지 않는다
   */
  void (async () => {
    // 달력은 일봉 뒤에 한 번 더 — 처음 기동이면 역산할 일봉이 일봉 백필 뒤에야 생긴다
    const boot = [
      () => kr.syncMaster.execute(),
      () => kr.syncCalendar.execute(),
      () => kr.pollQuotes.execute(),
      // 밤에 기동해도 보유 평가가 마지막 저장값으로 선다(폴링은 장 시간에만 시세를 받는다)
      () => portfolio.revalueKrStockHoldings.execute(),
      // 지수 — 기동 뒤 한 번은 받는다(빈 요약 띠로 시작하지 않게)
      () => kr.pollIndices.execute(),
      // 실시간은 현재가 행이 생긴 뒤(체결은 기존 행만 갱신한다)
      () => kr.realtime.reconcile(),
      () => kr.syncDailyCandles.execute(),
      // 5분봉 보정 — 부팅에도(SRV-REQ-057 FR-4). 15:40 · 20:40 회차가 꺼져 있던 날을 기동이 메운다(오늘은 15:35 전이면 빠진다)
      () => runGuarded("kr-minute-bars", () => kr.syncMinuteBars.execute()),
      () => kr.syncCalendar.execute(),
      // 오늘 소식 — 기동 뒤 한 번(빈 목록으로 시작하지 않게)
      () => kr.pollNewsTitles.execute({ force: true }),
      // 지수 · 업종 일별 — 처음이면 1년(약 6쪽 × 지수 열 남짓), 그 뒤엔 지수마다 한 쪽
      () => kr.backfillIndexDaily.execute(),
      // 로고는 맨 뒤 — 화면은 판정 전에도 티커 로고를 쓴다
      () => kr.resolveLogos.execute(),
    ];
    for (const job of boot) {
      try {
        await job();
      } catch (error) {
        logger.error(`국내 주식 부팅 실행 실패 — ${(error as Error).message}`);
      }
    }
    // 큰 백필은 맨 뒤 · 기다리지 않는다(몇 시간) — 시세 창 안이면 유스케이스가 호출 0 으로 끝낸다. 재시작이 끊은 회차를 잇는다
    startBackfills();
  })();

  // 깸(SRV-REQ-057 FR-6) — 일봉은 자는 동안 15:45 가 지났을 때만(장중 미확정 봉을 늘리지 않는다), 5분봉 보정 · 합류 백필은 늘
  onWake("kr-daily-candles", (event: WakeEvent) =>
    crossedKst(event, 15, 45) ? runGuarded("kr-daily-candles", () => kr.syncDailyCandles.execute()) : undefined
  );
  onWake("kr-minute-bars", () => runGuarded("kr-minute-bars", () => kr.syncMinuteBars.execute()));
  onWake("kr-universe-joiners", () => runGuarded("kr-universe-joiners", () => kr.backfillUniverseJoiners.execute()));
  // 큰 백필은 마지막 구독 · 기다리지 않는다 — 몇 시간짜리라 기다리면 다음 깸 처리가 막힌다. 5분봉 보정(위)이 끝난 뒤라 락이 비어 있다.
  // 시세 창 안에서 깨면 호출 0, 밖이면 남은 일을 잇는다(놓친 cron 회차도 이 길이 메운다 — 그래서 catchUp 은 켜지 않는다)
  onWake("kr-backfills", () => startBackfills());

  logger.info(`🇰🇷 국내 주식 워커 등록 (${jobs.length})`);
};

