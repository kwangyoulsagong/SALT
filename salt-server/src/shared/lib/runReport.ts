import { AsyncLocalStorage } from "node:async_hooks";

/**
 * 회차 진척 보고(`SRV-REQ-066`) — 스케줄 회차 안에서 유스케이스가 "얼마나 왔나"를 실행 원장에 남긴다.
 *
 * 로그 줄로만 남기던 백필 위치 · 남은 양이 재기동 때 로그와 함께 사라졌다(11-20 ~ 12-02, `OPS-007`).
 * 유스케이스는 원장을 모른다 — 지금 회차의 진척 칸에 값을 얹기만 하고, 회차를 감싼 스케줄러(`scheduler.ts`)가
 * 끝날 때 한 행으로 쓴다. 회차 밖(HTTP · 시험)에서 부르면 아무 일도 하지 않는다.
 */
export interface RunProgress {
  /** 이 회차가 새로 쓴 행 */
  rows?: number;
  /** 백필 위치 — 회차 시작 · 끝(같으면 제자리 — 수집 모니터의 헛돌기 판정) */
  cursorBefore?: string;
  cursorAfter?: string;
  /** 남은 양(종목 · 쪽 등 — 단위는 note) */
  remaining?: number;
  note?: string;
}

const current = new AsyncLocalStorage<RunProgress>();

/** 회차 하나를 진척 칸과 함께 돈다 — 스케줄러만 부른다 */
export const runWithProgress = <T>(progress: RunProgress, fn: () => Promise<T>): Promise<T> => current.run(progress, fn);

/** 지금 회차의 진척 칸에 값을 얹는다. 같은 칸은 마지막 값이 남는다 */
export const reportRun = (progress: RunProgress): void => {
  const slot = current.getStore();
  if (slot) Object.assign(slot, progress);
};
