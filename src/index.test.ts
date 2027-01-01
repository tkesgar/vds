import { compile as compileVueTemplate } from "@vue/compiler-dom";
import { describe, expect, it, vi } from "vitest";
import {
  compile,
  type VDSCompilerContext,
  type VDSCompilerEntry,
  type VDSCompilerOptions,
} from "./index";

const DEFAULT_ID = /^[0-9a-f]{8}-\d+$/;

function compileEntries(vds: string, opts?: VDSCompilerOptions): VDSCompilerEntry[] {
  return compile(vds, opts).entries;
}

function contents(vds: string, opts?: VDSCompilerOptions): string[] {
  return compileEntries(vds, opts).map((entry) => entry.content);
}

function vueParseErrors(template: string): string[] {
  const errors: string[] = [];
  const { code } = compileVueTemplate(template, {
    onError: (error) => {
      errors.push(error.message);
    },
  });
  if (errors.length > 0) return errors;
  try {
    new Function(code);
  } catch (error) {
    return [error instanceof Error ? error.message : String(error)];
  }
  return [];
}

describe("README examples", () => {
  it("compiles hello world", () => {
    expect(compileEntries("Hello world!\n")).toEqual([
      {
        id: "7a78f512-0",
        content: [
          "<vds-message>",
          '  <template #default="$message">',
          "Hello world!",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("compiles the usage example", () => {
    expect(compileEntries("\n[Sofia]\nHello world!\n")).toEqual([
      {
        id: "d5695140-0",
        content: [
          "<vds-message>",
          "  <template #speaker>",
          '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
          "  </template>",
          '  <template #default="$message">',
          "Hello world!",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("compiles speaker and multiple entries", () => {
    const entries = compileEntries("[Sofia]\nHello world!\n===\n[Lio]\nWho are you?");
    expect(entries.map((entry) => entry.id)).toEqual(["8f9e16f1-0", "8f9e16f1-1"]);
    expect(entries.map((entry) => entry.content)).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
        "  </template>",
        '  <template #default="$message">',
        "Hello world!",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
      [
        "<vds-message>",
        "  <template #speaker>",
        '    <vds-speaker speaker="lio" v-slot="$speaker">Lio</vds-speaker>',
        "  </template>",
        '  <template #default="$message">',
        "Who are you?",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("compiles literal attributes and metadata", () => {
    const entries = compileEntries(
      "id: intro-1\n.foo: bar\n.baz: uwu\n.speed: 30\n---\nHello world!",
    );
    expect(entries).toEqual([
      {
        id: "intro-1",
        content: [
          '<vds-message :foo="\'bar\'" :baz="\'uwu\'" :speed="30">',
          '  <template #default="$message">',
          "Hello world!",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("compiles dynamic attributes", () => {
    const entries = compileEntries(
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
          '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
          "  </template>",
          '  <template #default="$message">',
          "Hello, {{ player.name }}!",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("compiles event handlers and arguments", () => {
    const entries = compileEntries(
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
        content: [
          '<vds-message @complete="quests.complete(\'introduction\')" @click.once="dialogue.skip">',
          '  <template #default="$message">',
          "Welcome to the guild!",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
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
        '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
        "  </template>",
        '  <template #default="$message">',
        body,
        "  </template>",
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

    expect(compileEntries(vds)).toEqual([
      {
        id: "intro-001",
        content: [
          `<vds-message :speed="30" :variant="'neutral'" :disabled="game.isPaused" @complete="dialogue.onMessageComplete">`,
          "  <template #speaker>",
          '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
          "  </template>",
          '  <template #default="$message">',
          "Hello, {{ player.name }}!",
          "",
          "I've been waiting for you.",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
      {
        id: "intro-002",
        content: [
          `<vds-message :speed="60" @complete="quests.complete('intro')">`,
          "  <template #speaker>",
          '    <vds-speaker speaker="lio" v-slot="$speaker">Lio</vds-speaker>',
          "  </template>",
          '  <template #default="$message">',
          "Who are you?",
          "  </template>",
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

    const entries = compileEntries(vds, {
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
          '    <dialogue-character speaker="sofia" v-slot="$speaker">Sofia</dialogue-character>',
          "  </template>",
          '  <template #default="$message">',
          "Hello, {{ player.name }}!",
          "",
          '<vds-pause :duration="500" />',
          "",
          "I've been waiting for you.",
          "  </template>",
          "</dialogue-message>",
        ].join("\n"),
      },
    ]);
  });
});

describe("source scanning", () => {
  it("strips all leading tabs and preserves other leading whitespace", () => {
    expect(contents("\t\tHello\n\t  indented\n  spaced")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hello",
        "  indented",
        "  spaced",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("dedents entries by the leading spaces of the first structural line", () => {
    expect(compileEntries("    ---\n    id: a\n    ---\n    Hello")).toEqual([
      {
        id: "a",
        content: [
          "<vds-message>",
          '  <template #default="$message">',
          "Hello",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
    expect(contents("  label: intro\n  .speed: 30\n\n  Hello")).toEqual([
      [
        '<vds-message :speed="30">',
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(contents("    [Sofia]\n    Hello")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
        "  </template>",
        '  <template #default="$message">',
        "Hello",
        "  </template>",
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
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hello",
        "    deeper",
        "  middle",
        "shallow",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("ignores blank lines and YAML comments when finding the entry indentation", () => {
    expect(contents("\n    # comment\n    .speed: 30\n\n    Hello")).toEqual([
      [
        '<vds-message :speed="30">',
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("supports indented block scalar frontmatter", () => {
    expect(contents("    .note: |-\n      line one\n      line two\n\n    Hello")).toEqual([
      [
        "<vds-message :note=\"'line one\\nline two'\">",
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("preserves blank lines inside the body and trims blank lines at the edges", () => {
    expect(contents("\n\n  \nHello\n\nWorld\n\n")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hello",
        "",
        "World",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("normalizes CRLF and lone CR line endings", () => {
    expect(contents("a\r\nb\rc\nd")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "a",
        "b",
        "c",
        "d",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("strips a leading BOM", () => {
    expect(contents("\uFEFFHello")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("splits on lines that start with ===", () => {
    expect(contents("a\n  ===  \nb\n\t===\nc")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "a",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
      [
        "<vds-message>",
        '  <template #default="$message">',
        "b",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
      [
        "<vds-message>",
        '  <template #default="$message">',
        "c",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("ignores the comment after the separator marker", () => {
    expect(contents("a\n=== INTRODUCTION\n=== ====\nb\n===ENDING\nc")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "a",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
      [
        "<vds-message>",
        '  <template #default="$message">',
        "b",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
      [
        "<vds-message>",
        '  <template #default="$message">',
        "c",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("does not split on lines that merely contain ===", () => {
    expect(contents("a === b\n{{ a === b }}\n===")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "a === b",
        "{{ a === b }}",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("skips empty entries without consuming an index", () => {
    const entries = compileEntries("a\n===\n===\n\n===\n===\nb\n===");
    expect(entries.map((entry) => entry.content)).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "a",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
      [
        "<vds-message>",
        '  <template #default="$message">',
        "b",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(entries[0]!.id).toMatch(/-0$/);
    expect(entries[1]!.id).toMatch(/-1$/);
  });

  it("returns an empty array for empty input", () => {
    expect(compileEntries("")).toEqual([]);
    expect(compileEntries(" \n\n \t \n")).toEqual([]);
  });
});

describe("speaker declaration", () => {
  it("trims whitespace around the speaker name", () => {
    expect(contents("[ Sofia ]\nHi")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
        "  </template>",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("does not treat lines without matching brackets as a speaker", () => {
    expect(contents("[Sofia] extra\nHi")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "[Sofia] extra",
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(contents("Hi\n[Sofia]")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hi",
        "[Sofia]",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("accepts speaker lines with an empty display name", () => {
    expect(contents("[]\nHi")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        "    <vds-speaker />",
        "  </template>",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);

    for (const declaration of ["[]", "[: ]", "[:]"]) {
      expect(contents(`${declaration}\nHi`)[0]).toContain("    <vds-speaker />");
      expect(contents(`${declaration}\nHi`)[0]).not.toContain("v-slot");
    }

    expect(contents("[Sofia: ]\nHi")[0]).toContain('    <vds-speaker speaker="Sofia" />');
    expect(contents("[finna:]\nHi")[0]).toContain('    <vds-speaker speaker="finna" />');
    expect(contents("[finna:]\nHi")[0]).not.toContain("v-slot");
  });

  it("supports an empty body after an empty speaker declaration", () => {
    expect(contents("[finna:]\n\n")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        '    <vds-speaker speaker="finna" />',
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("supports an empty body after the speaker line", () => {
    expect(contents("[Sofia]\n\n")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("preserves Vue interpolation in the speaker", () => {
    expect(contents("[{{ player.name }}]\nHi")[0]).toContain(
      '<vds-speaker speaker="player" v-slot="$speaker">{{ player.name }}</vds-speaker>',
    );
  });

  it("ignores blank lines between the speaker and the body", () => {
    expect(contents("[Sofia]\n\n\nHi")).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
        "  </template>",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("slugifies display names using the leading word characters", () => {
    expect(contents("[Sofia Luger]\nHi")[0]).toContain(
      '<vds-speaker speaker="sofia" v-slot="$speaker">Sofia Luger</vds-speaker>',
    );
    expect(contents("[Herbert-Lewis John]\nHi")[0]).toContain(
      '<vds-speaker speaker="herbert" v-slot="$speaker">Herbert-Lewis John</vds-speaker>',
    );
    expect(contents("[Void_NULL]\nHi")[0]).toContain(
      '<vds-speaker speaker="void_null" v-slot="$speaker">Void_NULL</vds-speaker>',
    );
    expect(contents("[***]\nHi")[0]).toContain('<vds-speaker v-slot="$speaker">***</vds-speaker>');
  });

  it("uses explicit aliases verbatim after trimming", () => {
    expect(contents("[sofia: Unknown Passerby]\nHi")[0]).toContain(
      '<vds-speaker speaker="sofia" v-slot="$speaker">Unknown Passerby</vds-speaker>',
    );
    expect(contents("[ Sofia : Unknown Passerby ]\nHi")[0]).toContain(
      '<vds-speaker speaker="Sofia" v-slot="$speaker">Unknown Passerby</vds-speaker>',
    );
    expect(contents('[a&"b: Quoted]\nHi')[0]).toContain(
      '<vds-speaker speaker="a&amp;&quot;b" v-slot="$speaker">Quoted</vds-speaker>',
    );
  });

  it("omits the speaker attribute for explicit empty aliases", () => {
    expect(contents("[: No Alias]\nHi")[0]).toContain(
      '<vds-speaker v-slot="$speaker">No Alias</vds-speaker>',
    );
    expect(contents("[: No Alias]\nHi")[0]).not.toContain("speaker=");
  });

  it("passes speaker frontmatter attributes to an empty speaker component", () => {
    const vds = [
      "speaker:",
      "  .variant: happy",
      '  .:speed: "30"',
      "  .@enter: onSpeakerEnter()",
      "",
      "[finna:]",
      "Hi",
    ].join("\n");

    expect(contents(vds)[0]).toContain(
      `    <vds-speaker speaker="finna" :variant="'happy'" :speed="30" @enter="onSpeakerEnter()" />`,
    );
  });

  it("passes speaker frontmatter attributes to the speaker component", () => {
    const vds = [
      "speaker:",
      "  .variant: happy",
      '  .:speed: "30"',
      "  .@enter: onSpeakerEnter('sofia')",
      "",
      "[sofia: Unknown Passerby]",
      "Hello world!",
    ].join("\n");

    expect(contents(vds)).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        `    <vds-speaker speaker="sofia" :variant="'happy'" :speed="30" @enter="onSpeakerEnter('sofia')" v-slot="$speaker">Unknown Passerby</vds-speaker>`,
        "  </template>",
        '  <template #default="$message">',
        "Hello world!",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("recognizes speaker frontmatter after root attributes without fences", () => {
    const vds = [".speed: 30", "speaker:", "  .variant: happy", "", "[Sofia]", "Hi"].join("\n");

    expect(contents(vds)).toEqual([
      [
        `<vds-message :speed="30">`,
        "  <template #speaker>",
        `    <vds-speaker speaker="sofia" :variant="'happy'" v-slot="$speaker">Sofia</vds-speaker>`,
        "  </template>",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("rejects invalid speaker frontmatter", () => {
    expect(() => compile("speaker:\n  .variant: happy\n\nHi")).toThrow(
      'VDS: entry 0: "speaker" frontmatter requires a speaker declaration',
    );
    expect(() => compile("speaker: happy\n\n[Sofia]\nHi")).toThrow(
      'VDS: entry 0: "speaker" must be a mapping',
    );
    expect(() => compile("speaker: []\n\n[Sofia]\nHi")).toThrow(
      'VDS: entry 0: "speaker" must be a mapping',
    );
    expect(() => compile("speaker:\n\n[Sofia]\nHi")).toThrow(
      'VDS: entry 0: "speaker" must be a mapping',
    );
    expect(() => compile("speaker:\n  variant: happy\n\n[Sofia]\nHi")).toThrow(
      'VDS: entry 0: "speaker" only accepts attribute keys, got "variant"',
    );
    expect(() => compile("speaker:\n  .speaker: x\n\n[Sofia]\nHi")).toThrow(
      'VDS: entry 0: ".speaker" conflicts with speakerAttributeName "speaker"',
    );
    expect(() => compile("speaker:\n  .:speed: [a]\n\n[Sofia]\nHi")).toThrow(
      'VDS: entry 0: ".:speed" must be a string expression',
    );
  });
});

describe("frontmatter", () => {
  it("accepts an opening --- line", () => {
    expect(compileEntries("---\nid: a\n---\nHello")).toEqual([
      {
        id: "a",
        content: [
          "<vds-message>",
          '  <template #default="$message">',
          "Hello",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("accepts an empty frontmatter block", () => {
    expect(contents("---\n---\nHello")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("treats blank or comment-only frontmatter as empty", () => {
    expect(contents("---\n  \n# just a comment\n# another\n---\nHello")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("ignores blank lines between the frontmatter and the body", () => {
    expect(contents("id: a\n---\n\n\nHello")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("compiles frontmatter without a body", () => {
    expect(compileEntries("id: a\n---")).toEqual([
      { id: "a", content: "<vds-message></vds-message>" },
    ]);
  });

  it("reports an opening --- without a closing ---", () => {
    expect(() => compileEntries("---\nid: a\nHello")).toThrow(
      'VDS: entry 0: opening "---" has no closing "---"',
    );
  });

  it("reports invalid YAML with the entry index", () => {
    expect(() => compileEntries("ok\n===\nid: [unclosed\n---\nHello")).toThrow(
      /^VDS: entry 1: invalid frontmatter: /,
    );
  });

  it("reports duplicate frontmatter keys as invalid YAML", () => {
    expect(() => compileEntries("id: a\nid: b\n---\nHello")).toThrow(
      /^VDS: entry 0: invalid frontmatter: /,
    );
  });

  it("reports frontmatter that is not a mapping", () => {
    expect(() => compileEntries("- a\n- b\n---\nHello")).toThrow(
      "VDS: entry 0: frontmatter must be a YAML mapping",
    );
    expect(() => compileEntries("just a string\n---\nHello")).toThrow(
      "VDS: entry 0: frontmatter must be a YAML mapping",
    );
  });

  it("keeps YAML scalar types in metadata", () => {
    expect(compileEntries("id: a\ncount: 3\nflag: true\nratio: 1.5\n---\nHi")).toEqual([
      {
        id: "a",
        count: 3,
        flag: true,
        ratio: 1.5,
        content: [
          "<vds-message>",
          '  <template #default="$message">',
          "Hi",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("rejects a metadata key named content", () => {
    expect(() => compileEntries("content: nope\n---\nHi")).toThrow(
      'VDS: entry 0: metadata key "content" is reserved',
    );
  });

  it("rejects a non-string id", () => {
    expect(() => compileEntries("id: 12\n---\nHi")).toThrow('VDS: entry 0: "id" must be a string');
  });
});

describe("implicit frontmatter", () => {
  it("recognizes metadata and attributes without fences", () => {
    expect(compileEntries("id: intro\n.speed: 30\nHello")).toEqual([
      {
        id: "intro",
        content: [
          '<vds-message :speed="30">',
          '  <template #default="$message">',
          "Hello",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("accepts an optional trailing --- terminator", () => {
    expect(compileEntries("id: intro\n.speed: 30\n---\nHello")).toEqual([
      {
        id: "intro",
        content: [
          '<vds-message :speed="30">',
          '  <template #default="$message">',
          "Hello",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("produces the same output as fenced frontmatter", () => {
    const fenced = compileEntries(
      "id: intro\n.speed: 30\n.@enter: scene.setBackground('tavern')\n---\n[Sofia]\nHello",
    );
    const implicit = compileEntries(
      "id: intro\n.speed: 30\n.@enter: scene.setBackground('tavern')\n\n[Sofia]\nHello",
    );
    expect(implicit).toEqual(fenced);
  });

  it("uses a blank line to separate frontmatter from the body", () => {
    expect(compileEntries("id: intro\n.speed: 30\n\nHello")).toEqual([
      {
        id: "intro",
        content: [
          '<vds-message :speed="30">',
          '  <template #default="$message">',
          "Hello",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("stops implicit frontmatter at the first blank line", () => {
    expect(contents(".speed: 30\n\n.other: 1\nBody")).toEqual([
      [
        '<vds-message :speed="30">',
        '  <template #default="$message">',
        ".other: 1",
        "Body",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(contents("id: intro\n\n.speed: 30\nHello")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "id: intro",
        "",
        ".speed: 30",
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("leaves metadata-only lines and screenplay-style dialogue in the body", () => {
    expect(contents("id: intro\nHello")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "id: intro",
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(contents("Alice: Hello\nBob: Hi")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Alice: Hello",
        "Bob: Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("stops recognizing metadata after the first attribute key", () => {
    expect(contents(".speed: 30\nTime: 10:00\nBob: Hi")).toEqual([
      [
        '<vds-message :speed="30">',
        '  <template #default="$message">',
        "Time: 10:00",
        "Bob: Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("leaves speaker declarations out of the frontmatter block", () => {
    expect(contents(".speed: 30\n[Sofia]\nHello")).toEqual([
      [
        '<vds-message :speed="30">',
        "  <template #speaker>",
        '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
        "  </template>",
        '  <template #default="$message">',
        "Hello",
        "  </template>",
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

    expect(compileEntries(vds)).toEqual([
      {
        id: "intro",
        content: [
          `<vds-message @enter="(function () {`,
          "  scene.setBackground('tavern');",
          "  sprites.clear();",
          '})()">',
          '  <template #default="$message">',
          "Hello",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("supports block scalar values", () => {
    expect(contents(".note: |-\n  line one\n  line two\n\nHello")).toEqual([
      [
        "<vds-message :note=\"'line one\\nline two'\">",
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("keeps blank lines inside a block scalar value", () => {
    expect(contents(".note: |-\n  line one\n\n  line two\n\nHello")).toEqual([
      [
        "<vds-message :note=\"'line one\\n\\nline two'\">",
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("compiles multiple implicit entries independently", () => {
    const entries = compileEntries(".speed: 10\nFirst\n===\n.next: true\nSecond");
    expect(entries.map((entry) => entry.content)).toEqual([
      [
        '<vds-message :speed="10">',
        '  <template #default="$message">',
        "First",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
      [
        '<vds-message :next="true">',
        '  <template #default="$message">',
        "Second",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("reports invalid YAML in implicit frontmatter", () => {
    expect(() => compileEntries(".speed: [unclosed\nHello")).toThrow(
      /^VDS: entry 0: invalid frontmatter: /,
    );
  });

  it("can be disabled with implicitFrontmatter: false", () => {
    expect(contents(".speed: 30\nHello", { implicitFrontmatter: false })).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        ".speed: 30",
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(contents(".speed: 30\n---\nHello", { implicitFrontmatter: false })).toEqual([
      [
        '<vds-message :speed="30">',
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(contents("---\n.speed: 30\n---\nHello", { implicitFrontmatter: false })).toEqual([
      [
        '<vds-message :speed="30">',
        '  <template #default="$message">',
        "Hello",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });
});

describe("custom entries", () => {
  it("returns entries and customEntries", () => {
    expect(compile("Hello")).toEqual({
      entries: [
        {
          id: expect.stringMatching(DEFAULT_ID),
          content: [
            "<vds-message>",
            '  <template #default="$message">',
            "Hello",
            "  </template>",
            "</vds-message>",
          ].join("\n"),
        },
      ],
      customEntries: {},
    });
    expect(compile("type: ignore\nNot here")).toEqual({ entries: [], customEntries: {} });
  });

  it("discards ignore, note, and comment entries without consuming an index", () => {
    const entries = compileEntries(
      [
        "id: first",
        "type: message",
        "",
        "First",
        "===",
        "type: ignore",
        "id: skipped",
        "Ignored",
        "===",
        "type: note",
        "id: skipped",
        "Ignored",
        "===",
        "type: comment",
        "id: skipped",
        "Ignored",
        "===",
        "type: message",
        "id: last",
        "",
        "Last",
      ].join("\n"),
    );

    expect(entries.map((entry) => entry.id)).toEqual(["first", "last"]);
  });

  it("groups custom text entries by type and preserves metadata and dot keys", () => {
    const output = compile(
      [
        "---",
        "type: mytype",
        "id: custom-one",
        "foo: bar",
        "name: thing",
        ".speed: 30",
        ".:variant: hover",
        ".@enter: run()",
        "'.bad name': x",
        "---",
        "Hello custom",
        "===",
        "type: mytype",
        "foo: baz",
        "",
      ].join("\n"),
    );

    expect(output.entries).toEqual([]);
    expect(output.customEntries).toEqual({
      mytype: [
        {
          id: "custom-one",
          foo: "bar",
          name: "thing",
          ".speed": 30,
          ".:variant": "hover",
          ".@enter": "run()",
          ".bad name": "x",
          content: "Hello custom",
        },
        {
          id: expect.stringMatching(DEFAULT_ID),
          foo: "baz",
        },
      ],
    });
  });

  it("supports explicit text custom types", () => {
    expect(compile("type: text/notes\n\nNote body\n===\nid: empty\ntype: text/notes")).toEqual({
      entries: [],
      customEntries: {
        notes: [{ id: expect.stringMatching(DEFAULT_ID), content: "Note body" }, { id: "empty" }],
      },
    });
  });

  it("keeps speaker as ordinary metadata on custom entries", () => {
    const output = compile(
      ["type: mytype", "speaker:", "  .variant: happy", "", "Custom body"].join("\n"),
    );

    expect(output.customEntries.mytype).toEqual([
      {
        id: expect.stringMatching(DEFAULT_ID),
        speaker: { ".variant": "happy" },
        content: "Custom body",
      },
    ]);
  });

  it("parses data custom entries as YAML objects", () => {
    const output = compile(
      [
        "type: data/animation",
        "id: bounce",
        "name: bounce",
        "",
        "y:",
        "  - to: -18",
        "    duration: 220",
        "    ease: outQuad",
      ].join("\n"),
    );

    expect(output).toEqual({
      entries: [],
      customEntries: {
        animation: [
          {
            id: "bounce",
            name: "bounce",
            content: { y: [{ to: -18, duration: 220, ease: "outQuad" }] },
          },
        ],
      },
    });
  });

  it("reports invalid data custom content", () => {
    const mappingError = "VDS: entry 0: data custom entry body must be a YAML mapping";
    expect(() => compile("type: data/animation\n\n")).toThrow(mappingError);
    expect(() => compile("type: data/animation\n\n- a\n- b")).toThrow(mappingError);
    expect(() => compile("type: data/animation\n\njust a string")).toThrow(mappingError);
    expect(() => compile("type: data/animation\n\ny: [unclosed")).toThrow(
      /^VDS: entry 0: invalid custom content: /,
    );
  });

  it("calls transformCustom with the transformer prefix", () => {
    const calls: Array<{ type: string; body: string; contextType: string }> = [];
    const output = compile(
      [
        "id: thing",
        "type: foo/thing",
        "label: x",
        "",
        "raw body",
        "===",
        "type: bar/other",
        "",
        "other body",
      ].join("\n"),
      {
        transformCustom: {
          foo(body, context) {
            calls.push({ type: "foo", body, contextType: context.type });
            return { parsed: `foo:${body.toUpperCase()}` };
          },
          bar(body, context) {
            calls.push({ type: "bar", body, contextType: context.type });
            return { parsed: `bar:${body.toUpperCase()}` };
          },
        },
      },
    );

    expect(output.customEntries).toEqual({
      thing: [
        {
          id: "thing",
          label: "x",
          content: { parsed: "foo:RAW BODY" },
        },
      ],
      other: [
        {
          id: expect.stringMatching(DEFAULT_ID),
          content: { parsed: "bar:OTHER BODY" },
        },
      ],
    });
    expect(calls).toEqual([
      { type: "foo", body: "raw body", contextType: "foo/thing" },
      { type: "bar", body: "other body", contextType: "bar/other" },
    ]);

    expect(() => compile("type: foo/thing\n\nbody")).toThrow(
      'VDS: entry 0: missing "transformCustom" handler for type "foo"',
    );
    expect(() =>
      compile("type: baz/thing\n\nbody", { transformCustom: { foo: () => ({}) } }),
    ).toThrow('VDS: entry 0: missing "transformCustom" handler for type "baz"');
  });

  it("omits content when transformCustom returns undefined", () => {
    const output = compile("type: foo/empty\n\nbody", {
      transformCustom: { foo: () => undefined },
    });
    expect(output.customEntries.empty).toEqual([{ id: expect.stringMatching(DEFAULT_ID) }]);
    expect(output.customEntries.empty![0]).not.toHaveProperty("content");
  });

  it("rejects invalid and conflicting custom types", () => {
    expect(() => compile("type: 123\n---\nHi")).toThrow('VDS: entry 0: "type" must be a string');
    expect(() => compile('type: ""\n---\nHi')).toThrow('VDS: entry 0: invalid type ""');
    expect(() => compile("type: text/a/b\n---\nHi")).toThrow(
      'VDS: entry 0: invalid type "text/a/b"',
    );
    expect(() => compile("type: /thing\n---\nHi")).toThrow('VDS: entry 0: invalid type "/thing"');
    expect(() => compile("type: text/thing\n\nA\n===\ntype: data/thing\n\nx: 1")).toThrow(
      'VDS: entry 1: conflicting content types for custom entry "thing"',
    );
    expect(() =>
      compile("type: foo/thing\n\nA\n===\ntype: bar/thing\n\nB", {
        transformCustom: { foo: () => ({}), bar: () => ({}) },
      }),
    ).toThrow('VDS: entry 1: conflicting content types for custom entry "thing"');
  });

  it("uses a shared index across messages and custom entries", () => {
    const output = compile(
      [
        "type: note",
        "ignored",
        "===",
        "Hello",
        "===",
        "type: mytype",
        "",
        "Custom",
        "===",
        "Bye",
      ].join("\n"),
    );

    expect(output.entries[0]!.id).toMatch(/-0$/);
    expect(output.customEntries.mytype![0]!.id).toMatch(/-1$/);
    expect(output.entries[1]!.id).toMatch(/-2$/);
  });

  it("rejects duplicate ids across messages and custom entries", () => {
    expect(() =>
      compile("type: message\nid: same\n\nOne\n===\ntype: message\nid: same\n\nTwo"),
    ).toThrow('VDS: entry 1: duplicate id "same"');
    expect(() =>
      compile("type: message\nid: same\n\nOne\n===\ntype: mytype\nid: same\n\nCustom"),
    ).toThrow('VDS: entry 1: duplicate id "same"');
    expect(() => compile("type: mytype\nid: same\n\nA\n===\ntype: mytype\nid: same\n\nB")).toThrow(
      'VDS: entry 1: duplicate id "same"',
    );
    expect(() => compile("A\n===\nB", { generateId: () => "same" })).toThrow(
      'VDS: entry 1: duplicate id "same"',
    );
  });

  it("does not let discarded entries reserve ids", () => {
    const entries = compileEntries("type: ignore\nid: taken\nIgnored\n===\nid: taken\n---\nShown");
    expect(entries.map((entry) => entry.id)).toEqual(["taken"]);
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
      [
        '<vds-message :text="\'bar\'" :empty="\'\'" :count="30" :float="1.5" :flag="true" :none="null" :list="[1, \'two\', { three: 4 }]" :map="{ \'data-id\': \'a\', validKey: \'b\' }" :emptyList="[]" :emptyMap="{}">',
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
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
      [
        "<vds-message :label=\"'it\\'s a &quot;test&quot; &amp; more'\" :note=\"'line one\\nline two'\">",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("accepts hyphenated attribute names", () => {
    expect(contents(".data-id: 1\n---\nHi")).toEqual([
      [
        '<vds-message :data-id="1">',
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("preserves dynamic expressions with modifiers", () => {
    expect(contents(".:class.camel: cls\n---\nHi")).toEqual([
      [
        '<vds-message :class.camel="cls">',
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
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
      [
        "<vds-message :label=\"player.name === &quot;Sofia&quot; ? 'yes' : 'no'\" @select=\"a &amp;&amp; b\">",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("rejects non-string dynamic and handler values", () => {
    expect(() => compileEntries(".:items: [a, b]\n---\nHi")).toThrow(
      'VDS: entry 0: ".:items" must be a string expression',
    );
    expect(() => compileEntries(".@click: 123\n---\nHi")).toThrow(
      'VDS: entry 0: ".@click" must be a string expression or an array of string expressions',
    );
    expect(() => compileEntries(".@click:\n  - a()\n  - 2\n---\nHi")).toThrow(
      'VDS: entry 0: ".@click" must be a string expression or an array of string expressions',
    );
  });

  it("wraps string event handlers containing await in a caught async IIFE", () => {
    expect(contents(".@enter: await $sprites.move('finna', 'center')\n---\nHi")[0]).toContain(
      `@enter="(async function () { await $sprites.move('finna', 'center') })().catch(error => vdsAsyncHandler({ error }))"`,
    );
    expect(contents(".@enter: const ready = await load(); ready.start()\n---\nHi")[0]).toContain(
      `@enter="(async function () { const ready = await load(); ready.start() })().catch(error => vdsAsyncHandler({ error }))"`,
    );
  });

  it("keeps string handlers without await inline", () => {
    expect(contents(".@enter: let x = 1\n---\nHi")[0]).toContain(`@enter="let x = 1"`);
  });

  it("supports statement handlers in array form", () => {
    const vds = [
      ".@enter:",
      "  - const bonus = 1;",
      "  - let total = roll + bonus",
      "  - total += 1",
      "  - $state.setValue('total', total)",
      "---",
      "Hi",
    ].join("\n");

    expect(contents(vds)[0]).toContain(
      [
        `@enter="(function () {`,
        "  const bonus = 1;",
        "  let total = roll + bonus;",
        "  total += 1;",
        "  $state.setValue('total', total);",
        '})()"',
      ].join("\n"),
    );
  });

  it("wraps async array event handlers in a caught async IIFE", () => {
    const vds = [".@enter:", "  - const step = 1", "  - await run(step)", "---", "Hi"].join("\n");

    expect(contents(vds)[0]).toContain(
      [
        `@enter="(async function () {`,
        "  const step = 1;",
        "  await run(step);",
        '})().catch(error => vdsAsyncHandler({ error }))"',
      ].join("\n"),
    );
  });

  it("wraps array event handlers in an IIFE statement block", () => {
    const vds = [
      ".@enter:",
      "  - $scene.setBackground('tavern')",
      "  - $sprites.clear()",
      "---",
      "Hi",
    ].join("\n");

    expect(contents(vds)).toEqual([
      [
        `<vds-message @enter="(function () {`,
        "  $scene.setBackground('tavern');",
        "  $sprites.clear();",
        '})()">',
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("defers generated event handlers under Vue's browser template compiler", async () => {
    const { compile: compileBrowser } = (await import(
      new URL("../node_modules/@vue/compiler-dom/dist/compiler-dom.esm-browser.js", import.meta.url)
        .href
    )) as { compile: typeof compileVueTemplate };
    const templates = [
      contents(".@enter:\n  - scene.setBackground('tavern')\n  - sprites.clear()\n---\nHi")[0]!,
      contents(".@enter:\n  - await run()\n---\nHi")[0]!,
      contents(".@enter: await run()\n---\nHi")[0]!,
    ];
    for (const template of templates) {
      const { code } = compileBrowser(template, { mode: "function" });
      expect(code).toContain("onEnter: $event =>");
    }
  });

  it("omits an event attribute for an empty handler array", () => {
    expect(contents(".@enter: []\n---\nHi")).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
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

    expect(compileEntries(vds)).toEqual([
      {
        id: expect.stringMatching(DEFAULT_ID),
        label: "ending-ganska-final",
        content: [
          `<vds-message @enter="(function () {`,
          "  $scene.setBackground('cg-ending-ganska');",
          "  $sprites.clear();",
          '})()" @leave="$dialogue.end()"></vds-message>',
        ].join("\n"),
      },
    ]);
  });

  it("discards entries with only blank lines", () => {
    expect(compileEntries("a\n===\n\t\n  \n===\nb\n===")).toEqual([
      {
        id: expect.stringMatching(/-0$/),
        content: [
          "<vds-message>",
          '  <template #default="$message">',
          "a",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
      {
        id: expect.stringMatching(/-1$/),
        content: [
          "<vds-message>",
          '  <template #default="$message">',
          "b",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("rejects empty or malformed attribute names", () => {
    expect(() => compileEntries("'.:': x\n---\nHi")).toThrow(
      'VDS: entry 0: ".:" does not have a valid attribute name',
    );
    expect(() => compileEntries("'.@': x\n---\nHi")).toThrow(
      'VDS: entry 0: ".@" does not have a valid attribute name',
    );
    expect(() => compileEntries("'.': x\n---\nHi")).toThrow(
      'VDS: entry 0: "." does not have a valid attribute name',
    );
    expect(() => compileEntries("'.bad name': x\n---\nHi")).toThrow(
      'VDS: entry 0: ".bad name" does not have a valid attribute name',
    );
  });

  it("preserves source order across metadata, literals, dynamics, and events", () => {
    const vds = [".@done: onDone", ".second: 'two'", ".:first: one", ".alpha: 1", "---", "Hi"].join(
      "\n",
    );

    expect(contents(vds)).toEqual([
      [
        '<vds-message @done="onDone" :second="\'two\'" :first="one" :alpha="1">',
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("rejects literal values that cannot be serialized", () => {
    expect(() =>
      compileEntries("Hi", {
        frontmatter: { ".when": new Date(0) },
      }),
    ).toThrow('VDS: entry 0: ".when" cannot be serialized as a JavaScript literal');
  });
});

describe("options", () => {
  it("merges default frontmatter shallowly with the entry winning", () => {
    const entries = compileEntries(".speed: 60\n.onlyEntry: true\n---\nHi", {
      frontmatter: { chapter: "introduction", ".speed": 30, ".onlyDefault": 1 },
    });
    expect(entries).toEqual([
      {
        id: expect.stringMatching(DEFAULT_ID),
        chapter: "introduction",
        content: [
          '<vds-message :speed="60" :onlyDefault="1" :onlyEntry="true">',
          '  <template #default="$message">',
          "Hi",
          "  </template>",
          "</vds-message>",
        ].join("\n"),
      },
    ]);
  });

  it("passes the parsed entry to the frontmatter function", () => {
    const seen: VDSCompilerContext[] = [];
    compileEntries(".foo: 1\n---\n[Sofia]\nHi", {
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
        type: "message",
        speaker: "Sofia",
        body: "Hi",
      },
    ]);
  });

  it("uses an explicit id and skips generateId for it", () => {
    const generateId = vi.fn((_context: VDSCompilerContext) => "generated");
    const entries = compileEntries("id: explicit\n---\nA\n===\nB", { generateId });
    expect(entries.map((entry) => entry.id)).toEqual(["explicit", "generated"]);
    expect(generateId).toHaveBeenCalledTimes(1);
    expect(generateId.mock.calls[0]![0]).toMatchObject({ index: 1, body: "B" });
  });

  it("uses the default id passed in frontmatter defaults", () => {
    const generateId = vi.fn(() => "generated");
    const entries = compileEntries("A\n===\nB", {
      frontmatter: (context) => ({ id: `intro-${context.index}` }),
      generateId,
    });
    expect(entries.map((entry) => entry.id)).toEqual(["intro-0", "intro-1"]);
    expect(generateId).not.toHaveBeenCalled();
  });

  it("reports a generateId that does not return a string", () => {
    expect(() => compileEntries("A", { generateId: (() => 1) as unknown as () => string })).toThrow(
      'VDS: entry 0: "generateId" must return a string',
    );
  });

  it("derives deterministic default ids from the normalized source", () => {
    const lf = compileEntries("[Sofia]\nHello!\n===\n[Lio]\nHi!");
    const crlf = compileEntries("\uFEFF\r\n[Sofia]\r\nHello!\r\n===\r\n[Lio]\r\nHi!\r\n\r\n");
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
        '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia#0</vds-speaker>',
        "  </template>",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(transformSpeaker).toHaveBeenCalledWith(
      "Sofia",
      expect.objectContaining({ index: 0, speaker: "Sofia" }),
    );

    expect(contents("[Sofia]\nHi", { transformSpeaker: () => "" })).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(contents("[Sofia Luger]\nHi", { transformSpeaker: () => "Ms. Sofia" })[0]).toContain(
      '<vds-speaker speaker="sofia" v-slot="$speaker">Ms. Sofia</vds-speaker>',
    );
    expect(
      contents("[Sofia: Ms. Sofia]\nHi", { transformSpeaker: () => "Ms. Sofia" })[0],
    ).toContain('<vds-speaker speaker="Sofia" v-slot="$speaker">Ms. Sofia</vds-speaker>');
  });

  it("supports a custom speaker attribute name", () => {
    expect(
      contents(`[Sofia]\nHi`, {
        speakerAttributeName: "character",
      })[0],
    ).toContain('<vds-speaker character="sofia" v-slot="$speaker">Sofia</vds-speaker>');

    expect(() =>
      compile("[Sofia]\nHi", {
        speakerAttributeName: "bad name",
      }),
    ).toThrow('VDS: entry 0: "speakerAttributeName" does not have a valid attribute name');
  });

  it("does not call transformSpeaker without a speaker", () => {
    const transformSpeaker = vi.fn(() => "x");
    expect(contents("Hi", { transformSpeaker })).toEqual([
      [
        "<vds-message>",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(transformSpeaker).not.toHaveBeenCalled();
  });

  it("transforms the body with the parsed context", () => {
    const body = vi.fn((text: string) => text.toUpperCase());
    expect(contents("[Sofia]\nhi", { transformBody: body })).toEqual([
      [
        "<vds-message>",
        "  <template #speaker>",
        '    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>',
        "  </template>",
        '  <template #default="$message">',
        "HI",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
    expect(body).toHaveBeenCalledWith(
      "hi",
      expect.objectContaining({ index: 0, speaker: "Sofia", body: "hi" }),
    );
  });

  it("supports custom scope and async handler names", () => {
    const vds = [".@enter:", "  - await run()", "---", "[Sofia]", "Hi"].join("\n");

    expect(
      contents(vds, {
        messageScopeName: "message",
        speakerScopeName: "character",
        asyncHandlerName: "reportHandlerError",
      }),
    ).toEqual([
      [
        `<vds-message @enter="(async function () {`,
        "  await run();",
        '})().catch(error => reportHandlerError({ error }))">',
        "  <template #speaker>",
        '    <vds-speaker speaker="sofia" v-slot="character">Sofia</vds-speaker>',
        "  </template>",
        '  <template #default="message">',
        "Hi",
        "  </template>",
        "</vds-message>",
      ].join("\n"),
    ]);
  });

  it("rejects invalid scope and async handler names upfront", () => {
    for (const name of ["messageScopeName", "speakerScopeName", "asyncHandlerName"] as const) {
      expect(() => compile("", { [name]: "not valid" })).toThrow(
        `VDS: "${name}" must be a valid JavaScript identifier`,
      );
      expect(() => compile("Hi", { [name]: "1bad" })).toThrow(
        `VDS: "${name}" must be a valid JavaScript identifier`,
      );
    }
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
        '    <dialogue-character speaker="sofia" v-slot="$speaker">Sofia</dialogue-character>',
        "  </template>",
        '  <template #default="$message">',
        "Hi",
        "  </template>",
        "</dialogue-message>",
      ].join("\n"),
    ]);
  });
});

describe("Vue compatibility", () => {
  it("generates templates that @vue/compiler-dom compiles and parses without errors", () => {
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
      "===",
      ".@enter:",
      "  - const ready = await prepare()",
      "  - $state.setValue('ready', ready)",
      "---",
      "[finna:]",
      "Hi",
    ].join("\n");

    const entries = compileEntries(vds);
    for (const entry of entries) {
      expect(vueParseErrors(entry.content)).toEqual([]);
    }
  });

  it("preserves escaped double quotes in expressions", () => {
    const [entry] = compileEntries(
      `.:label: "player.name === \\"Sofia\\" ? 'yes' : 'no'"\n---\nHi`,
    );
    expect(entry!.content).toContain(`:label="player.name === &quot;Sofia&quot; ? 'yes' : 'no'"`);
    const { code } = compileVueTemplate(entry!.content);
    expect(code).toContain('"Sofia"');
  });
});
