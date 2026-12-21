import cron, { ScheduledTask } from "node-cron";

import { logger } from "../config/logger";

import { recordRun, recordSkipped } from "./runLedger";
import { onWake, type WakeEvent } from "./wake";

/**
 * cron 등록 지점.
 *
 * **워커는 스케줄과 락만 담당한다**(`server-architecture.md` §7). 유스케이스는
 * `application` 에 있고 워커는 그것을 부른다. 같은 유스케이스를 HTTP 와 스케줄러가
 * 모두 부를 수 있어야 한다.
 *
 * 겹쳐 도는 것을 막는 **인프로세스 락**이 여기 있다. 단일 프로세스라 이걸로 충분하고,
 * 프로세스가 늘면 그때 분산 락으로 바꾼다 — 바꿀 곳이 이 파일 하나다.
 *
 * ## 놓친 회차(`catchUp`)
 *
 * node-cron v4 는 이벤트 루프가 멈췄다 깨어나면(맥 수면 · 긴 동기 작업) 지나간 회차를 `missed execution` 경고만
 * 남기고 **다시 돌리지 않는다**. 매분 작업은 다음 분이 메우지만 하루 한 번 작업은 그날이 통째로 빠진다 —
 * 2026-10-26 18:41 수면에서 깨며 `kr-investor-flows`(18:40)가 로그 한 줄 없이 사라졌다(F011 슬라이스 6b).
 * `catchUp` 을 켠 작업은 놓친 회차를 깨어난 자리에서 **한 번** 돈다. 여러 회차를 놓쳐도 한 번이다 —
 * 그래서 켜는 작업은 "지금 돌면 밀린 것까지 따라잡는"(멱등 · 이어 받기) 작업이어야 한다.
 */
const running = new Set<string>();

/** 지금 도는 스케줄 작업 이름(락 안) — 이벤트 루프 막힘 감시(`loopWatch.ts`)가 범인을 적는다 */
export const runningJobs = (): string[] => [...running].sort();

/** 같은 깨어남에 놓친 회차 이벤트가 여러 개 와도 한 번만 돈다 */
const CATCH_UP_COALESCE_MS = 60_000;

const guarded = (name: string, task: () => Promise<void> | void) => async () => {
  if (running.has(name)) {
    logger.warn(`스케줄 중복 실행을 건너뛴다: ${name}`);
    recordSkipped(name);
    return;
  }
  running.add(name);
  try {
    // 회차마다 실행 원장 한 행(`SRV-REQ-066`) — 쓰기는 30초마다 모아서 한 문장
    await recordRun(name, task);
  } catch (error) {
    logger.error(`스케줄 실패: ${name}`, error);
  } finally {
    running.delete(name);
  }
};

/**
 * cron 밖에서(깸 — `wake.ts`) 같은 작업을 부를 때 — 같은 이름이면 같은 락이다. 도는 중이면 건너뛴다(그 회차가 따라잡는다)
 */
export const runGuarded = (name: string, task: () => Promise<unknown>) =>
  guarded(name, async () => {
    await task();
  })();

/**
 * 부팅 실행 — **cron 과 같은 락으로, 하나씩 차례로**(2026-11-17). 시장 워커가 부팅 때 일곱 작업을 락 밖에서 한꺼번에 돌려
 * ① 1 · 2분 주기 작업(가격 · 지표)의 cron 회차가 아직 도는 부팅 실행과 겹쳤고 ② 연결 풀이 몰려 재기동 뒤 1분쯤 지나
 * 패널 · 판단이 25초 동안 504 였다(BFF 예산 400ms, 실측 16:23:35~:56). 하나가 실패해도 다음을 돈다. 기다리지 않는다(서버 기동은 안 막는다)
 */
export const runAtBootInOrder = async (jobs: ReadonlyArray<{ name: string; run: () => Promise<unknown> }>) => {
  for (const job of jobs) await runGuarded(job.name, job.run);
};

/**
 * 놓친 회차를 한 번 따라 돈다. 이미 도는 중이면 그 회차가 따라잡는다.
 *
 * 길이 둘이다. ① node-cron `execution:missed` ② **깸(`wake.ts`)에 그 작업의 다음 회차가 잠든 사이에 지났나**.
 * ①만으로는 **프로세스가 뜬 뒤 첫 회차**를 못 잡는다 — node-cron 은 '지난 예정 시각'을 첫 박동 뒤에야 알아서, 첫 회차를
 * 자면서 지나치면 경고 · 이벤트 없이 하루를 통째로 건너뛴다(2026-11-16 18:55 재기동 → 11-17 08:40 코인 원인 스냅샷이 그렇게 사라짐,
 * 1분짜리 회차를 이벤트 루프를 막아 재현). 하루 한 번 작업은 재기동마다 첫 회차가 이 구멍이었다. 두 길이 같은 깨어남에 같이 와도 한 번
 */
export const attachCatchUp = (
  task: Pick<ScheduledTask, "on"> & { getNextRun?: () => Date | null },
  name: string,
  run: () => Promise<void>,
  now: () => number = Date.now,
  subscribeWake: (name: string, handler: (event: WakeEvent) => unknown) => void = onWake
) => {
  let lastAt = Number.NEGATIVE_INFINITY;
  const fire = (why: string) => {
    const t = now();
    if (running.has(name) || t - lastAt < CATCH_UP_COALESCE_MS) return;
    lastAt = t;
    logger.warn(`놓친 회차를 지금 돈다: ${name}${why}`);
    void run();
  };
  const nextRun = (): number | null => task.getNextRun?.()?.getTime() ?? null;
  let nextAt = nextRun();
  // 놓친 회차를 돌았으면 다음 회차를 새로 읽는다 — 옛 시각이 남으면 다음 깸이 같은 회차를 또 돌렸다(12-17 16:31 · 16:46 패널 실측)
  task.on("execution:missed", () => {
    fire("");
    nextAt = nextRun();
  });
  task.on("execution:started", () => {
    nextAt = nextRun();
  });
  // 비교는 깬 시각이 아니라 **지금** — 깸 구독은 차례로 돌아 이 구독이 몇십 분 뒤에 불리기도 한다. 깬 시각과 비교하고
  // 다음 회차를 지금 기준으로 다시 읽으면 그 사이에 지난 회차가 사라졌다(12-03 12:30 panel-cell-check, `SRV-REQ-252`)
  subscribeWake(`catch-up:${name}`, (event) => {
    if (nextAt !== null && nextAt <= Math.max(event.to.getTime(), now())) fire(" (깸 — 잠든 사이 회차)");
    nextAt = nextRun();
  });
};

export const schedule = (
  name: string,
  expression: string,
  task: () => Promise<void> | void,
  options: {
    /** 장 시간처럼 벽시계에 묶인 작업은 시간대를 준다(국내 주식 = `Asia/Seoul`). 없으면 프로세스 시간대 */
    timezone?: string;
    /** 놓친 회차를 깨어난 자리에서 한 번 돈다(머리 주석). 하루 몇 번 도는 멱등 작업만 켠다 */
    catchUp?: boolean;
  } = {}
): ScheduledTask => {
  const run = guarded(name, task);
  const scheduled = cron.schedule(expression, run, options.timezone ? { timezone: options.timezone } : undefined);
  if (options.catchUp) attachCatchUp(scheduled, name, run);
  return scheduled;
};
