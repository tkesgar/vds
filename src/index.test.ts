import { compile as compileVueTemplate } from "@vue/compiler-dom";
import { describe, expect, it, vi } from "vitest";
import { compile, type VDSCompilerContext, type VDSCompilerOptions } from "./index";

const DEFAULT_ID = /^[0-9a-f]{8}-\d+$/;

function contents(vds: string, opts?: VDSCompilerOptions): string[] {
  return compile(vds, opts).map((entry) => entry.content);
}

function vueErrors(template: string): string[] {
  const errors: string[] = [];
  compileVueTemplate(template, {
    onError: (error) => {
      errors.push(error.message);
    },
  });
  return errors;
}

describe("README examples", () => {
  it("compiles hello world", () => {
    expect(compile("Hello world!\n")).toEqual([
      { id: "7a78f512-0", content: "<vds-message>Hello world!</vds-message>" },
    ]);
  });

  it("compiles the usage example", () => {
    expect(compile("\n[Sofia]\nHello world!\n")).toEqual([
      {
        id: "d5695140-0",
        content: [
          "<vds-message>",
          "  <template #speaker>",
          "    <vds-speaker>Sofia</vds-speaker>",
          "  </template>",
          "Hello world!",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("compiles speaker and multiple entries", () => {
    const entries = compile("[Sofia]\nHello world!\n===\n[Lio]\nWho are you?");
    expect(entries.map((entry) => entry.id)).toEqual(["8f9e16f1-0", "8f9e16f1-1"]);
    expect(entries.map((entry) => entry.content)).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker>Sofia</vds-speaker>",
        "  </template>",
        "Hello world!",
        "</vds-message>",
      ].join("\n"),
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker>Lio</vds-speaker>",
        "  </template>",
        "Who are you?",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("compiles literal attributes and metadata", () => {
    const entries = compile("id: intro-1\n.foo: bar\n.baz: uwu\n.speed: 30\n---\nHello world!");
    expect(entries).toEqual([
      {
        id: "intro-1",
        content: `<vds-message :foo="'bar'" :baz="'uwu'" :speed="30">Hello world!</vds-message>`,
      },
    ]);
  });

  it("compiles dynamic attributes", () => {
    const entries = compile(
      [
        `.:variant: "player.hasMetSofia ? 'happy' : 'curious'"`,
        "---",
        "[Sofia]",
        "Hello, {{ player.name }}!",
      ].join("\n"),
    );
    expect(entries).toEqual([
      {
        id: "bc5bed3e-0",
        content: [
          `<vds-message :variant="player.hasMetSofia ? 'happy' : 'curious'">`,
          "  <template #speaker>",
          "    <vds-speaker>Sofia</vds-speaker>",
          "  </template>",
          "Hello, {{ player.name }}!",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("compiles event handlers and arguments", () => {
    const entries = compile(
      [
        ".@complete: quests.complete('introduction')",
        ".@click.once: dialogue.skip",
        "---",
        "Welcome to the guild!",
      ].join("\n"),
    );
    expect(entries).toEqual([
      {
        id: "2fa60a1a-0",
        content: `<vds-message @complete="quests.complete('introduction')" @click.once="dialogue.skip">Welcome to the guild!</vds-message>`,
      },
    ]);
  });

  it("preserves Vue template features in the body", () => {
    const body = [
      '<p v-if="player.hasMetSofia">Welcome back!</p>',
      "<p v-else>Have we met?</p>",
      '<item-preview :item="inventory.selectedItem" />',
      '<vds-typewriter :text="`Hello, ${player.name}!`" />',
    ].join("\n");
    expect(contents(`[Sofia]\n${body}`)).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker>Sofia</vds-speaker>",
        "  </template>",
        body,
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("compiles the full example", () => {
    const vds = [
      "id: intro-001",
      ".speed: 30",
      ".variant: neutral",
      ".:disabled: game.isPaused",
      ".@complete: dialogue.onMessageComplete",
      "---",
      "[Sofia]",
      "Hello, {{ player.name }}!",
      "",
      "I've been waiting for you.",
      "===",
      "id: intro-002",
      ".speed: 60",
      ".@complete: quests.complete('intro')",
      "---",
      "[Lio]",
      "Who are you?",
    ].join("\n");

    expect(compile(vds)).toEqual([
      {
        id: "intro-001",
        content: [
          `<vds-message :speed="30" :variant="'neutral'" :disabled="game.isPaused" @complete="dialogue.onMessageComplete">`,
          "  <template #speaker>",
          "    <vds-speaker>Sofia</vds-speaker>",
          "  </template>",
          "Hello, {{ player.name }}!",
          "",
          "I've been waiting for you.",
          "</vds-message>",
        ].join("\n"),
      },
      {
        id: "intro-002",
        content: [
          `<vds-message :speed="60" @complete="quests.complete('intro')">`,
          "  <template #speaker>",
          "    <vds-speaker>Lio</vds-speaker>",
          "  </template>",
          "Who are you?",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("compiles the complete options example", () => {
    const vds = [
      ".speed: 60",
      ".@complete: dialogue.next",
      "---",
      "[Sofia]",
      "Hello, {{ player.name }}!",
      "",
      "[pause]",
      "",
      "I've been waiting for you.",
    ].join("\n");

    const entries = compile(vds, {
      generateId: ({ index }) => `entry-${index + 1}`,
      frontmatter: {
        chapter: "introduction",
        ".speed": 30,
      },
      rootComponentName: "dialogue-message",
      speakerComponentName: "dialogue-character",
      speakerSlotName: "speaker",
      transformBody: (body) => body.replaceAll("[pause]", '<vds-pause :duration="500" />'),
    });

    expect(entries).toEqual([
      {
        id: "entry-1",
        chapter: "introduction",
        content: [
          '<dialogue-message :speed="60" @complete="dialogue.next">',
          "  <template #speaker>",
          "    <dialogue-character>Sofia</dialogue-character>",
          "  </template>",
          "Hello, {{ player.name }}!",
          "",
          '<vds-pause :duration="500" />',
          "",
          "I've been waiting for you.",
          "</dialogue-message>",
        ].join("\n"),
      },
    ]);
  });
});

describe("source scanning", () => {
  it("strips all leading tabs and preserves other leading whitespace", () => {
    expect(contents("\t\tHello\n\t  indented\n  spaced")).toEqual([
      "<vds-message>Hello\n  indented\n  spaced</vds-message>",
    ]);
  });

  it("dedents entries by the leading spaces of the first structural line", () => {
    expect(compile("    ---\n    id: a\n    ---\n    Hello")).toEqual([
      { id: "a", content: "<vds-message>Hello</vds-message>" },
    ]);
    expect(contents("  label: intro\n  .speed: 30\n\n  Hello")).toEqual([
      `<vds-message :speed="30">Hello</vds-message>`,
    ]);
    expect(contents("    [Sofia]\n    Hello")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker>Sofia</vds-speaker>",
        "  </template>",
        "Hello",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("produces the same output for two-space and four-space indentation", () => {
    const two = "  ---\n  .speed: 30\n  ---\n  Hello";
    const four = "    ---\n    .speed: 30\n    ---\n    Hello";
    expect(contents(two)).toEqual(contents(four));
  });

  it("preserves spaces deeper than the entry indentation", () => {
    expect(contents("    Hello\n        deeper\n      middle\n  shallow")).toEqual([
      "<vds-message>Hello\n    deeper\n  middle\nshallow</vds-message>",
    ]);
  });

  it("ignores blank lines and YAML comments when finding the entry indentation", () => {
    expect(contents("\n    # comment\n    .speed: 30\n\n    Hello")).toEqual([
      `<vds-message :speed="30">Hello</vds-message>`,
    ]);
  });

  it("supports indented block scalar frontmatter", () => {
    expect(contents("    .note: |-\n      line one\n      line two\n\n    Hello")).toEqual([
      `<vds-message :note="'line one\\nline two'">Hello</vds-message>`,
    ]);
  });

  it("preserves blank lines inside the body and trims blank lines at the edges", () => {
    expect(contents("\n\n  \nHello\n\nWorld\n\n")).toEqual([
      "<vds-message>Hello\n\nWorld</vds-message>",
    ]);
  });

  it("normalizes CRLF and lone CR line endings", () => {
    expect(contents("a\r\nb\rc\nd")).toEqual(["<vds-message>a\nb\nc\nd</vds-message>"]);
  });

  it("strips a leading BOM", () => {
    expect(contents("\uFEFFHello")).toEqual(["<vds-message>Hello</vds-message>"]);
  });

  it("splits on lines that start with ===", () => {
    expect(contents("a\n  ===  \nb\n\t===\nc")).toEqual([
      "<vds-message>a</vds-message>",
      "<vds-message>b</vds-message>",
      "<vds-message>c</vds-message>",
    ]);
  });

  it("ignores the comment after the separator marker", () => {
    expect(contents("a\n=== INTRODUCTION\n=== ====\nb\n===ENDING\nc")).toEqual([
      "<vds-message>a</vds-message>",
      "<vds-message>b</vds-message>",
      "<vds-message>c</vds-message>",
    ]);
  });

  it("does not split on lines that merely contain ===", () => {
    expect(contents("a === b\n{{ a === b }}\n===")).toEqual([
      "<vds-message>a === b\n{{ a === b }}</vds-message>",
    ]);
  });

  it("skips empty entries without consuming an index", () => {
    const entries = compile("a\n===\n===\n\n===\n===\nb\n===");
    expect(entries.map((entry) => entry.content)).toEqual([
      "<vds-message>a</vds-message>",
      "<vds-message>b</vds-message>",
    ]);
    expect(entries[0]!.id).toMatch(/-0$/);
    expect(entries[1]!.id).toMatch(/-1$/);
  });

  it("returns an empty array for empty input", () => {
    expect(compile("")).toEqual([]);
    expect(compile(" \n\n \t \n")).toEqual([]);
  });
});

describe("speaker declaration", () => {
  it("trims whitespace around the speaker name", () => {
    expect(contents("[ Sofia ]\nHi")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker>Sofia</vds-speaker>",
        "  </template>",
        "Hi",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("does not treat lines without matching brackets as a speaker", () => {
    expect(contents("[Sofia] extra\nHi")).toEqual(["<vds-message>[Sofia] extra\nHi</vds-message>"]);
    expect(contents("[]\nHi")).toEqual(["<vds-message>[]\nHi</vds-message>"]);
    expect(contents("Hi\n[Sofia]")).toEqual(["<vds-message>Hi\n[Sofia]</vds-message>"]);
  });

  it("supports an empty body after the speaker line", () => {
    expect(contents("[Sofia]\n\n")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker>Sofia</vds-speaker>",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("preserves Vue interpolation in the speaker", () => {
    expect(contents("[{{ player.name }}]\nHi")[0]).toContain(
      "<vds-speaker>{{ player.name }}</vds-speaker>",
    );
  });

  it("ignores blank lines between the speaker and the body", () => {
    expect(contents("[Sofia]\n\n\nHi")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker>Sofia</vds-speaker>",
        "  </template>",
        "Hi",
        "</vds-message>",
      ].join("\n"),
    ]);
  });
});

describe("frontmatter", () => {
  it("accepts an opening --- line", () => {
    expect(compile("---\nid: a\n---\nHello")).toEqual([
      { id: "a", content: "<vds-message>Hello</vds-message>" },
    ]);
  });

  it("accepts an empty frontmatter block", () => {
    expect(contents("---\n---\nHello")).toEqual(["<vds-message>Hello</vds-message>"]);
  });

  it("treats blank or comment-only frontmatter as empty", () => {
    expect(contents("---\n  \n# just a comment\n# another\n---\nHello")).toEqual([
      "<vds-message>Hello</vds-message>",
    ]);
  });

  it("ignores blank lines between the frontmatter and the body", () => {
    expect(contents("id: a\n---\n\n\nHello")).toEqual(["<vds-message>Hello</vds-message>"]);
  });

  it("compiles frontmatter without a body", () => {
    expect(compile("id: a\n---")).toEqual([{ id: "a", content: "<vds-message></vds-message>" }]);
  });

  it("reports an opening --- without a closing ---", () => {
    expect(() => compile("---\nid: a\nHello")).toThrow(
      'VDS: entry 0: opening "---" has no closing "---"',
    );
  });

  it("reports invalid YAML with the entry index", () => {
    expect(() => compile("ok\n===\nid: [unclosed\n---\nHello")).toThrow(
      /^VDS: entry 1: invalid frontmatter: /,
    );
  });

  it("reports duplicate frontmatter keys as invalid YAML", () => {
    expect(() => compile("id: a\nid: b\n---\nHello")).toThrow(
      /^VDS: entry 0: invalid frontmatter: /,
    );
  });

  it("reports frontmatter that is not a mapping", () => {
    expect(() => compile("- a\n- b\n---\nHello")).toThrow(
      "VDS: entry 0: frontmatter must be a YAML mapping",
    );
    expect(() => compile("just a string\n---\nHello")).toThrow(
      "VDS: entry 0: frontmatter must be a YAML mapping",
    );
  });

  it("keeps YAML scalar types in metadata", () => {
    expect(compile("id: a\ncount: 3\nflag: true\nratio: 1.5\n---\nHi")).toEqual([
      { id: "a", count: 3, flag: true, ratio: 1.5, content: "<vds-message>Hi</vds-message>" },
    ]);
  });

  it("rejects a metadata key named content", () => {
    expect(() => compile("content: nope\n---\nHi")).toThrow(
      'VDS: entry 0: metadata key "content" is reserved',
    );
  });

  it("rejects a non-string id", () => {
    expect(() => compile("id: 12\n---\nHi")).toThrow('VDS: entry 0: "id" must be a string');
  });
});

describe("implicit frontmatter", () => {
  it("recognizes metadata and attributes without fences", () => {
    expect(compile("id: intro\n.speed: 30\nHello")).toEqual([
      { id: "intro", content: `<vds-message :speed="30">Hello</vds-message>` },
    ]);
  });

  it("accepts an optional trailing --- terminator", () => {
    expect(compile("id: intro\n.speed: 30\n---\nHello")).toEqual([
      { id: "intro", content: `<vds-message :speed="30">Hello</vds-message>` },
    ]);
  });

  it("produces the same output as fenced frontmatter", () => {
    const fenced = compile(
      "id: intro\n.speed: 30\n.@enter: scene.setBackground('tavern')\n---\n[Sofia]\nHello",
    );
    const implicit = compile(
      "id: intro\n.speed: 30\n.@enter: scene.setBackground('tavern')\n\n[Sofia]\nHello",
    );
    expect(implicit).toEqual(fenced);
  });

  it("uses a blank line to separate frontmatter from the body", () => {
    expect(compile("id: intro\n.speed: 30\n\nHello")).toEqual([
      { id: "intro", content: `<vds-message :speed="30">Hello</vds-message>` },
    ]);
  });

  it("stops implicit frontmatter at the first blank line", () => {
    expect(contents(".speed: 30\n\n.other: 1\nBody")).toEqual([
      `<vds-message :speed="30">.other: 1\nBody</vds-message>`,
    ]);
    expect(contents("id: intro\n\n.speed: 30\nHello")).toEqual([
      "<vds-message>id: intro\n\n.speed: 30\nHello</vds-message>",
    ]);
  });

  it("leaves metadata-only lines and screenplay-style dialogue in the body", () => {
    expect(contents("id: intro\nHello")).toEqual(["<vds-message>id: intro\nHello</vds-message>"]);
    expect(contents("Alice: Hello\nBob: Hi")).toEqual([
      "<vds-message>Alice: Hello\nBob: Hi</vds-message>",
    ]);
  });

  it("stops recognizing metadata after the first attribute key", () => {
    expect(contents(".speed: 30\nTime: 10:00\nBob: Hi")).toEqual([
      `<vds-message :speed="30">Time: 10:00\nBob: Hi</vds-message>`,
    ]);
  });

  it("leaves speaker declarations out of the frontmatter block", () => {
    expect(contents(".speed: 30\n[Sofia]\nHello")).toEqual([
      [
        '<vds-message :speed="30">',
        "  <template #speaker>",
        "    <vds-speaker>Sofia</vds-speaker>",
        "  </template>",
        "Hello",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("supports comments and sequences after empty values", () => {
    const vds = [
      "# opening comment",
      "id: intro",
      ".@enter:",
      "  - scene.setBackground('tavern')",
      "  - sprites.clear()",
      "",
      "Hello",
    ].join("\n");

    expect(compile(vds)).toEqual([
      {
        id: "intro",
        content: `<vds-message @enter="scene.setBackground('tavern'); sprites.clear()">Hello</vds-message>`,
      },
    ]);
  });

  it("supports block scalar values", () => {
    expect(contents(".note: |-\n  line one\n  line two\n\nHello")).toEqual([
      `<vds-message :note="'line one\\nline two'">Hello</vds-message>`,
    ]);
  });

  it("keeps blank lines inside a block scalar value", () => {
    expect(contents(".note: |-\n  line one\n\n  line two\n\nHello")).toEqual([
      `<vds-message :note="'line one\\n\\nline two'">Hello</vds-message>`,
    ]);
  });

  it("compiles multiple implicit entries independently", () => {
    const entries = compile(".speed: 10\nFirst\n===\n.next: true\nSecond");
    expect(entries.map((entry) => entry.content)).toEqual([
      `<vds-message :speed="10">First</vds-message>`,
      `<vds-message :next="true">Second</vds-message>`,
    ]);
  });

  it("reports invalid YAML in implicit frontmatter", () => {
    expect(() => compile(".speed: [unclosed\nHello")).toThrow(
      /^VDS: entry 0: invalid frontmatter: /,
    );
  });

  it("can be disabled with implicitFrontmatter: false", () => {
    expect(contents(".speed: 30\nHello", { implicitFrontmatter: false })).toEqual([
      "<vds-message>.speed: 30\nHello</vds-message>",
    ]);
    expect(contents(".speed: 30\n---\nHello", { implicitFrontmatter: false })).toEqual([
      `<vds-message :speed="30">Hello</vds-message>`,
    ]);
    expect(contents("---\n.speed: 30\n---\nHello", { implicitFrontmatter: false })).toEqual([
      `<vds-message :speed="30">Hello</vds-message>`,
    ]);
  });
});

describe("attribute keys", () => {
  it("serializes literal values as JavaScript literals", () => {
    const vds = [
      ".text: bar",
      '.empty: ""',
      ".count: 30",
      ".float: 1.5",
      ".flag: true",
      ".none: null",
      ".list: [1, two, { three: 4 }]",
      '.map: { "data-id": a, validKey: b }',
      ".emptyList: []",
      ".emptyMap: {}",
      "---",
      "Hi",
    ].join("\n");

    expect(contents(vds)).toEqual([
      `<vds-message :text="'bar'" :empty="''" :count="30" :float="1.5" :flag="true" :none="null" :list="[1, 'two', { three: 4 }]" :map="{ 'data-id': 'a', validKey: 'b' }" :emptyList="[]" :emptyMap="{}">Hi</vds-message>`,
    ]);
  });

  it("escapes quotes, ampersands, and newlines in literal strings", () => {
    const vds = [
      `.label: "it's a \\"test\\" & more"`,
      ".note: |-",
      "  line one",
      "  line two",
      "---",
      "Hi",
    ].join("\n");

    expect(contents(vds)).toEqual([
      `<vds-message :label="'it\\'s a &quot;test&quot; &amp; more'" :note="'line one\\nline two'">Hi</vds-message>`,
    ]);
  });

  it("accepts hyphenated attribute names", () => {
    expect(contents(".data-id: 1\n---\nHi")).toEqual([
      `<vds-message :data-id="1">Hi</vds-message>`,
    ]);
  });

  it("preserves dynamic expressions with modifiers", () => {
    expect(contents(".:class.camel: cls\n---\nHi")).toEqual([
      `<vds-message :class.camel="cls">Hi</vds-message>`,
    ]);
  });

  it("escapes quotes and ampersands in dynamic expressions and handlers", () => {
    const vds = [
      `.:label: "player.name === \\"Sofia\\" ? 'yes' : 'no'"`,
      ".@select: a && b",
      "---",
      "Hi",
    ].join("\n");

    expect(contents(vds)).toEqual([
      `<vds-message :label="player.name === &quot;Sofia&quot; ? 'yes' : 'no'" @select="a &amp;&amp; b">Hi</vds-message>`,
    ]);
  });

  it("rejects non-string dynamic and handler values", () => {
    expect(() => compile(".:items: [a, b]\n---\nHi")).toThrow(
      'VDS: entry 0: ".:items" must be a string expression',
    );
    expect(() => compile(".@click: 123\n---\nHi")).toThrow(
      'VDS: entry 0: ".@click" must be a string expression or an array of string expressions',
    );
    expect(() => compile(".@click:\n  - a()\n  - 2\n---\nHi")).toThrow(
      'VDS: entry 0: ".@click" must be a string expression or an array of string expressions',
    );
  });

  it("joins array event handlers with semicolons", () => {
    const vds = [
      ".@enter:",
      "  - $scene.setBackground('tavern')",
      "  - $sprites.clear()",
      "---",
      "Hi",
    ].join("\n");

    expect(contents(vds)).toEqual([
      `<vds-message @enter="$scene.setBackground('tavern'); $sprites.clear()">Hi</vds-message>`,
    ]);
  });

  it("omits an event attribute for an empty handler array", () => {
    expect(contents(".@enter: []\n---\nHi")).toEqual(["<vds-message>Hi</vds-message>"]);
  });

  it("compiles an entry with event handlers and an empty body", () => {
    const vds = [
      "label: ending-ganska-final",
      ".@enter:",
      "  - $scene.setBackground('cg-ending-ganska')",
      "  - $sprites.clear()",
      ".@leave: $dialogue.end()",
      "---",
    ].join("\n");

    expect(compile(vds)).toEqual([
      {
        id: expect.stringMatching(DEFAULT_ID),
        label: "ending-ganska-final",
        content: `<vds-message @enter="$scene.setBackground('cg-ending-ganska'); $sprites.clear()" @leave="$dialogue.end()"></vds-message>`,
      },
    ]);
  });

  it("discards entries with only blank lines", () => {
    expect(compile("a\n===\n\t\n  \n===\nb\n===")).toEqual([
      { id: expect.stringMatching(/-0$/), content: "<vds-message>a</vds-message>" },
      { id: expect.stringMatching(/-1$/), content: "<vds-message>b</vds-message>" },
    ]);
  });

  it("rejects empty or malformed attribute names", () => {
    expect(() => compile("'.:': x\n---\nHi")).toThrow(
      'VDS: entry 0: ".:" does not have a valid attribute name',
    );
    expect(() => compile("'.@': x\n---\nHi")).toThrow(
      'VDS: entry 0: ".@" does not have a valid attribute name',
    );
    expect(() => compile("'.': x\n---\nHi")).toThrow(
      'VDS: entry 0: "." does not have a valid attribute name',
    );
    expect(() => compile("'.bad name': x\n---\nHi")).toThrow(
      'VDS: entry 0: ".bad name" does not have a valid attribute name',
    );
  });

  it("preserves source order across metadata, literals, dynamics, and events", () => {
    const vds = [".@done: onDone", ".second: 'two'", ".:first: one", ".alpha: 1", "---", "Hi"].join(
      "\n",
    );

    expect(contents(vds)).toEqual([
      `<vds-message @done="onDone" :second="'two'" :first="one" :alpha="1">Hi</vds-message>`,
    ]);
  });

  it("rejects literal values that cannot be serialized", () => {
    expect(() =>
      compile("Hi", {
        frontmatter: { ".when": new Date(0) },
      }),
    ).toThrow('VDS: entry 0: ".when" cannot be serialized as a JavaScript literal');
  });
});

describe("options", () => {
  it("merges default frontmatter shallowly with the entry winning", () => {
    const entries = compile(".speed: 60\n.onlyEntry: true\n---\nHi", {
      frontmatter: { chapter: "introduction", ".speed": 30, ".onlyDefault": 1 },
    });
    expect(entries).toEqual([
      {
        id: expect.stringMatching(DEFAULT_ID),
        chapter: "introduction",
        content: `<vds-message :speed="60" :onlyDefault="1" :onlyEntry="true">Hi</vds-message>`,
      },
    ]);
  });

  it("passes the parsed entry to the frontmatter function", () => {
    const seen: VDSCompilerContext[] = [];
    compile(".foo: 1\n---\n[Sofia]\nHi", {
      frontmatter: (context) => {
        seen.push(context);
        return { id: "from-defaults" };
      },
    });
    expect(seen).toEqual([
      {
        index: 0,
        source: ".foo: 1\n---\n[Sofia]\nHi",
        frontmatter: { ".foo": 1 },
        speaker: "Sofia",
        body: "Hi",
      },
    ]);
  });

  it("uses an explicit id and skips generateId for it", () => {
    const generateId = vi.fn((_context: VDSCompilerContext) => "generated");
    const entries = compile("id: explicit\n---\nA\n===\nB", { generateId });
    expect(entries.map((entry) => entry.id)).toEqual(["explicit", "generated"]);
    expect(generateId).toHaveBeenCalledTimes(1);
    expect(generateId.mock.calls[0]![0]).toMatchObject({ index: 1, body: "B" });
  });

  it("uses the default id passed in frontmatter defaults", () => {
    const generateId = vi.fn(() => "generated");
    const entries = compile("A\n===\nB", {
      frontmatter: (context) => ({ id: `intro-${context.index}` }),
      generateId,
    });
    expect(entries.map((entry) => entry.id)).toEqual(["intro-0", "intro-1"]);
    expect(generateId).not.toHaveBeenCalled();
  });

  it("reports a generateId that does not return a string", () => {
    expect(() => compile("A", { generateId: (() => 1) as unknown as () => string })).toThrow(
      'VDS: entry 0: "generateId" must return a string',
    );
  });

  it("derives deterministic default ids from the normalized source", () => {
    const lf = compile("[Sofia]\nHello!\n===\n[Lio]\nHi!");
    const crlf = compile("\uFEFF\r\n[Sofia]\r\nHello!\r\n===\r\n[Lio]\r\nHi!\r\n\r\n");
    expect(crlf).toEqual(lf);

    const hashes = lf.map((entry) => entry.id.split("-")[0]);
    expect(hashes[0]).toBe(hashes[1]);
    expect(hashes[0]).toMatch(/^[0-9a-f]{8}$/);
  });

  it("transforms the speaker and omits the slot on a falsy result", () => {
    const transformSpeaker = vi.fn(
      (speaker: string, context: VDSCompilerContext) => `${speaker}#${context.index}`,
    );
    expect(contents("[Sofia]\nHi", { transformSpeaker })).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker>Sofia#0</vds-speaker>",
        "  </template>",
        "Hi",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(transformSpeaker).toHaveBeenCalledWith(
      "Sofia",
      expect.objectContaining({ index: 0, speaker: "Sofia" }),
    );

    expect(contents("[Sofia]\nHi", { transformSpeaker: () => "" })).toEqual([
      "<vds-message>Hi</vds-message>",
    ]);
  });

  it("does not call transformSpeaker without a speaker", () => {
    const transformSpeaker = vi.fn(() => "x");
    expect(contents("Hi", { transformSpeaker })).toEqual(["<vds-message>Hi</vds-message>"]);
    expect(transformSpeaker).not.toHaveBeenCalled();
  });

  it("transforms the body with the parsed context", () => {
    const body = vi.fn((text: string) => text.toUpperCase());
    expect(contents("[Sofia]\nhi", { transformBody: body })).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker>Sofia</vds-speaker>",
        "  </template>",
        "HI",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(body).toHaveBeenCalledWith(
      "hi",
      expect.objectContaining({ index: 0, speaker: "Sofia", body: "hi" }),
    );
  });

  it("supports custom component and slot names", () => {
    expect(
      contents("[Sofia]\nHi", {
        rootComponentName: "dialogue-message",
        speakerComponentName: "dialogue-character",
        speakerSlotName: "character",
      }),
    ).toEqual([
      [
        "<dialogue-message>",
        "  <template #character>",
        "    <dialogue-character>Sofia</dialogue-character>",
        "  </template>",
        "Hi",
        "</dialogue-message>",
      ].join("\n"),
    ]);
  });
});

describe("Vue compatibility", () => {
  it("generates templates that @vue/compiler-dom compiles without errors", () => {
    const vds = [
      "id: one",
      ".speed: 30",
      `.:variant: "player.hasMetSofia ? 'happy' : 'curious'"`,
      ".@complete: dialogue.next",
      "---",
      "[Sofia]",
      "Hello, {{ player.name }}!",
      '<p v-if="player.hasMetSofia">Welcome back!</p>',
      "<p v-else>Have we met?</p>",
      '<vds-typewriter :text="`Hello, ${player.name}!`" />',
      "===",
      `.:label: "player.name === \\"Sofia\\" ? 'yes' : 'no'"`,
      "---",
      "Narration with <b>HTML</b> & ampersands.",
    ].join("\n");

    const entries = compile(vds);
    for (const entry of entries) {
      expect(vueErrors(entry.content)).toEqual([]);
    }
  });

  it("preserves escaped double quotes in expressions", () => {
    const [entry] = compile(`.:label: "player.name === \\"Sofia\\" ? 'yes' : 'no'"\n---\nHi`);
    expect(entry!.content).toContain(`:label="player.name === &quot;Sofia&quot; ? 'yes' : 'no'"`);
    const { code } = compileVueTemplate(entry!.content);
    expect(code).toContain('"Sofia"');
  });
});
