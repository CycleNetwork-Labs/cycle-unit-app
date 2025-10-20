import path from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "cycle-unit": path.resolve(__dirname, "./src/index.ts"),
    },
  },
  test: {
    include: ["../../tests/**/*.test.{ts,tsx}"],
    environment: "happy-dom",
    globals: true,
    setupFiles: path.resolve(__dirname, "../../tests/setup.ts"),
  },
});
