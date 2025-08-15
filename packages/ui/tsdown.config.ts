import { defineConfig } from "tsdown";
import solid from "vite-plugin-solid";

export default defineConfig({
  entry: "src/index.tsx",
  format: "esm",
  platform: "browser",
  target: "es2022",
  plugins: [solid()],
  clean: true,
  external: [
    "effect",
    "@effect/platform",
    "@effect-devtools/core",
    "@effect-devtools/client",
    "solid-js",
    "solid-js/web",
    "solid-js/store",
    "clsx",
  ],
  dts: {
    build: true,
  },
  outDir: "dist",
});
