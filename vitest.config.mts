import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    // Generous, so that a busy computer does not fail the tests with a megabyte of text.
    testTimeout: 40_000,
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
});
