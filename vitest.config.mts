import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    pool: "vmThreads",
    setupFiles: ["./vitest.setup.ts"],
    include: [
      "app/**/*.test.{ts,tsx}",
      "components/**/*.test.{ts,tsx}",
      "features/**/*.test.{ts,tsx}",
      "lib/**/*.test.{ts,tsx}",
      "test/**/*.test.{ts,tsx}",
      "next.config.test.ts",
    ],
    exclude: [
      "node_modules/**",
      ".next/**",
      ".agents/**",
      ".hillclimb/**",
      ".archify/**",
      "design-system/**",
      "docs/**",
      "e2e/**",
    ],
    restoreMocks: true,
    clearMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      exclude: [
        "**/*.test.{ts,tsx}",
        "**/fixtures.ts",
        "**/*-fixtures.ts",
        "messages/**",
        "e2e/**",
        "test/**",
      ],
      thresholds: {
        lines: 70,
      },
    },
  },
});
