import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Unit tests: no browser, no server. jsdom pretends to be a browser. The "@/..." alias matches tsconfig.json.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/unit/setup.ts"],
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    css: { modules: { classNameStrategy: "non-scoped" } },
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["lib/**/*.{ts,tsx}", "components/site/**/*.tsx"],
      reporter: ["text-summary", "text", "html"],
      reportsDirectory: "./coverage",
    },
  },
});
