import { defineConfig } from "vite";
import vueTermui from "vue-termui/vite";
import { vds } from "../../src/vite";

export default defineConfig({
  plugins: [vueTermui(), vds()],
});
