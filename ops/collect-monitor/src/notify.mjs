// macOS 알림(OPS-006 FR-10) — 상태가 바뀔 때만(히스테리시스는 judge.mjs). 여러 줄은 한 번에 묶는다.
import { execFile } from "node:child_process";

const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').slice(0, 220);

export const notifyMac = (batch) => {
  const enter = batch.filter((b) => b.fire === "enter");
  const leave = batch.filter((b) => b.fire === "leave");
  const title = enter.length ? `수집 ■ ${enter.length}줄 ${enter.length === 1 ? enter[0].state === "stall" ? "멈춤" : "중단" : "문제"}` : `수집 ● ${leave.length}줄 회복`;
  const body = [...enter.map((b) => `■ ${b.id} ${b.name} — ${b.note}`), ...leave.map((b) => `● ${b.id} ${b.name} 회복`)].join("\n");
  const script = `display notification "${esc(body)}" with title "${esc(title)}" subtitle "http://127.0.0.1:4090"`;
  execFile("osascript", ["-e", script], { timeout: 5000 }, () => {});
};
