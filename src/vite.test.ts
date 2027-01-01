import { describe, expect, it } from "vitest";
import { compile } from "./index";
import { vds } from "./vite";

type Transform = (code: string, id: string) => unknown;

function transform(plugin: ReturnType<typeof vds>, code: string, id: string): unknown {
  const hook = plugin.transform;
  const fn = (typeof hook === "function" ? hook : hook?.handler) as Transform | undefined;
  if (!fn) throw new Error("vds plugin has no transform hook");
  return fn(code, id);
}

describe("vds Vite plugin", () => {
  it("compiles .vds modules to a default export of entries", () => {
    const code = transform(vds(), "[Sofia]\nHello!", "/project/dialogue.vds") as { code: string };
    expect(code.code).toBe(`export default ${JSON.stringify(compile("[Sofia]\nHello!"))};\n`);
  });

  it("forwards compiler options", () => {
    const result = transform(
      vds({ rootComponentName: "dialogue-message" }),
      "Hi",
      "/project/dialogue.vds",
    ) as { code: string };
    expect(result.code).toBe(
      `export default ${JSON.stringify(compile("Hi", { rootComponentName: "dialogue-message" }))};\n`,
    );
  });

  it("forwards implicitFrontmatter: false", () => {
    const source = ".speed: 30\nHello";
    const result = transform(
      vds({ implicitFrontmatter: false }),
      source,
      "/project/dialogue.vds",
    ) as {
      code: string;
    };
    expect(result.code).toBe(
      `export default ${JSON.stringify(compile(source, { implicitFrontmatter: false }))};\n`,
    );
  });

  it("ignores other files and raw or url queries", () => {
    const plugin = vds();
    expect(transform(plugin, "Hi", "/project/other.txt")).toBeNull();
    expect(transform(plugin, "Hi", "/project/dialogue.vds?raw")).toBeNull();
    expect(transform(plugin, "Hi", "/project/dialogue.vds?url")).toBeNull();
  });

  it("still compiles timestamped HMR requests", () => {
    const result = transform(vds(), "Hi", "/project/dialogue.vds?t=12345") as { code: string };
    expect(result.code).toBe(`export default ${JSON.stringify(compile("Hi"))};\n`);
  });
});
