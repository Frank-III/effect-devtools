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
    "@effect/rpc",
    "@effect/rpc-http",
    "@effect-devtools/core"
  ],
  dts: {
    build: true,
    only: false,
  },
  outDir: "dist",
});