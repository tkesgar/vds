import { defineConfig } from "vite";
import vueTermui from "vue-termui/vite";
import { vds } from "../../packages/vds/src/vite";

export default defineConfig({
  plugins: [vueTermui(), vds()],
});
