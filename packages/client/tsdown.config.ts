import { defineConfig } from "tsdown";

export default defineConfig({
  entry: "src/index.ts",
  format: "esm",
  platform: "node",
  target: "es2022",
  clean: true,
  external: [
    "effect",
    "@effect/platform",
    "@effect/platform-node",
    "@effect/experimental",
    "@effect-devtools/core",
    "@effect-devtools/server"
  ],
  dts: {
    build: true,
    only: false,
  },
  outDir: "dist",
});