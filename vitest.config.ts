import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["@effect/vitest"],
    typecheck: {
      enabled: true
    },
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: [
        "node_modules/",
        "dist/",
        "**/*.config.ts",
        "**/*.d.ts"
      ]
    }
  },
  resolve: {
    alias: {
      "@effect-devtools/core": "./packages/core/src",
      "@effect-devtools/server": "./packages/server/src",
      "@effect-devtools/client": "./packages/client/src",
      "@effect-devtools/ui": "./packages/ui/src"
    }
  }
})