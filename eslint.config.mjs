import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/(?:^|\\s)text-\\[\\d+(?:\\.\\d+)?px\\]/]",
          message:
            "Use a type token (text-label / text-label-strong) instead of arbitrary text-[..px].",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "coverage/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".agents/**",
    ".hillclimb/**",
    "design-system/**",
    "docs/**",
  ]),
]);

export default eslintConfig;
