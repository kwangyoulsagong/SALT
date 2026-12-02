import { createRatePacer, type AdaptivePacing, type RatePacer } from "../../pacer";

/**
 * KIS 한도 재생 시뮬레이션(`SRV-REQ-071`) — **실제 페이서**를 가상 시계 위에서 돌리고, 상대(모의 서버)는 모형으로 흉내 낸다.
 *
 * 모의 서버 한도는 공개 수치가 없다. 그래서 관측에 맞춘 **모형 셋**을 두고 고친 쪽을 셋 다에서 잰다 — 모형 하나에만 맞춘 수리는
 * 그 모형이 틀리면 같이 틀린다. 맞춘 관측(서버 로그 11-16 ~ 11-20 · 12-02, 11-11 실측):
 *
 * | 관측 | 값 |
 * |---|---|
 * | 1건/s 고정 간격 장중 초과율 — 평균 속도와 무관(0.1 ~ 1.0건/s 창 모두 1.5 ~ 4.5%) | 1.65% (120,004호출 중 1,983) |
 * | 1.8건/s | 31% (11-11 09:00, `5cd10724`) |
 * | 초과 뒤 재시도(1.5 ~ 2.5초 뒤)가 또 초과 | 7.8% (2,075 중 162) — 기저의 약 4배: 초과가 **몰려** 온다 |
 * | 초과 줄 중 앞 초과와 10초 넘게 떨어진 것(무리의 첫 초과) | 52% |
 *
 * - `second` — 상대가 **달력 1초에 1건**만 받는다. 도착 = 출발 + 지연(30ms + 지수 꼬리). 1초 간격이어도 앞 건이 늦게 · 뒷 건이 일찍
 *   닿으면 같은 1초가 된다
 * - `inflight` — 상대가 **처리 중 2건**까지만 받는다. 처리 시간 로그정규(중앙 1.1초)
 * - `busy` — `second` 위에 **가끔 몇 초 바빠지는 구간**(모의 서버를 같이 쓰는 남들)을 얹었다 — 그동안 `busyGapMs` 에 1건만 받는다.
 *   위 표 셋째 · 넷째 줄(몰림)을 재현하는 것은 이 모형뿐이다
 */
export type KisModel = "second" | "inflight" | "busy";

export interface SimOptions {
  model: KisModel;
  /**
   * `before` — 고치기 전(고정 간격 + 초과마다 쉬기 두 배). `guard` — 고정 간격 + **새 신호만** 쉬기.
   * `adaptive` — 적응 간격(`adaptive` 손잡이) + 새 신호만 쉬기
   */
  variant: "before" | "guard" | "adaptive";
  /** 10분 창마다 부를 건수 — 매분 1/10 씩, 회차 셋으로 나눠 선다(cron 회차 모양) */
  windows: number[];
  perSecond?: number;
  maxInFlight?: number;
  seed?: number;
  /** `variant: adaptive` 의 손잡이 — 없으면 페이서 기본 */
  adaptive?: Partial<AdaptivePacing>;
  /** 모형 손잡이 — 기본은 위 관측에 맞춘 값 */
  jitterMeanMs?: number;
  serviceSigma?: number;
  busyJitterMeanMs?: number;
  busyEveryMs?: number;
  busyMeanMs?: number;
  busyGapMs?: number;
}

export interface SimResult {
  /** 상대에 닿은 건수(재시도 포함 — 로그 `호출` 과 같은 기준) */
  calls: number;
  rateLimited: number;
  ratio: number;
  /** 성공한 요청 수 */
  succeeded: number;
  /** 재생 구간(창 수 × 10분) 안에 성공한 요청 — 줄이 늘 차 있으면(포화) 이것이 처리량 = 받는 양 */
  succeededInSpan: number;
  /** 재시도 3회를 다 쓰고 실패한 요청 */
  lost: number;
  /** 줄에 선 뒤 성공까지 걸린 시간 p95(ms) */
  p95WaitMs: number;
  /** 첫 재시도가 또 초과한 비율(관측 7.8%) */
  retryOverflowShare: number;
  /** 앞 초과와 10초 넘게 떨어진 초과의 비율(관측 52%) */
  clusterHeadShare: number;
}

export const SIM_DEFAULTS = {
  jitterMeanMs: 130,
  serviceSigma: 0.35,
  /** `busy` 모형 평소 상태의 지연 꼬리 — 몰림 몫을 뺀 나머지(약 0.9%)에 맞춘다 */
  busyJitterMeanMs: 60,
  busyEveryMs: 400_000,
  busyMeanMs: 8_000,
  busyGapMs: 2_500,
} as const;

const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** 가상 시계 — 타이머를 시각 순으로 깨우고, 깨울 때마다 매크로태스크 한 번 양보해 약속 사슬이 다 돌게 한다 */
class VirtualClock {
  t = 0;
  private seq = 0;
  private timers: { at: number; seq: number; resolve: () => void }[] = [];
  now = () => this.t;
  sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      const timer = { at: this.t + Math.max(0, ms), seq: this.seq++, resolve };
      // 정렬 삽입 — 타이머는 많아야 수백
      let i = this.timers.length;
      while (i > 0 && (this.timers[i - 1].at > timer.at || (this.timers[i - 1].at === timer.at && this.timers[i - 1].seq > timer.seq))) i--;
      this.timers.splice(i, 0, timer);
    });
  async drain() {
    for (;;) {
      await new Promise((r) => setImmediate(r));
      const next = this.timers.shift();
      if (!next) return;
      this.t = next.at;
      next.resolve();
    }
  }
}

class RateLimited extends Error {}

// `KisClient` · `withRetry` 와 같은 값
const COOLDOWN_BASE_MS = 1_000;
const COOLDOWN_MAX_MS = 8_000;
const RETRIES = 3;
const RETRY_BASE_MS = 500;
const ROUNDS_PER_MINUTE = 3;
/** 상대 시계와 우리 시계의 어긋남 — 위상이 밀리며 훑으므로 값 자체는 결과를 거의 안 바꾼다 */
const SERVER_CLOCK_OFFSET_MS = 437;

export const simulateKis = async (options: SimOptions): Promise<SimResult> => {
  const { model, variant, windows, perSecond = 1, maxInFlight, seed = 7 } = options;
  const m = { ...SIM_DEFAULTS, ...Object.fromEntries(Object.entries(options).filter(([k, v]) => k in SIM_DEFAULTS && v !== undefined)) };
  const clock = new VirtualClock();
  const rand = mulberry32(seed);
  const exp = (mean: number) => -mean * Math.log(1 - rand());
  const pacer: RatePacer = createRatePacer({
    perSecond,
    maxInFlight,
    now: clock.now,
    // 진짜 타이머는 늦게 깬다(1 ~ 4ms) — 고정 간격의 출발 위상이 그만큼씩 밀려 상대의 1초 경계를 훑는다
    sleep: (ms: number) => clock.sleep(ms + 1 + 3 * rand()),
    adaptive: variant === "adaptive" ? { maxIntervalMs: (1_000 / perSecond) * 2, ...options.adaptive } : undefined,
  });

  // ── 상대 모형 ──
  const acceptedPerSecond = new Map<number, number>();
  let inService = 0;
  // 바쁜 구간 — 미리 뽑아 둔다(시각 순)
  const spanMs = windows.length * 600_000;
  const busy: { from: number; to: number }[] = [];
  for (let t = exp(m.busyEveryMs); t < spanMs * 2; t += exp(m.busyEveryMs)) busy.push({ from: t, to: t + exp(m.busyMeanMs) });
  let lastBusyAccept = Number.NEGATIVE_INFINITY;
  const isBusy = (t: number) => busy.some((b) => b.from <= t && t < b.to);

  const server = async (): Promise<void> => {
    if (model === "busy") {
      await clock.sleep(30 + exp(m.busyJitterMeanMs));
      if (isBusy(clock.t)) {
        if (clock.t - lastBusyAccept < m.busyGapMs) {
          await clock.sleep(30);
          throw new RateLimited();
        }
        lastBusyAccept = clock.t;
      }
    }
    if (model === "second" || model === "busy") {
      if (model === "second") await clock.sleep(30 + exp(m.jitterMeanMs));
      const sec = Math.floor((clock.t + SERVER_CLOCK_OFFSET_MS) / 1_000);
      const n = acceptedPerSecond.get(sec) ?? 0;
      if (n >= 1) {
        await clock.sleep(30);
        throw new RateLimited();
      }
      acceptedPerSecond.set(sec, n + 1);
      if (acceptedPerSecond.size > 64) acceptedPerSecond.delete(acceptedPerSecond.keys().next().value!);
      await clock.sleep(1_000 + 1_000 * rand());
      return;
    }
    await clock.sleep(30);
    if (inService >= 2) {
      await clock.sleep(30);
      throw new RateLimited();
    }
    inService++;
    // 로그정규 — 중앙 1.1초(Box-Muller)
    const z = Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
    await clock.sleep(1_100 * Math.exp(m.serviceSigma * z));
    inService--;
  };

  // ── 부르는 쪽 — KisClient.send 와 같은 순서 ──
  let calls = 0;
  let rateLimited = 0;
  let cooldownMs = COOLDOWN_BASE_MS;
  const overflowAt: number[] = [];
  const firstRetries = { sent: 0, overflowed: 0 };
  const send = (attempt: number) =>
    pacer.run(async (startedAt) => {
      calls++;
      if (attempt === 1) firstRetries.sent++;
      try {
        await server();
        cooldownMs = COOLDOWN_BASE_MS;
      } catch (error) {
        rateLimited++;
        overflowAt.push(clock.now());
        if (attempt === 1) firstRetries.overflowed++;
        const fresh = variant === "before" ? true : pacer.slowDown(startedAt);
        if (fresh) {
          pacer.pauseUntil(clock.now() + cooldownMs);
          cooldownMs = Math.min(cooldownMs * 2, COOLDOWN_MAX_MS);
        }
        throw error;
      }
    });

  let succeeded = 0;
  let succeededInSpan = 0;
  let lost = 0;
  const waits: number[] = [];
  const request = async () => {
    const queuedAt = clock.now();
    for (let attempt = 0; attempt <= RETRIES; attempt++) {
      try {
        await send(attempt);
        succeeded++;
        if (clock.now() <= spanMs) succeededInSpan++;
        waits.push(clock.now() - queuedAt);
        return;
      } catch {
        if (attempt === RETRIES) break;
        await clock.sleep(RETRY_BASE_MS * 2 ** attempt);
      }
    }
    lost++;
  };

  const all: Promise<void>[] = [];
  // 매분 회차 셋(시세 폴링 · 분봉 · 부가 — 앞의 DB 조회만큼 늦게 줄에 선다: 분 머리 + 0 ~ 30초)이 그 분 몫을 나눠 한꺼번에 세운다
  const rounds: { at: number; n: number }[] = [];
  for (const [w, count] of windows.entries()) {
    for (let minute = 0; minute < 10; minute++) {
      const n = Math.floor(count / 10) + (minute < count % 10 ? 1 : 0);
      for (let r = 0; r < ROUNDS_PER_MINUTE; r++) {
        const share = Math.floor(n / ROUNDS_PER_MINUTE) + (r < n % ROUNDS_PER_MINUTE ? 1 : 0);
        rounds.push({ at: w * 600_000 + minute * 60_000 + 30_000 * rand(), n: share });
      }
    }
  }
  rounds.sort((a, b) => a.at - b.at);
  const schedule = async () => {
    for (const { at, n } of rounds) {
      if (at > clock.t) await clock.sleep(at - clock.t);
      for (let i = 0; i < n; i++) all.push(request());
    }
  };
  const scheduling = schedule();
  await clock.drain();
  await scheduling;
  await Promise.all(all);

  waits.sort((a, b) => a - b);
  overflowAt.sort((a, b) => a - b);
  const heads = overflowAt.filter((t, i) => i === 0 || t - overflowAt[i - 1] > 10_000).length;
  return {
    calls,
    rateLimited,
    ratio: calls === 0 ? 0 : rateLimited / calls,
    succeeded,
    succeededInSpan,
    lost,
    p95WaitMs: waits[Math.floor(waits.length * 0.95)] ?? 0,
    retryOverflowShare: firstRetries.sent === 0 ? 0 : firstRetries.overflowed / firstRetries.sent,
    clusterHeadShare: overflowAt.length === 0 ? 0 : heads / overflowAt.length,
  };
};
