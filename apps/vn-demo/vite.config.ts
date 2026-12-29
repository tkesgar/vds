import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import { vds } from "../../packages/vds/src/vite";

export default defineConfig({
  plugins: [vue(), vds()],
  resolve: {
    alias: {
      // The full build includes the runtime template compiler that the generated templates need.
      vue: "vue/dist/vue.esm-bundler.js",
    },
  },
});
