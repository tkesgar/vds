import type { Plugin } from "vite";
import { compile, type VDSCompilerOptions } from "./index";

export interface VDSPluginOptions extends VDSCompilerOptions {}

const RAW_QUERY = /(?:^|&)(?:raw|url)(?:&|$)/;

/**
 * Vite plugin that compiles `.vds` imports into a module whose default export
 * is the compiled output (`{ entries, customEntries }`). Compilation happens
 * at build time, so the compiler and YAML parser stay out of the client bundle.
 *
 * Imports with a `?raw` or `?url` query are left to Vite's asset handling.
 */
export function vds(options: VDSCompilerOptions = {}): Plugin {
  return {
    name: "vds",
    enforce: "pre",
    transform(source, id) {
      const [file, query] = id.split("?", 2);
      if (!file?.endsWith(".vds")) return null;
      if (query && RAW_QUERY.test(query)) return null;

      const output = compile(source, options);
      return {
        code: `export default ${JSON.stringify(output)};\n`,
        map: null,
      };
    },
  };
}
