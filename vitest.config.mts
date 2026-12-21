import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**"],
      // The totals when these were set, minus 2 and rounded down: coverage may
      // not fall below them. Raise them when coverage rises.
      thresholds: {
        lines: 97,
        statements: 97,
        branches: 95,
        functions: 97,
      },
    },
  },
});
