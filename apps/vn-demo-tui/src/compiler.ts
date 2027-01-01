import { compile } from "@vue/compiler-dom";
import { registerRuntimeCompiler, type RenderFunction } from "vue-termui";
import * as runtime from "vue-termui";

const cache = new Map<string, RenderFunction>();

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};

// The browser build of @vue/compiler-dom decodes attributes through `document`,
// which the terminal runtime does not provide. Decode the entities VDS emits
// and numeric character references directly instead.
function decodeEntities(raw: string): string {
  return raw.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (match, decimal, hex, name) => {
    if (name) return NAMED_ENTITIES[name.toLowerCase()] ?? match;
    const code = Number(decimal ?? `0x${hex}`);
    return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

/**
 * Compiles a Vue template string to a render function using `vue-termui`'s
 * runtime-core helpers, mirroring what `vue/dist/vue.esm-bundler.js` does for
 * the web demo. VDS emits Vue template strings, so the host must provide this
 * bridge to render them.
 */
function compileToFunction(template: string): RenderFunction {
  const cached = cache.get(template);
  if (cached) return cached;

  const { code } = compile(template, { mode: "function", decodeEntities });
  const render = new Function("Vue", code)(runtime) as RenderFunction & { _rc?: boolean };
  render._rc = true;
  cache.set(template, render);
  return render;
}

export function installRuntimeCompiler(): void {
  registerRuntimeCompiler(compileToFunction);
}
