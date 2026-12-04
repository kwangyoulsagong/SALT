/**
 * 프론트 REQ 체크리스트가 `validate` 스킬 2 · 3절 행을 다 적었는가 (`DEV-001` 7번, 2026-12-04).
 *
 * 스킬에 적어도 행을 대조하지 않고 끝내 로딩 · 실패 · 로그아웃 · 휴대폰 위치가 빠졌다(2026-12-04 내 기준 폼 1회차).
 * 해 봤는지는 기계가 모른다 — 대신 행마다 결과나 사유가 적혀 있어야 done 이 된다. 해당이 없으면 그 행에 "해당 없음 — 사유".
 *
 * 행 = 표의 한 줄(`|` 로 시작). 이름표만 있고 나머지 칸이 비면 적지 않은 것으로 본다.
 */
export const VALIDATE_ROWS = [
  { name: "로딩", test: /로딩/ },
  { name: "실패", test: /실패/ },
  { name: "로그아웃", test: /로그아웃|게스트|비로그인/ },
  ...["1440", "1280", "1024", "900", "768"].map((w) => ({ name: `폭 ${w}`, test: new RegExp(`\\b${w}\\b`) })),
  ...["390", "360"].map((w) => ({ name: `휴대폰 ${w}`, test: new RegExp(`\\b${w}\\b`) })),
  { name: "main 대조", test: /\bmain\b.*(worktree|나란히|대조)|(worktree|나란히|대조).*\bmain\b/ },
];

/** 이름표 말고도 내용이 있는 표 행인가 — 칸 셋 이상 · 이름표 칸 밖에 글자 */
const filledRow = (line) => {
  const cells = line.split("|").slice(1, -1).map((c) => c.trim());
  return cells.length >= 2 && cells.slice(1).some((c) => c && !/^[-:]+$/.test(c));
};

/** 빠진 행 이름 목록. `범위 밖` 은 표가 아니라 절 제목이어도 된다 */
export const missingValidateRows = (text) => {
  const rows = text.split("\n").filter((l) => l.trim().startsWith("|") && filledRow(l.trim()));
  const missing = VALIDATE_ROWS.filter(({ test }) => !rows.some((r) => test.test(r))).map(({ name }) => name);
  if (!/범위 밖/.test(text)) missing.push("범위 밖");
  return missing;
};
