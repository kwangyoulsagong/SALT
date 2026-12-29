import { logger } from "../shared/config/logger";

/** 부르는 것만 — 조립(`composition.ts`)을 끌어오지 않아 시험이 가볍다 */
type UseCase = { execute(): Promise<unknown> };

export interface KrMinuteJobDeps {
  pollQuotes: UseCase;
  revalueHoldings: UseCase;
  pollIndices: UseCase;
  inferMarketActions: UseCase;
  pollViEvents: UseCase;
  /** `KIS_AFTER_HOURS_ENABLED` 일 때만 — 모의 키는 늘 0 이라 기본 끔 */
  pollAfterHours?: UseCase;
}

/**
 * 매분 국내 시세 작업 둘 — **현재가 회차는 부가 정보(지수 · VI)를 기다리지 않는다**(`SRV-REQ-265`).
 *
 * 전엔 한 사슬이었다: 현재가 → 보유 평가 → 지수 → 서킷브레이커 추정 → VI. 지수 · VI 는 한도 맨 뒤라, 같은 KIS 줄에 5분봉
 * (:x0 의 12건)이 서 있으면 현재가를 다 받고도 그 뒤까지 회차가 안 끝나 다음 분 현재가를 건너뛰었다 — :x0 회차의 1/3 이 1분을
 * 넘겼고(159회 중 54, 5분봉만 없는 :x5 는 158회 중 1, 12-21 ~ 12-28) 마감 동시호가 15:21 이 비었다.
 * 락이 이름마다라 둘은 서로를 막지 않는다. KIS 순서는 페이서 우선순위가 지킨다(현재가 먼저)
 */
export const krMinuteJobs = (deps: KrMinuteJobDeps) => [
  {
    name: "kr-quote-poll",
    expression: "* * * * *",
    run: async () => {
      await deps.pollQuotes.execute();
      // 보유 평가는 시세 회차 바로 뒤 — 같은 분에 같은 값을 본다(F011 슬라이스 3b)
      await deps.revalueHoldings.execute();
      // 시간외 단일가 — 16:11 … 18:01 10분마다만(유스케이스가 정한다). 그 시간엔 현재가 회차가 쉰다
      await deps.pollAfterHours?.execute();
    },
  },
  {
    name: "kr-market-status",
    expression: "* * * * *",
    run: async () => {
      // 지수가 던지면 뒤 둘도 돌지 않는다 — 추정은 이 지수가 쌓은 분 기록을 본다
      await deps.pollIndices.execute();
      // 시장 상태(F016 단계 A) — 서킷브레이커 추정은 방금 쌓은 지수 분 기록을 본다. VI 는 시장 전체 한 번(쪽 30건).
      // 추정 실패가 VI 를 막지 않게 따로 잡는다
      await deps.inferMarketActions.execute().catch((e) => logger.warn(`서킷브레이커 추정 실패 — ${(e as Error).message}`));
      await deps.pollViEvents.execute().catch((e) => logger.warn(`VI 현황 실패 — ${(e as Error).message}`));
    },
  },
];
