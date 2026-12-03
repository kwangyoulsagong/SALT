import tseslint from "typescript-eslint";

/**
 * BFF 린트 (`BFF-REQ-150`). 서버 설정(`salt-server/eslint.config.mjs`)과 같은 ESLint 9 평면 설정이다.
 *
 * 스타일 규칙은 넣지 않는다. 넣는 것은 둘뿐이다.
 * 1. 쌓이던 것 — 쓰지 않는 코드, 값을 돌려주는 분기와 돌려주지 않는 분기가 섞인 함수
 * 2. `bff/CLAUDE.md` 규칙 중 기계로 셀 수 있는 것 — 컨트롤러 · 라우터가 서버를 직접 부르지 않는다,
 *    금액 기본값을 0 으로 채우지 않는다
 *
 * 경고 단계는 두지 않는다 — 전부 `error` 이고 `npm run lint` 가 `--max-warnings 0` 으로 돈다.
 */

/** 서버 호출은 서비스에 격리한다(`rest-contract.md` · `backend-integration.md`) */
const NO_DIRECT_BACKEND = {
  patterns: [
    {
      group: ["**/services/backend-api.service", "axios"],
      message: "컨트롤러 · 라우터는 서버를 직접 부르지 않는다 — 도메인 서비스에 둔다(rest-contract.md)",
    },
  ],
};

/**
 * 금액을 못 구하면 0 이 아니라 null 이다(`bff-architecture.md` §5 — 0원과 '모름'은 다르다). 금액 키는 이름 끝으로 센다.
 * 개수 · 일수 같은 0 기본값은 막지 않는다.
 */
const AMOUNT_KEY = "/(Krw|Amount|Pnl)$/";
const AMOUNT_ZERO_MESSAGE = "금액 기본값을 0 으로 채우지 않는다 — 모르면 null 을 준다(bff-architecture.md §5)";
const AMOUNT_ZERO_DEFAULT = [
  `Property[key.name=${AMOUNT_KEY}] > LogicalExpression[operator=/^(\\?\\?|\\|\\|)$/][right.value=0]`,
  `VariableDeclarator[id.name=${AMOUNT_KEY}] > LogicalExpression[operator=/^(\\?\\?|\\|\\|)$/][right.value=0]`,
].map((selector) => ({ selector, message: AMOUNT_ZERO_MESSAGE }));

export default [
  { ignores: ["dist/**", "node_modules/**"] },
  {
    files: ["src/**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    plugins: { "@typescript-eslint": tseslint.plugin },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      "consistent-return": "error",
      "no-unreachable": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { args: "after-used", argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" },
      ],
      "no-restricted-syntax": ["error", ...AMOUNT_ZERO_DEFAULT],
    },
  },
  {
    files: ["src/rest/controllers/**/*.ts", "src/rest/routes/**/*.ts"],
    ignores: ["**/__tests__/**"],
    rules: { "no-restricted-imports": ["error", NO_DIRECT_BACKEND] },
  },
];
