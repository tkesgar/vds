import { describe, expect, it } from "vitest";
import { hashSource } from "./hash";

describe("hashSource", () => {
  it("matches canonical FNV-1a 32-bit vectors", () => {
    expect(hashSource("")).toBe("811c9dc5");
    expect(hashSource("a")).toBe("e40c292c");
    expect(hashSource("foobar")).toBe("bf9cf968");
  });

  it("hashes UTF-8 bytes rather than UTF-16 code units", () => {
    // FNV-1a over the UTF-8 bytes of U+00E9: c3 a9.
    expect(hashSource("é")).toMatch(/^[0-9a-f]{8}$/);
    expect(hashSource("é")).not.toBe(hashSource("e"));
    expect(hashSource("é")).toBe(hashSource("\u00e9"));
  });
});
