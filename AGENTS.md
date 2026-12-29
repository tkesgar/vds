# Repository Guide

Bun workspace monorepo for Vue-based Dialogue Script (VDS). The root package is the `@tkesgar/vds` compiler; only the apps under `apps/*` are workspace members.

- Root (`src/`): `@tkesgar/vds` compiler, Vite plugin, tests, and specification (`README.md`).
- `apps/demo`: minimal Vite + Vue demo using `compile()` on a `?raw` `.vds` import.
- `apps/vn-demo`: visual novel demo using the `vds()` Vite plugin.
- `apps/vn-demo-tui`: the same VN script rendered as a keyboard-driven terminal UI with vue-termui.

## Commands

- Install: `bun install`
- Compiler build: `bun run build` (builds the root package into `dist`; apps have their own `bun run build`)
- Compiler tests: `bun run test`
- Single test file/test: `bun run test -- src/index.test.ts -t "frontmatter"`
- Typecheck: `bun run check` for the compiler, or `bun run check` in any app
- Lint/format: `bun run lint`, `bun run format`, `bun run format:check`
- Dev servers: `bun run dev`, `bun run dev:vn`, `bun run dev:vn-tui`

## Compiler notes

- Entrypoints: `src/index.ts` (`compile`, parser, options), `src/vite.ts` (`vds()` plugin), `src/template.ts` (template/attribute rendering), `src/hash.ts` (default IDs). Tests are `src/*.test.ts` (Vitest).
- Root `README.md` is the VDS specification/API reference; update it with syntax or option changes.
- Frontmatter supports fenced (`---`) blocks and implicit fence-less blocks (`implicitFrontmatter`, default `true`). Implicit blocks require at least one attribute key (`.name`, `.:name`, or `.@name`), a `type` key, or a `speaker` key and end at a blank line or non-frontmatter line. A `speaker:` mapping's indented lines continue the block and are recognized even after attribute keys. Blank lines inside `|`/`>` block scalars stay in the value. Keep `Name: prose` lines in the body.
- `compile()` returns `{ entries, customEntries }`. `type` defaults to `message`; `ignore`/`note`/`comment` discard entries; other types (`text/name`, `data/name`, `<transform>/name`, or plain `name`) produce custom entries grouped by name. IDs are unique across both lists and use one shared zero-based index.
- Custom entry metadata (including dot-prefixed keys) is copied verbatim; `content` is reserved. `data/<name>` bodies parse as YAML mappings, and any other `<transform>/<name>` prefix dispatches to `transformCustom[transform](body, context)` (unknown prefixes fail at compile time).
- Speaker lines accept `[Display]`, `[alias: Display]`, and `[: Display]`. Without an alias, the generated attribute is the lowercased leading word characters of the display name (`Sofia Luger` -> `sofia`). Message `speaker` frontmatter maps dot-prefixed attributes onto `vds-speaker` after the identity attribute; plain keys, collisions with `speakerAttributeName`, and use without a speaker declaration are rejected. Custom entries keep `speaker` as ordinary metadata.
- `.vds` files use 4-space indentation in the demos; the compiler strips leading tabs and dedents each entry by the leading spaces of its first non-blank, non-comment line (deeper indentation is preserved). `.editorconfig` sets `indent_size = 4` for `*.vds`.
- Apps import the compiler/plugin from root `src/` (relative `../../src/...`) for dev hot reload, but app type declarations import `@tkesgar/vds` from `dist`. Run `bun run build` after changing exported compiler types.

## Demos and TUI gotchas

- `apps/vn-demo` and `apps/vn-demo-tui` intentionally contain identical copies of `src/assets/vn-script.vds`; update both when changing the script.
- Compiled VDS templates reference global components (`vds-message`, `vds-speaker`, `vds-choices`, `vds-choice`) and runtime helpers (`$scene`, `$sprites`, `$dialogue`, `$state`). Keep those registered in each app's `main.ts`.
- The VN demo defines its anime.js animations as `data/animation` custom entries in the shared VN script and plays them with `$sprites.animate(...)`; the TUI sprite manager implements `animate` as a no-op so the shared script runs in both apps.
- Web demos need Vue's runtime template compiler (`vue` aliased to `vue/dist/vue.esm-bundler.js`).
- vue-termui re-exports `@vue/runtime-core`: import Vue APIs (`ref`, `computed`, lifecycle hooks, `nextTick`, etc.) from `vue-termui`, never directly from `vue`.
- In vue-termui, raw text inside `<Box>` is invisible and `<Text>` cannot nest. `VdsMessage`/`slotText.ts` classify text vs component bodies; speaker and choice text are flattened to strings before rendering in `<Text>`.
- `apps/vn-demo-tui/src/compiler.ts` registers a runtime template compiler for VDS template strings. The TUI has keyboard-only controls and in-memory endings; sprite/background names are validated against the hard-coded catalog in `src/runtime/catalog.ts` (update it when adding script assets).
- `dev:vn-tui` requires Node.js >= 26.3 with `--experimental-ffi`; app scripts already pass the needed flags. vue-termui dev HMR only hot-applies `.vue` edits, so restart after `.vds`/`.ts` changes.
