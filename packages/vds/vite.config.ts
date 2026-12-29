import dts from "vite-plugin-dts";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [dts({ include: ["src"], exclude: ["src/**/*.test.ts"] })],
  build: {
    lib: {
      entry: {
        index: "src/index.ts",
        vite: "src/vite.ts",
      },
      formats: ["es"],
    },
    rollupOptions: {
      external: ["js-yaml", "vite"],
    },
    sourcemap: true,
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
