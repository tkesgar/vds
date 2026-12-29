# Vue-based Dialogue Script (VDS)

VDS is a writing-first format for VN/RPG dialogue. It compiles authored entries to ordered objects with Vue template strings. This allows a renderer to read the sequence and render it inside Vue applications.

## VDS Specification

### Core syntax

- A line whose trimmed content starts with `===` separates entries. Anything after `===` on that line is ignored, so the marker can be followed by a comment such as `=== INTRODUCTION`.
- Leading **tab characters** (`\t`) are removed from each line, and entries can be indented with spaces for readability; see [Indentation](#indentation).
- Blank lines inside an entry are preserved in the body. Blank lines at the edges of an entry, and blank lines right after the frontmatter or speaker line, are removed.
- An entry may have no body (for example, to show a full-screen CG). Its root component is still generated with any attributes and slots.
- An entry with no frontmatter, speaker, or body is discarded entirely and does not consume an index.
- An entry may begin with YAML frontmatter, terminated by a line containing only `---`. An optional opening `---` line may precede the frontmatter. With `implicitFrontmatter` enabled (default), frontmatter containing at least one attribute key may also be written without fences and ends at a blank line; see [Implicit frontmatter](#implicit-frontmatter).
- After the frontmatter, if the first line begins with `[` and ends with `]`, it declares a speaker. The rest of the entry is the body. Entries without a speaker line are narration.
- The compiler wraps the body in `<vds-message>` and generates a `#speaker` slot with `<vds-speaker>` when a speaker is present.
- Native Vue interpolation, HTML, directives, and custom component tags are preserved.
- The compiler never modifies body lines. It adds newlines and indentation around the speaker slot only, which Vue's default `condense` mode collapses to a single space before and after the body. Entries without a speaker stay on a single line.

### Indentation

Entries may be indented for readability. The first non-blank, non-comment line of an entry—whether a `---` fence, an implicit frontmatter key, a speaker declaration, or body text—sets the entry's indentation. The compiler removes up to that many leading spaces from every line, preserving any deeper indentation. The width is not fixed: any consistent indentation works.

```vds
    label: introduction
    .@enter: $scene.setBackground('tavern')

    At a roadside tavern, Morfo discovers that being handsome is sometimes a terrible inconvenience.
```

### Hello world

```vds
Hello world!
```

```js
[
  {
    id: "7a78f512-0",
    content: "<vds-message>Hello world!</vds-message>",
  },
];
```

Default IDs are derived from the source, so they change whenever the source changes. See `generateId` below.

### Speaker and multiple entries

```vds
[Sofia]
Hello world!
===
[Lio]
Who are you?
```

```js
[
  {
    id: "8f9e16f1-0",
    content: `<vds-message>
  <template #speaker>
    <vds-speaker>Sofia</vds-speaker>
  </template>
Hello world!
</vds-message>`,
  },
  {
    id: "8f9e16f1-1",
    content: `<vds-message>
  <template #speaker>
    <vds-speaker>Lio</vds-speaker>
  </template>
Who are you?
</vds-message>`,
  },
];
```

### Frontmatter

Each entry may have frontmatter with the following property variants:

| Key form                      | Meaning                     | Example output                |
| ----------------------------- | --------------------------- | ----------------------------- |
| `id: greeting`                | Entry metadata              | `id: 'greeting'`              |
| `.speed: 30`                  | Literal root attribute      | `:speed="30"`                 |
| `.:variant: player.variant`   | Dynamic root attribute      | `:variant="player.variant"`   |
| `.@complete: dialogue.next`   | Event handler               | `@complete="dialogue.next"`   |
| `.@click.once: dialogue.skip` | Event handler with modifier | `@click.once="dialogue.skip"` |

YAML scalar types are preserved, e.g. `.speed: 30` is numeric and becomes the JavaScript literal `30`, while `.variant: neutral` becomes the string literal `'neutral'`. Frontmatter that contains only blank lines or comments is treated as empty, and duplicate keys are rejected as invalid YAML.

Dynamic expressions and handlers are preserved as-is in the template, except that `&` and `"` are escaped as `&amp;` and `&quot;` inside attributes. Because YAML does not allow `: ` inside a plain scalar, quote any expression that contains one:

```yaml
.:variant: "player.hasMetSofia ? 'happy' : 'curious'"
```

### Implicit frontmatter

With `implicitFrontmatter` enabled (the default), frontmatter can be written at the top of an entry without `---` fences and separated from the body by a blank line:

```vds
id: intro-1
.speed: 30

[Ganska]
Hello world!
```

The compiler scans from the start of the entry while lines are:

- YAML comments;
- plain metadata keys (`name: value`) before the first attribute key;
- attribute keys (`.name`, `.:name`, or `.@name`), their indented block-scalar values (`|` or `>`), and `- ` sequence items following an empty value.

A blank line ends the block and separates frontmatter from the body; blank lines inside a block-scalar value remain part of that value. The block counts as frontmatter only if it contains at least one attribute key, so narration such as `Alice: Hello` or a lone `id: intro` line stays in the body. Scanning also ends at the first line that is not part of the block, such as a speaker declaration or body text. A `---` line immediately after an implicit block is consumed as an optional terminator.

Plain metadata and attribute keys must be simple identifiers; quote keys or use an explicit fenced block for more complex YAML. Set `implicitFrontmatter: false` to restore fence-only parsing, or use `---` fences when a body line would otherwise look like frontmatter.

### Literal attributes and metadata

```vds
id: intro-1
.foo: bar
.baz: uwu
.speed: 30
---
Hello world!
```

```js
[
  {
    id: "intro-1",
    content: `<vds-message :foo="'bar'" :baz="'uwu'" :speed="30">Hello world!</vds-message>`,
  },
];
```

The leading dot is removed. These keys are not repeated in entry metadata.

### Dynamic attributes

```vds
.:variant: "player.hasMetSofia ? 'happy' : 'curious'"
---
[Sofia]
Hello, {{ player.name }}!
```

```js
[
  {
    id: "bc5bed3e-0",
    content: `<vds-message :variant="player.hasMetSofia ? 'happy' : 'curious'">
  <template #speaker>
    <vds-speaker>Sofia</vds-speaker>
  </template>
Hello, {{ player.name }}!
</vds-message>`,
  },
];
```

### Event handlers and arguments

```vds
.@complete: quests.complete('introduction')
.@click.once: dialogue.skip
---
Welcome to the guild!
```

```js
[
  {
    id: "2fa60a1a-0",
    content: `<vds-message @complete="quests.complete('introduction')" @click.once="dialogue.skip">Welcome to the guild!</vds-message>`,
  },
];
```

An event value may also be an array of strings, which is joined with `; ` in order. An empty array omits the attribute. Use YAML block sequences: a flow sequence breaks on commas inside multi-argument calls.

```vds
.@enter:
  - scene.setBackground('tavern')
  - sprites.clear()
---
```

```js
[
  {
    id: "a5c650ab-0",
    content: `<vds-message @enter="scene.setBackground('tavern'); sprites.clear()"></vds-message>`,
  },
];
```

### Vue template compatibility

Vue features such as `v-if` and `v-for` can be used as-is.

```vds
[Sofia]
<p v-if="player.hasMetSofia">Welcome back!</p>
<p v-else>Have we met?</p>
<item-preview :item="inventory.selectedItem" />
<vds-typewriter :text="`Hello, ${player.name}!`" />
```

Note that the host/renderer must supply the necessary execution context (e.g. `player`).

### Full example

```vds
id: intro-001
.speed: 30
.variant: neutral
.:disabled: game.isPaused
.@complete: dialogue.onMessageComplete
---
[Sofia]
Hello, {{ player.name }}!

I've been waiting for you.
===
id: intro-002
.speed: 60
.@complete: quests.complete('intro')
---
[Lio]
Who are you?
```

```js
[
  {
    id: "intro-001",
    content: `<vds-message :speed="30" :variant="'neutral'" :disabled="game.isPaused" @complete="dialogue.onMessageComplete">
  <template #speaker>
    <vds-speaker>Sofia</vds-speaker>
  </template>
Hello, {{ player.name }}!

I've been waiting for you.
</vds-message>`,
  },
  {
    id: "intro-002",
    content: `<vds-message :speed="60" @complete="quests.complete('intro')">
  <template #speaker>
    <vds-speaker>Lio</vds-speaker>
  </template>
Who are you?
</vds-message>`,
  },
];
```

## Compiler

The `@tkesgar/vds` package provides a lightweight compiler for transforming Vue-based Dialogue Script (VDS) into structured dialogue entries containing Vue-compatible templates.

Usage:

```js
import { compile } from "@tkesgar/vds";

const entries = compile(`
[Sofia]
Hello world!
`);

console.log(entries);
```

Output:

```js
[
  {
    id: "d5695140-0",
    content: `<vds-message>
  <template #speaker>
    <vds-speaker>Sofia</vds-speaker>
  </template>
Hello world!
</vds-message>`,
  },
];
```

### API Reference

#### compile()

Compiles a VDS source string into an array of dialogue entries. The compiler is synchronous and does not execute Vue expressions or render components.

```ts
export function compile(vds: string, opts?: VDSCompilerOptions): VDSCompilerOutput;

export interface VDSCompilerOptions {
  generateId?: (context: VDSCompilerContext) => string;

  frontmatter?:
    | Record<string, unknown>
    | ((context: VDSCompilerContext) => Record<string, unknown>);

  implicitFrontmatter?: boolean;

  rootComponentName?: string;
  speakerComponentName?: string;
  speakerSlotName?: string;

  transformSpeaker?: (speaker: string, context: VDSCompilerContext) => string;

  transformBody?: (body: string, context: VDSCompilerContext) => string;
}

export interface VDSCompilerContext {
  index: number;
  source: string;
  frontmatter: Record<string, unknown>;
  speaker?: string;
  body: string;
}

export interface VDSCompilerEntry {
  id: string;
  content: string;
  [key: string]: unknown;
}

export type VDSCompilerOutput = VDSCompilerEntry[];
```

Options:

- `generateId`: generates an ID for entries without an explicit `id` (default: `{hash}-{index}`, where `hash` is the 8-character hex FNV-1a digest of the source with the BOM stripped, line endings normalized to LF, and surrounding whitespace trimmed, and `index` is the zero-based position of the entry in the output)
  - If the entry already has an `id`, it is used instead and `generateId` is not called
- `frontmatter`: provides default frontmatter attributes, either as an object or as a function receiving the context (default: empty object)
  - Defaults are merged shallowly with each entry's frontmatter, and the entry's keys win
- `implicitFrontmatter`: recognize fence-less frontmatter blocks at the start of entries when they contain at least one attribute key (default: `true`); set to `false` to only recognize frontmatter delimited or terminated by `---`
- `rootComponentName`: root component used to wrap each entry (default: `vds-message`)
- `speakerComponentName`: component used to render the speaker (default: `vds-speaker`)
- `speakerSlotName`: named slot containing the speaker (default: `speaker`)
- `transformSpeaker`: optional transform function for the dialogue speaker before template generation; returning a falsy value omits the speaker slot
- `transformBody`: optional transform function for the dialogue body before template generation

### Behavior

- Entry metadata keys (without a leading dot) are copied to the entry object. All other keys become attributes of the root component, in source order. The text after the `.`, `.:`, or `.@` prefix is the attribute name.
- Literal values are serialized to JavaScript literals and bound as `:name="value"`. Dynamic values must be strings. Event values must be strings or arrays of strings, joined with `; `; an empty array omits the attribute.
- `context` describes the parsed entry before transforms: `source` is the entry's own text (with leading tabs, entry indentation, and surrounding blank lines removed), `frontmatter` is the entry's own parsed frontmatter (not merged with defaults), `speaker` and `body` are the parsed speaker and body, and `index` is the zero-based position in the output.
- Empty entries (for example between consecutive `===` lines) are skipped and do not consume an index.
- Invalid input throws an `Error` whose message starts with `VDS: entry <index>:`: invalid YAML, frontmatter that is not a mapping, an opening `---` without a closing `---`, non-string dynamic values, event values that are neither strings nor arrays of strings, invalid attribute names, a non-string `id`, a metadata key named `content`, and literal values other than primitives, arrays, and plain objects.
- Directives such as `v-if` cannot be set on the root component through frontmatter keys; use body markup instead.

Complete example:

```js
import { compile } from "@tkesgar/vds";

const entries = compile(source, {
  generateId: ({ index }) => `entry-${index + 1}`,

  frontmatter: {
    chapter: "introduction",
    ".speed": 30,
  },

  rootComponentName: "dialogue-message",
  speakerComponentName: "dialogue-character",
  speakerSlotName: "speaker",

  transformBody: (body) => {
    return body.replaceAll("[pause]", '<vds-pause :duration="500" />');
  },
});
```

Input:

```vds
.speed: 60
.@complete: dialogue.next
---
[Sofia]
Hello, {{ player.name }}!

[pause]

I've been waiting for you.
```

Output:

```js
[
  {
    id: "entry-1",
    chapter: "introduction",
    content: `<dialogue-message :speed="60" @complete="dialogue.next">
  <template #speaker>
    <dialogue-character>Sofia</dialogue-character>
  </template>
Hello, {{ player.name }}!

<vds-pause :duration="500" />

I've been waiting for you.
</dialogue-message>`,
  },
];
```

## Vite plugin

The `@tkesgar/vds/vite` entry provides a Vite plugin that compiles `.vds` imports at build time, so the compiler and YAML parser stay out of the client bundle:

```js
// vite.config.js
import { defineConfig } from "vite";
import { vds } from "@tkesgar/vds/vite";

export default defineConfig({
  plugins: [vds()],
});
```

```js
import entries from "./dialogue.vds";
```

The plugin accepts the same options as `compile()`. Imports with a `?raw` or `?url` query are left to Vite's asset handling. For TypeScript, declare the module:

```ts
declare module "*.vds" {
  const entries: import("@tkesgar/vds").VDSCompilerOutput;
  export default entries;
}
```

## Demos

This repository also contains demo applications under [`apps/`](apps):

- [`apps/demo`](apps/demo) — a Vite + Vue demo that compiles and renders a sample dialogue.
- [`apps/vn-demo`](apps/vn-demo) — a visual novel demo with backgrounds, sprites, choices, and persistent endings.
- [`apps/vn-demo-tui`](apps/vn-demo-tui) — the same visual novel script rehosted as a terminal UI with vue-termui.

## Development

Requires [Bun](https://bun.sh).

```sh
bun install
bun run build        # build the compiler into dist
bun run test         # run the compiler tests
bun run check        # typecheck the compiler
bun run dev          # start the demo app
bun run dev:vn       # start the visual novel demo app
bun run dev:vn-tui   # start the terminal visual novel demo (Node.js ≥ 26.3)
bun run lint         # lint the repository
bun run format       # format the repository
bun run format:check # verify formatting
```

## License

MIT
