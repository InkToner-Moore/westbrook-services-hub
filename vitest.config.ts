import { defineConfig } from "vitest/config";
import path from "path";

// Unit tests for pure modules (shared/design, proxy/src). No browser, no Firebase.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@shared": path.resolve(__dirname, "./shared"),
    },
  },
  test: {
    include: ["shared/**/*.test.ts", "proxy/src/**/*.test.{js,ts}", "src/**/*.test.{ts,tsx}"],
    environment: "node",
  },
});
