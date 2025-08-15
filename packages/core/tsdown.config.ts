import { defineConfig } from "tsdown";

export default defineConfig({
  entry: "src/index.ts",
  format: "esm",
  platform: "neutral",
  target: "es2022",
  clean: true,
  external: ["effect", "@effect/platform", "@effect/rpc"],
  dts: {
    build: true,
    only: false,
  },
  outDir: "dist",
});