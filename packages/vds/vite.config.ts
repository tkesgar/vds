import dts from "vite-plugin-dts";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [dts({ include: ["src"], exclude: ["src/**/*.test.ts"] })],
  build: {
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: "index",
    },
    rollupOptions: {
      external: ["js-yaml"],
    },
    sourcemap: true,
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
