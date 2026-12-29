import { compile } from "@vue/compiler-dom";
import { registerRuntimeCompiler, type RenderFunction } from "vue-termui";
import * as runtime from "vue-termui";

const cache = new Map<string, RenderFunction>();

/**
 * Compiles a Vue template string to a render function using `vue-termui`'s
 * runtime-core helpers, mirroring what `vue/dist/vue.esm-bundler.js` does for
 * the web demo. VDS emits Vue template strings, so the host must provide this
 * bridge to render them.
 */
function compileToFunction(template: string): RenderFunction {
  const cached = cache.get(template);
  if (cached) return cached;

  const { code } = compile(template, { mode: "function" });
  const render = new Function("Vue", code)(runtime) as RenderFunction & { _rc?: boolean };
  render._rc = true;
  cache.set(template, render);
  return render;
}

export function installRuntimeCompiler(): void {
  registerRuntimeCompiler(compileToFunction);
}
