// `node --test scripts/validate-rows.test.mjs` — done 전 검사 7번 경계(`DEV-001`)
import assert from "node:assert/strict";
import test from "node:test";

import { missingValidateRows } from "./validate-rows.mjs";

const FULL = `
| 상태 | 결과 | 근거 |
|---|---|---|
| 로딩(route 지연) | 충족 | 스켈레톤 |
| 조회 실패 | 충족 | 안내 문구 |
| 로그아웃 | 해당 없음 | 공개 화면이라 갈래 없음 |
| 1440 · 1280 · 1024 · 900 · 768 | 충족 | 가로 넘침 0 |
| /m 390 · 360 | 충족 | 넘침 0 |
| 번들 | 충족 | main 을 별도 worktree 로 나란히 170 → 170 kB |

## 범위 밖
없음
`;

test("다 적으면 빠진 것 0", () => assert.deepEqual(missingValidateRows(FULL), []));

test("행이 없으면 그 이름이 빠진다", () => {
  const text = FULL.replace(/\| 로딩.*\n/, "").replace(/\| \/m 390.*\n/, "");
  assert.deepEqual(missingValidateRows(text), ["로딩", "휴대폰 390", "휴대폰 360"]);
});

test("이름표만 있고 칸이 비면 적지 않은 것", () => {
  const text = FULL.replace("| 로그아웃 | 해당 없음 | 공개 화면이라 갈래 없음 |", "| 로그아웃 |  |  |");
  assert.deepEqual(missingValidateRows(text), ["로그아웃"]);
});

test("표 밖 문장에만 있으면 세지 않는다", () => {
  const text = FULL.replace(/\| 로딩.*\n/, "") + "\n로딩도 봤다\n";
  assert.deepEqual(missingValidateRows(text), ["로딩"]);
});

test("폭 숫자는 낱말로만 — 13900 같은 숫자에 걸리지 않는다", () => {
  const text = FULL.replace("1440 · 1280 · 1024 · 900 · 768", "1440 · 1280 · 1024 · 13900 · 768");
  assert.deepEqual(missingValidateRows(text), ["폭 900"]);
});

test("main 만 있고 대조 표지가 없으면 빠진다", () => {
  const text = FULL.replace("main 을 별도 worktree 로 나란히", "main 기준");
  assert.deepEqual(missingValidateRows(text), ["main 대조"]);
});

test("범위 밖 절이 없으면 빠진다", () => {
  assert.deepEqual(missingValidateRows(FULL.replace("## 범위 밖", "## 기타")), ["범위 밖"]);
});

// ── 전 영역(2026-12-04 — 서버 REQ 가 서버 검증 스킬만 돌고 화면 · 버그 검증이 빠졌다) ──
const SERVER_FULL = `
| 행 | 결과 | 근거 |
|---|---|---|
| 한도 · 응답 | 충족 | 새 코드 서버 4020 · 실토큰 31번째 429 |
| 실패 | 충족 | 라우트 주입 429 · 연결 끊김 |
| 로그아웃 | 충족 | 토큰 없음 401 |
| 화면 · 폭 | 충족 | 받는 화면 SOL 상세 1440 |
| main 대조 | 충족 | 떠 있는 main 서버 31번째 200 |
| 버그 검증 1회차 | 결함 0 | 소비처 3곳 |

## 범위 밖
없음
`;

test("서버 — 다 적으면 빠진 것 0 · BFF 도 같은 표", () => {
  assert.deepEqual(missingValidateRows(SERVER_FULL, "salt-server"), []);
  assert.deepEqual(missingValidateRows(SERVER_FULL, "bff"), []);
});

test("서버 — 화면 · 버그 검증 행이 없으면 빠진다(해설 스트림 호출 제한 처음 판 모양)", () => {
  const text = SERVER_FULL.replace(/\| 화면.*\n/, "").replace(/\| 버그 검증.*\n/, "");
  assert.deepEqual(missingValidateRows(text, "salt-server"), ["화면", "버그 검증"]);
});

test("서버 — 화면이 없는 REQ 는 해당 없음 사유로 통과", () => {
  const text = SERVER_FULL.replace(/\| 화면.*\n/, "| 화면 | 해당 없음 | 워커만 — 응답을 받는 화면 없음 |\n");
  assert.deepEqual(missingValidateRows(text, "salt-server"), []);
});

test("서버 — 실데이터 표지가 없으면 빠진다", () => {
  const text = SERVER_FULL.replace("실토큰", "토큰");
  assert.deepEqual(missingValidateRows(text, "salt-server"), ["실데이터"]);
});

test("서버 표에는 폭 · 로딩 행을 요구하지 않는다", () => {
  assert.ok(!missingValidateRows("| x | y |\n", "salt-server").includes("로딩"));
});

const FORECAST_FULL = `
| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 충족 | 실 DB --dry-run 뒤 실행 한 번 |
| 누수 | 통과 | test_leakage 12 |
| main 대조 | 충족 | main 실행 트리 결과와 나란히 |
| 버그 검증 1회차 | 결함 0 | 뷰 소비처 서버 2곳 |

## 범위 밖
없음
`;

test("예측 — 다 적으면 0 · 누수 행이 없으면 빠진다", () => {
  assert.deepEqual(missingValidateRows(FORECAST_FULL, "salt-forecast"), []);
  assert.deepEqual(missingValidateRows(FORECAST_FULL.replace(/\| 누수.*\n/, ""), "salt-forecast"), ["누수"]);
});

test("영역을 안 주면 프론트 표 — 예전 호출 그대로", () => {
  assert.deepEqual(missingValidateRows(FULL), []);
});

test("보는 영역 — 프론트 · BFF · 서버 · 예측만", async () => {
  const { checksValidateRows } = await import("./validate-rows.mjs");
  assert.deepEqual(["salt-microFe", "bff", "salt-server", "salt-forecast", "pm", ""].map(checksValidateRows), [true, true, true, true, false, false]);
});
