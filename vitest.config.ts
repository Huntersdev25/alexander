import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Padrão node; testes de DOM declaram `@vitest-environment happy-dom`.
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
