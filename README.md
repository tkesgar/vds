# Vue-based Dialogue Script (VDS)

VDS is a writing-first format for VN/RPG dialogue. It compiles authored entries to an ordered `{ entries, customEntries }` result with Vue template strings. This allows a renderer to read the sequence and render it inside Vue applications.

## VDS Specification

### Core syntax

- A line whose trimmed content starts with `===` separates entries. Anything after `===` on that line is ignored, so the marker can be followed by a comment such as `=== INTRODUCTION`.
- Leading **tab characters** (`\t`) are removed from each line, and entries can be indented with spaces for readability; see [Indentation](#indentation).
- Blank lines inside an entry are preserved in the body. Blank lines at the edges of an entry, and blank lines right after the frontmatter or speaker line, are removed.
- An entry may have no body (for example, to show a full-screen CG). Its root component is still generated with any attributes and slots.
- An entry with no frontmatter, speaker, or body is discarded entirely and does not consume an index. Entries with `type: ignore`, `type: note`, or `type: comment` are also discarded.
- An entry may begin with YAML frontmatter, terminated by a line containing only `---`. An optional opening `---` line may precede the frontmatter. With `implicitFrontmatter` enabled (default), frontmatter containing at least one attribute key, a `type` key, or a `speaker` mapping may also be written without fences and ends at a blank line; see [Implicit frontmatter](#implicit-frontmatter).
- After the frontmatter, if the first line begins with `[` and ends with `]`, it declares a speaker. `[Display Name]` derives a speaker attribute from the display name, `[alias: Display Name]` sets an explicit alias, and `[: Display Name]` omits the attribute. The display name may be empty: `[]` and `[:]` render a speaker with no identity attribute, while `[alias:]` renders a speaker identified by its alias. The rest of the entry is the body. Entries without a speaker line are narration.
- The compiler wraps the body in `<vds-message>` and, when the body is non-empty, wraps it in `<template #default="$message">`. When a speaker is declared, it generates a `#speaker` slot containing `<vds-speaker>` and passes the alias or generated slug in its `speaker` attribute (configurable with `speakerAttributeName`). A speaker with display content receives `v-slot="$speaker"`; an empty speaker is self-closing. Both scope names are configurable.
- Native Vue interpolation, HTML, directives, and custom component tags are preserved.
- The compiler never modifies body lines. It wraps the body in the default scoped slot and adds newlines and indentation around slots, which Vue's default `condense` mode collapses to whitespace before and after the body. Entries with no body omit the default template slot and stay compact.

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
{
  entries: [
    {
      id: "7a78f512-0",
      content: `<vds-message>
  <template #default="$message">
Hello world!
  </template>
</vds-message>`,
    },
  ],
  customEntries: {},
}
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
{
  entries: [
    {
      id: "8f9e16f1-0",
      content: `<vds-message>
  <template #speaker>
    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>
  </template>
  <template #default="$message">
Hello world!
  </template>
</vds-message>`,
    },
    {
      id: "8f9e16f1-1",
      content: `<vds-message>
  <template #speaker>
    <vds-speaker speaker="lio" v-slot="$speaker">Lio</vds-speaker>
  </template>
  <template #default="$message">
Who are you?
  </template>
</vds-message>`,
    },
  ],
  customEntries: {},
}
```

### Speaker identity and attributes

The speaker line accepts three forms:

- `[Sofia Luger]` renders `Sofia Luger` and derives the speaker attribute `sofia`.
- `[sofia: Unknown Passerby]` renders `Unknown Passerby` and uses the trimmed alias `sofia` verbatim.
- `[: No Alias]` renders `No Alias` and omits the speaker attribute entirely.

The display name may also be empty. Such a declaration still creates the speaker slot, but renders a self-closing `<vds-speaker>` element with only its attributes:

- `[finna:]` sets the attribute `finna` and renders `<vds-speaker speaker="finna" />`.
- `[]` and `[:]` omit the attribute and render `<vds-speaker />`.

```vds
[finna:]
Hello!
```

```js
{
  entries: [
    {
      id: "56dc27c4-0",
      content: `<vds-message>
  <template #speaker>
    <vds-speaker speaker="finna" />
  </template>
  <template #default="$message">
Hello!
  </template>
</vds-message>`,
    },
  ],
  customEntries: {},
}
```

The speaker component only receives scope props when the speaker has display content, via `v-slot="$speaker"` (configurable with `speakerScopeName`).

Generated slugs keep the leading word characters of the display name up to the first non-word character, lowercased: `Sofia Luger` becomes `sofia`, `Herbert-Lewis John` becomes `herbert`, `Void_NULL` becomes `void_null`, and `{{ player.name }}` becomes `player`. A display name with no word characters, including an empty one, omits the derived attribute.

Speaker attributes come from a `speaker` mapping in message frontmatter and use the same `.name`, `.:name`, and `.@name` forms as root attributes:

```vds
speaker:
  .variant: happy
  .:speed: "30"
  .@enter: onSpeakerEnter()

[sofia: Unknown Passerby]
Hello world!
```

```js
{
  entries: [
    {
      id: "9703bbd0-0",
      content: `<vds-message>
  <template #speaker>
    <vds-speaker speaker="sofia" :variant="'happy'" :speed="30" @enter="onSpeakerEnter()" v-slot="$speaker">Unknown Passerby</vds-speaker>
  </template>
  <template #default="$message">
Hello world!
  </template>
</vds-message>`,
    },
  ],
  customEntries: {},
}
```

The generated identity attribute comes first, followed by speaker attributes in source order, and `v-slot` last when the speaker has display content. The mapping must use dot-prefixed attribute keys: plain keys are rejected, as is an attribute whose name matches `speakerAttributeName`. A `speaker` mapping without a speaker declaration is an error. For custom entries, `speaker` remains ordinary metadata.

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

### Entry types and custom entries

Frontmatter may set `type` (default `message`). Built-in types:

- `message`: compiles a normal message entry.
- `ignore`, `note`, `comment`: discard the entry without consuming an index.

Any other type creates a custom entry collected under `customEntries[typeName]` instead of `entries`. The content mode comes from the type prefix:

| Type                      | Content                                                               |
| ------------------------- | --------------------------------------------------------------------- |
| `mytype` or `text/mytype` | Plain text body; `content` is omitted when the body is empty          |
| `data/mytype`             | Body parsed as YAML and returned as an object; body must be a mapping |
| `<transform>/mytype`      | Body passed to the matching `transformCustom` handler                 |

Custom entries do not render speaker slots or Vue templates and do not run `transformSpeaker` or `transformBody`. Metadata and dot-prefixed keys are copied verbatim (except `type`); `content` is reserved and omitted from metadata. Types with the same grouping name must use the same content mode and, for custom transforms, the same transform prefix. IDs must be unique across all messages and custom entries, including explicit IDs and results from `generateId`, and a shared zero-based index is used across non-discarded entries.

```vds
type: foo/mytype

Hello custom
```

```js
// with transformCustom: { foo: (body) => ({ type: "foo", body }) }
{
  entries: [],
  customEntries: {
    mytype: [
      {
        id: "7f5c2d1a-0",
        content: { type: "foo", body: "Hello custom" },
      },
    ],
  },
}
```

```vds
type: data/animation
name: bounce

y:
  - to: -18
    duration: 220
    ease: outQuad
```

```js
{
  entries: [],
  customEntries: {
    animation: [
      {
        id: "7f5c2d1a-0",
        name: "bounce",
        content: { y: [{ to: -18, duration: 220, ease: "outQuad" }] },
      },
    ],
  },
}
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
- attribute keys (`.name`, `.:name`, or `.@name`), their indented block-scalar values (`|` or `>`), and `- ` sequence items following an empty value;
- a `type` metadata key;
- a `speaker` key and its indented mapping lines; `speaker` is recognized even after attribute keys.

A blank line ends the block and separates frontmatter from the body; blank lines inside a block-scalar value remain part of that value. The block counts as frontmatter only if it contains at least one attribute key, a `type` key, or a `speaker` key, so narration such as `Alice: Hello` or a lone `id: intro` line stays in the body. Scanning also ends at the first line that is not part of the block, such as a speaker declaration or body text. A `---` line immediately after an implicit block is consumed as an optional terminator.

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
{
  entries: [
    {
      id: "intro-1",
      content: `<vds-message :foo="'bar'" :baz="'uwu'" :speed="30">
  <template #default="$message">
Hello world!
  </template>
</vds-message>`,
    },
  ],
  customEntries: {},
}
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
{
  entries: [
    {
      id: "bc5bed3e-0",
      content: `<vds-message :variant="player.hasMetSofia ? 'happy' : 'curious'">
  <template #speaker>
    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>
  </template>
  <template #default="$message">
Hello, {{ player.name }}!
  </template>
</vds-message>`,
    },
  ],
  customEntries: {},
}
```

### Event handlers and arguments

```vds
.@complete: quests.complete('introduction')
.@click.once: dialogue.skip
---
Welcome to the guild!
```

```js
{
  entries: [
    {
      id: "2fa60a1a-0",
      content: `<vds-message @complete="quests.complete('introduction')" @click.once="dialogue.skip">
  <template #default="$message">
Welcome to the guild!
  </template>
</vds-message>`,
    },
  ],
  customEntries: {},
}
```

String handlers are emitted inline as-is. When a string handler contains `await` anywhere, the compiler wraps it in an async IIFE and reports failures to the configured async handler:

```vds
.@enter: await sprites.move('finna', 'center')
---
```

```js
{
  entries: [
    {
      id: "cbc59e59-0",
      content: `<vds-message @enter="(async function () { await sprites.move('finna', 'center') })().catch(error => vdsAsyncHandler({ error }))"></vds-message>`,
    },
  ],
  customEntries: {},
}
```

The default async handler global is `vdsAsyncHandler`, called with `{ error }`. Hosts register it on the app (for example as a global property); set `asyncHandlerName` to use a different global.

An event value may also be an array of strings. Arrays always compile to an IIFE statement block with each item on its own `;`-terminated line, so statement forms such as `let` and `const` work. If any item contains `await`, the block becomes an async IIFE with the same `.catch(...)` reporting. An empty array omits the attribute. Use YAML block sequences: a flow sequence breaks on commas inside multi-argument calls.

```vds
.@enter:
  - scene.setBackground('tavern')
  - sprites.clear()
---
```

```js
{
  entries: [
    {
      id: "a5c650ab-0",
      content: `<vds-message @enter="(function () {
  scene.setBackground('tavern');
  sprites.clear();
})()"></vds-message>`,
    },
  ],
  customEntries: {},
}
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
{
  entries: [
    {
      id: "intro-001",
      content: `<vds-message :speed="30" :variant="'neutral'" :disabled="game.isPaused" @complete="dialogue.onMessageComplete">
  <template #speaker>
    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>
  </template>
  <template #default="$message">
Hello, {{ player.name }}!

I've been waiting for you.
  </template>
</vds-message>`,
    },
    {
      id: "intro-002",
      content: `<vds-message :speed="60" @complete="quests.complete('intro')">
  <template #speaker>
    <vds-speaker speaker="lio" v-slot="$speaker">Lio</vds-speaker>
  </template>
  <template #default="$message">
Who are you?
  </template>
</vds-message>`,
    },
  ],
  customEntries: {},
}
```

## Compiler

The `@tkesgar/vds` package provides a lightweight compiler for transforming Vue-based Dialogue Script (VDS) into structured dialogue entries containing Vue-compatible templates.

Usage:

```js
import { compile } from "@tkesgar/vds";

const output = compile(`
[Sofia]
Hello world!
`);

console.log(output);
```

Output:

```js
{
  entries: [
    {
      id: "d5695140-0",
      content: `<vds-message>
  <template #speaker>
    <vds-speaker speaker="sofia" v-slot="$speaker">Sofia</vds-speaker>
  </template>
  <template #default="$message">
Hello world!
  </template>
</vds-message>`,
    },
  ],
  customEntries: {},
}
```

### API Reference

#### compile()

Compiles a VDS source string into messages and custom entries. The compiler is synchronous and does not execute Vue expressions or render components.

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
  speakerAttributeName?: string;
  messageScopeName?: string;
  speakerScopeName?: string;
  asyncHandlerName?: string;

  transformSpeaker?: (speaker: string, context: VDSCompilerContext) => string;

  transformBody?: (body: string, context: VDSCompilerContext) => string;

  transformCustom?: Record<string, (body: string, context: VDSCompilerContext) => unknown>;
}

export interface VDSCompilerContext {
  index: number;
  source: string;
  frontmatter: Record<string, unknown>;
  type: string;
  speaker?: string;
  body: string;
}

export interface VDSCompilerEntry {
  id: string;
  content: string;
  [key: string]: unknown;
}

export interface VDSCompilerCustomEntry {
  id: string;
  content?: unknown;
  [key: string]: unknown;
}

export interface VDSCompilerOutput {
  entries: VDSCompilerEntry[];
  customEntries: Record<string, VDSCompilerCustomEntry[]>;
}
```

Options:

- `generateId`: generates an ID for entries without an explicit `id` (default: `{hash}-{index}`, where `hash` is the 8-character hex FNV-1a digest of the source with the BOM stripped, line endings normalized to LF, and surrounding whitespace trimmed, and `index` is the zero-based position of the entry across all messages and custom entries)
  - If the entry already has an `id`, it is used instead and `generateId` is not called
- `frontmatter`: provides default frontmatter attributes, either as an object or as a function receiving the context (default: empty object)
  - Defaults are merged shallowly with each entry's frontmatter, and the entry's keys win
- `implicitFrontmatter`: recognize fence-less frontmatter blocks at the start of entries when they contain at least one attribute key, a `type` key, or a `speaker` key (default: `true`); set to `false` to only recognize frontmatter delimited or terminated by `---`
- `rootComponentName`: root component used to wrap each entry (default: `vds-message`)
- `speakerComponentName`: component used to render the speaker (default: `vds-speaker`)
- `speakerSlotName`: named slot containing the speaker (default: `speaker`)
- `speakerAttributeName`: attribute on the speaker component that receives the alias or generated slug (default: `speaker`)
- `messageScopeName`: slot prop name passed to the default `<template #default="...">` body slot (default: `$message`)
- `speakerScopeName`: slot prop name passed to the speaker component via `v-slot="..."` (default: `$speaker`)
- `asyncHandlerName`: global helper called as `<name>({ error })` when an awaited event handler rejects (default: `vdsAsyncHandler`)
- `transformSpeaker`: optional transform function for the dialogue speaker before template generation; it receives the display name, its result is rendered as the speaker text, and returning a falsy value omits the speaker slot. The speaker attribute is derived from the original declaration, so an explicit alias or generated slug remains stable.
- `transformBody`: optional transform function for the dialogue body before template generation
- `transformCustom`: map of custom transform prefixes to handlers processing `<transform>/<name>` entry bodies; each handler receives `(body, context)` and returns the entry's `content` value. Unknown prefixes fail at compile time.

### Behavior

- `type` defaults to `message` and is not copied into entry metadata. `ignore`, `note`, and `comment` discard the entry without consuming an index; other types produce custom entries.
- For message entries, metadata keys (without a leading dot) are copied to the entry object. All other keys become attributes of the root component, in source order. The text after the `.`, `.:`, or `.@` prefix is the attribute name. The reserved `speaker` key is consumed as speaker component attributes instead of entry metadata.
- For custom entries, metadata and dot-prefixed keys are copied verbatim (except `type`), no speaker or template is rendered, and `content` depends on the type prefix (`text`, `data`, or a custom transformer). A `speaker` key remains ordinary metadata on custom entries.
- Speaker declarations support `[Display Name]`, `[alias: Display Name]`, `[: Display Name]`, and empty display names (`[]`, `[:]`, `[alias:]`). Aliases are trimmed and used verbatim; otherwise the attribute is the lowercased leading word characters of a non-empty display name, or omitted when none exist or the alias is explicitly empty. Empty display names render a self-closing speaker component with no display content and no speaker slot scope; contentful speakers receive the configured speaker scope name via `v-slot`. The speaker component's generated attribute comes before any speaker attributes from `speaker` frontmatter, with `v-slot` last. That frontmatter must be a mapping of dot-prefixed attribute keys, cannot use the configured `speakerAttributeName`, and requires a speaker declaration.
- Every non-empty body is wrapped in `<template #default="$message">`, using the configured message scope name. Entries without a body omit the default template slot.
- Literal values are serialized to JavaScript literals and bound as `:name="value"`. Dynamic values must be strings. Event values must be strings or arrays of strings. A string handler is emitted inline unless it contains `await`; array handlers always become an IIFE statement block with `;`-terminated items. Handlers containing `await` become async IIFEs that call the configured async handler with `{ error }` on rejection. An empty array omits the attribute.
- `context` describes the parsed entry before transforms: `source` is the entry's own text (with leading tabs, entry indentation, and surrounding blank lines removed), `frontmatter` is the entry's own parsed frontmatter (not merged with defaults), `type` is the resolved type, `speaker` is the parsed display name and `body` is the parsed body, and `index` is the zero-based position across non-discarded entries.
- Empty entries (for example between consecutive `===` lines) are skipped and do not consume an index. Entries with `type: ignore`, `type: note`, or `type: comment` are discarded without consuming an index and without reserving an ID.
- IDs must be unique across all messages and custom entries; duplicate explicit or generated IDs are rejected.
- `messageScopeName`, `speakerScopeName`, and `asyncHandlerName` must be valid JavaScript identifiers; invalid values fail upfront before parsing entries with `VDS: "<option>" must be a valid JavaScript identifier`.
- Invalid input throws an `Error` whose message starts with `VDS: entry <index>:`: invalid YAML, frontmatter that is not a mapping, an opening `---` without a closing `---`, non-string dynamic values, event values that are neither strings nor arrays of strings, invalid or conflicting speaker frontmatter, invalid attribute names, invalid or conflicting types, non-object `data` content, missing `transformCustom`, duplicate IDs, a non-string `id`, a metadata key named `content`, and literal values other than primitives, arrays, and plain objects.
- Directives such as `v-if` cannot be set on the root component through frontmatter keys; use body markup instead.

Complete example:

```js
import { compile } from "@tkesgar/vds";

const output = compile(source, {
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
{
  entries: [
    {
      id: "entry-1",
      chapter: "introduction",
      content: `<dialogue-message :speed="60" @complete="dialogue.next">
  <template #speaker>
    <dialogue-character speaker="sofia" v-slot="$speaker">Sofia</dialogue-character>
  </template>
  <template #default="$message">
Hello, {{ player.name }}!

<vds-pause :duration="500" />

I've been waiting for you.
  </template>
</dialogue-message>`,
    },
  ],
  customEntries: {},
}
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
import output from "./dialogue.vds";
```

The plugin accepts the same options as `compile()`. Imports with a `?raw` or `?url` query are left to Vite's asset handling. For TypeScript, declare the module:

```ts
declare module "*.vds" {
  const output: import("@tkesgar/vds").VDSCompilerOutput;
  export default output;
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
