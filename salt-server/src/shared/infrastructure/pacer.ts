import { setTimeout as delay } from "node:timers/promises";

/**
 * 외부 호출 **출발 간격** 제한 — 초당 `perSecond` 건을 **고르게** 출발시킨다.
 *
 * ## 왜 재시도로는 부족한가
 *
 * `withRetry` 는 429 를 **맞은 뒤에** 다시 건다. 호출하는 쪽이 동시에 수십 건을 던지면
 * 재시도도 같이 몰려서 다시 429 를 맞는다 — 2026-09-18 콜드 스타트에서 Upbit 429 가
 * 985건 쌓였고 그중 2건은 재시도 3회를 다 쓰고 수집에 실패했다(`SRV-REQ-006`
 * 체크리스트 §12). 레이트리밋은 **보내기 전에** 지켜야 0건이 된다.
 *
 * ## 왜 "1초에 N건"이 아니라 "간격"인가
 *
 * 처음에는 1초 창에 8건까지 한꺼번에 내보냈다. 429 가 985 → 27건으로 줄었지만 0이
 * 아니었다 — 창이 열리는 순간 8건이 **동시에** 출발하고, 응답 지연 편차 때문에 거래소
 * 쪽에서는 앞 창의 꼬리와 뒤 창의 머리가 같은 1초로 도착한다. 출발을 `1000 / N` ms
 * 간격으로 펴면 지연 편차가 그 간격보다 커야 몰린다.
 *
 * ## 무엇을 세나
 *
 * 응답 시간이 아니라 **출발 시각**이다. 거래소가 세는 것도 도착한 요청 수다.
 * 재시도도 한 건이다 — 그래서 부르는 쪽은 재시도 **안쪽**에서 `run` 을 쓴다.
 *
 * ## 출발 순서 — 우선순위, 같은 우선순위는 요청 순서
 *
 * 한도 하나를 여러 작업이 나눠 쓰면 "누가 먼저 나가나" 가 곧 한도가 모자랄 때 누가 밀리나다. 줄이 FIFO 하나면
 * 밤새 도는 일봉 백필 뒤에 보유 종목 시세가 선다(KIS — F011 FR-91). 그래서 `priority`(작을수록 먼저)를 받고,
 * 출발 자리가 날 때마다 **그 순간** 기다리는 것 중 가장 앞 우선순위(아래 나이 들이기를 더한 마감)를 보낸다 — 간격을 기다리는 동안 들어온
 * 급한 호출이 앞질러 나간다. 우선순위를 주지 않으면 전부 0 이라 예전과 같은 FIFO 다.
 *
 * ## 굶는 요청 0 — 나이 들이기(aging)
 *
 * 처음엔 순수 우선순위였다 — "부르는 쪽이 동시 호출 수를 묶어 두므로 높은 쪽 줄은 회차가 끝나면 빈다"고 봤다. 거짓이었다:
 * 동시 수를 묶어도 **회차가 몇 시간짜리면**(5분봉 1년 백필 2만 호출) 그 동안 줄이 한 번도 비지 않는다. 같은 결함이 두 번 났다 —
 * 전 종목 일봉이 투자자 동향을 굶김(2026-11-16 `17d54c69`), 5분봉 1년 백필이 전 종목 일봉(18:40~18:50 일봉 3회 · 분봉 1,003회)
 * · 시황 제목(17~18시 2분 회차 105번 건너뜀)을 굶김(2026-11-17, `SRV-REQ-057` FR-9). 호출처 우선순위를 고치는 것은 사례 수리다.
 *
 * 그래서 줄에 선 요청마다 **마감 = 선 시각 + 우선순위 × `agingMs`** 를 매기고, 자리가 나면 마감이 가장 이른 것을 보낸다
 * (같으면 먼저 선 것). 같은 순간에 선 요청끼리는 예전과 똑같이 우선순위 순이고, 낮은 우선순위는 한 단계당 `agingMs` 를 더
 * 기다리면 높은 쪽의 새 요청과 같은 줄에 선다 — 높은 쪽이 줄을 영원히 채워도 낮은 쪽 대기는 `(차이) × agingMs` + 앞선 몇 건으로
 * 묶인다. 우선순위를 다 0 으로 쓰는 쪽(Upbit)은 마감 = 선 시각이라 FIFO 그대로다.
 *
 * ## 간격을 상대에 맞춘다 — 적응 간격(AIMD, `SRV-REQ-071`)
 *
 * 고정 간격은 상대 한도의 **가장자리**에 선다. KIS 모의는 1건/s 간격에서도 초과가 장중 매일 0.1 ~ 4.9%(11-16 ~ 12-02) 남았고,
 * 평균 속도와 무관했다(10분 0.1건/s 창도 4.5%, 0.9건/s 창 2.5%) — 줄이 차는 순간엔 늘 1초 간격이고, 초과는 몰려 온다(첫 재시도가 또
 * 초과할 확률이 기저의 약 4배). `adaptive` 를 주면 새 초과 신호(`slowDown`)마다 간격을 `increaseFactor` 배로 넓히고, 출발 한 건마다
 * `recoverMsPerStart` 씩 기본 간격(`1000 / perSecond`)으로 돌아온다. 기본 간격보다 **빠르게는 절대 안 간다**. 주지 않으면 지금과 같은
 * 고정 간격이다(KIS 는 설정 `KIS_ADAPTIVE_PACING` 으로만 켠다 — 받는 양과 맞바꾸는 판단이라서).
 *
 * 넓힌 뒤 도착하는 초과 중 **넓히기 전에 이미 나간 호출**의 것은 같은 신호다(TCP 가 왕복 한 번에 한 번만 줄이는 것과 같다) —
 * 세면 동시에 떠 있던 2 ~ 3건이 간격을 연달아 넓혀 받는 양을 깎는다. 그래서 `slowDown` 은 그 호출이 나간 시각을 받는다.
 */
export interface RatePacer {
  /** `operation` 은 출발 시각(`now()`)을 받는다 — 초과가 오면 그 시각을 `slowDown` 에 넘긴다 */
  run<T>(operation: (startedAt: number) => Promise<T>, priority?: number): Promise<T>;
  /**
   * 이 시각까지 아무것도 출발시키지 않는다 — 상대가 한도 초과를 알렸을 때(KIS EGW00201). 쉬는 동안 줄은 그대로 쌓이고,
   * 끝나면 **간격대로** 다시 나간다. 예전엔 쉬기를 출발한 호출 안에서 했다 — 페이서는 그동안에도 자리를 내줘
   * 쉬기가 끝나는 순간 줄 전체가 한꺼번에 나가 다시 초과했다(2026-11-11, `SRV-REQ-057` FR-3)
   */
  pauseUntil(at: number): void;
  /**
   * 상대가 한도 초과를 알렸다 — `startedAt` 은 그 호출이 나간 시각. 마지막 감속 **뒤에** 나간 호출이면 새 신호라 `true`
   * (적응 간격이면 간격을 넓힌다). 그 전에 나간 호출이면 이미 반영한 신호라 `false` — 부르는 쪽도 쉬기를 더 늘리지 않는다
   */
  slowDown(startedAt: number): boolean;
  /** 지금 출발 간격(ms) — 관측용(KIS 10분 줄) */
  intervalMs(): number;
}

/** 적응 간격 — 위 "간격을 상대에 맞춘다" */
export interface AdaptivePacing {
  /** 넓힐 수 있는 간격 상한(ms) — 상대가 오래 막혀도 이보다 느려지지 않는다 */
  maxIntervalMs: number;
  /** 새 초과 신호 한 번에 간격을 몇 배로 — 기본 `DEFAULT_ADAPTIVE_INCREASE` */
  increaseFactor?: number;
  /** 출발 한 건마다 간격을 몇 ms 줄이나 — 기본 `기본 간격 / DEFAULT_ADAPTIVE_RECOVER_STARTS` */
  recoverMsPerStart?: number;
}

/** 적응 간격 기본 — 넓히는 배수 */
export const DEFAULT_ADAPTIVE_INCREASE = 1.25;
/** 적응 간격 기본 — 기본 간격만큼 돌아오는 데 드는 출발 수(1.25배에서 약 125건) */
export const DEFAULT_ADAPTIVE_RECOVER_STARTS = 500;

export interface RatePacerOptions {
  /** 초당 출발 건수. 출발 간격은 `1000 / perSecond` ms 다. */
  perSecond: number;
  /** 테스트용 주입. */
  now?: () => number;
  sleep?: (ms: number) => Promise<unknown>;
  /**
   * 동시에 응답을 기다리는 호출 상한 — 없으면 무제한(출발 간격만 지킨다). 상대가 출발 수가 아니라 **동시 처리 수**로 막을 때
   * (KIS 모의: 출발 0.54건/s 인데도 EGW00201 6.5%, 2026-11-11 `SRV-REQ-057` FR-3)
   */
  maxInFlight?: number;
  /**
   * 우선순위 한 단계의 값(ms) — 낮은 쪽이 이만큼 더 기다리면 한 단계 높은 쪽 새 요청과 같은 자리에 선다. 기본 30초:
   * 화면 폴링 한 회차(57종목 · 약 2건/s ≈ 30초)는 순수 우선순위처럼 앞서고, 몇 시간짜리 백필이 2분마다 도는 수집을
   * 회차째 막지는 못한다
   */
  agingMs?: number;
  /** 주면 적응 간격(AIMD) — 없으면 고정 간격(Upbit) */
  adaptive?: AdaptivePacing;
}

/** `agingMs` 기본 — 위 주석 */
export const DEFAULT_PACER_AGING_MS = 30_000;

interface Waiting {
  /** 선 시각 + 우선순위 × agingMs — 작을수록 먼저 */
  deadline: number;
  /** 같은 마감이면 먼저 선 것 */
  seq: number;
  start: (startedAt: number) => void;
}

export const createRatePacer = ({
  perSecond,
  now = Date.now,
  sleep = delay,
  maxInFlight = Number.POSITIVE_INFINITY,
  agingMs = DEFAULT_PACER_AGING_MS,
  adaptive,
}: RatePacerOptions): RatePacer => {
  if (!(agingMs > 0 && Number.isFinite(agingMs))) throw new Error(`agingMs 는 양의 유한수여야 한다: ${agingMs}`);
  const baseIntervalMs = 1_000 / perSecond;
  const maxIntervalMs = adaptive ? Math.max(baseIntervalMs, adaptive.maxIntervalMs) : baseIntervalMs;
  const increaseFactor = adaptive?.increaseFactor ?? DEFAULT_ADAPTIVE_INCREASE;
  const recoverMsPerStart = adaptive?.recoverMsPerStart ?? baseIntervalMs / DEFAULT_ADAPTIVE_RECOVER_STARTS;
  // 1 이하 배수 · 0 회복이면 한 번 넓힌 간격이 영영 안 돌아오거나 넓혀지지 않는다
  if (adaptive && !(increaseFactor > 1 && Number.isFinite(maxIntervalMs) && recoverMsPerStart > 0)) {
    throw new Error("adaptive 는 increaseFactor > 1 · 유한한 maxIntervalMs · recoverMsPerStart > 0 이어야 한다");
  }
  let intervalMs = baseIntervalMs;
  /** 마지막 감속 시각 — 이보다 먼저 나간 호출의 초과는 같은 신호 */
  let lastSlowDownAt = Number.NEGATIVE_INFINITY;
  let lastStart = Number.NEGATIVE_INFINITY;
  let nextStart = 0;
  let pausedUntil = 0;
  let inFlight = 0;
  let seq = 0;
  /** 대기 줄 — 길이는 부르는 쪽 동시 수의 합이라 수백 건 안쪽이다. 고를 때 한 번 훑는다 */
  const waiting: Waiting[] = [];
  let pumping = false;

  const takeNext = () => {
    let best = 0;
    for (let i = 1; i < waiting.length; i++) {
      const w = waiting[i];
      const b = waiting[best];
      if (w.deadline < b.deadline || (w.deadline === b.deadline && w.seq < b.seq)) best = i;
    }
    return waiting.splice(best, 1)[0].start;
  };

  // 출발 자리를 하나씩 내준다. 고르는 것은 간격을 기다린 **뒤** — 그사이 들어온 급한 호출이 앞선다
  const pump = async () => {
    if (pumping) return;
    pumping = true;
    try {
      // 자리가 다 찼으면 멈춘다 — 끝난 호출이 다시 깨운다(`run` 의 settle)
      while (inFlight < maxInFlight && waiting.length > 0) {
        // 기다린 사이 쉬기가 늘었을 수 있다 — 깨면 다시 잰다
        const wait = Math.max(nextStart, pausedUntil) - now();
        if (wait > 0) {
          await sleep(wait);
          continue;
        }
        const start = takeNext();
        const startedAt = now();
        nextStart = Math.max(startedAt, nextStart) + intervalMs;
        lastStart = startedAt;
        // 한 건 나갈 때마다 기본 간격 쪽으로 — 기본보다 빠르게는 안 간다
        if (intervalMs > baseIntervalMs) intervalMs = Math.max(baseIntervalMs, intervalMs - recoverMsPerStart);
        start(startedAt);
      }
    } finally {
      pumping = false;
    }
  };

  return {
    run(operation, priority = 0) {
      return new Promise((resolve, reject) => {
        // 출발은 동기로 — 출발 시각이 곧 자리를 받은 시각이다. 앞 호출의 실패는 뒤 호출을 막지 않는다
        const settle = () => {
          inFlight--;
          void pump();
        };
        const start = (startedAt: number) => {
          inFlight++;
          try {
            operation(startedAt).then(
              (value) => {
                settle();
                resolve(value);
              },
              (error) => {
                settle();
                reject(error);
              }
            );
          } catch (error) {
            settle();
            reject(error);
          }
        };
        waiting.push({ deadline: now() + priority * agingMs, seq: seq++, start });
        void pump();
      });
    },
    pauseUntil(at) {
      pausedUntil = Math.max(pausedUntil, at);
    },
    slowDown(startedAt) {
      // 감속 시각과 **같은** 밀리초에 나간 호출도 감속 전부터 떠 있던 것이다 — `<` 로 비교하면 같은 밀리초에 함께 나간 두 호출의
      // 초과가 쉬기를 두 번 키웠다(통합 검증에서 느린 환경일 때만 드러남, 2026-12-02). 같은 시각 = 옛 신호가 참이 되게
      // 감속 뒤 첫 출발은 적어도 1ms 뒤로 미룬다
      if (startedAt <= lastSlowDownAt) return false;
      lastSlowDownAt = now();
      nextStart = Math.max(nextStart, lastSlowDownAt + 1);
      if (adaptive) {
        intervalMs = Math.min(maxIntervalMs, intervalMs * increaseFactor);
        // 이미 잡아 둔 다음 출발도 새 간격으로 — 마지막 출발에서 잰다
        nextStart = Math.max(nextStart, lastStart + intervalMs);
      }
      return true;
    },
    intervalMs: () => intervalMs,
  };
};
