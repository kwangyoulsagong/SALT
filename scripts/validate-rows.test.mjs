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
