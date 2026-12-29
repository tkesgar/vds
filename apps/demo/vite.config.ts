import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // Consume the compiler source directly so edits hot-reload without a library build.
      "@tkesgar/vds": fileURLToPath(new URL("../../packages/vds/src/index.ts", import.meta.url)),
      // The full build includes the runtime template compiler that the generated templates need.
      vue: "vue/dist/vue.esm-bundler.js",
    },
  },
});
