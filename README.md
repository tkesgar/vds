# VDS

Monorepo for Vue-based Dialogue Script (VDS).

- [`packages/vds`](packages/vds) — the `@tkesgar/vds` compiler. See [its README](packages/vds/README.md) for the specification and API reference.
- [`apps/demo`](apps/demo) — a Vite + Vue demo application that compiles and renders a sample dialogue.
- [`apps/vn-demo`](apps/vn-demo) — a visual novel demo with backgrounds, sprites, choices, and persistent endings.
- [`apps/vn-demo-tui`](apps/vn-demo-tui) — the same visual novel script rehosted as a terminal UI with vue-termui.

## Development

Requires [Bun](https://bun.sh).

```sh
bun install
bun run build        # build the library into packages/vds/dist
bun run test         # run the compiler tests
bun run dev          # start the demo app
bun run dev:vn       # start the visual novel demo app
bun run dev:vn-tui   # start the terminal visual novel demo (Node.js ≥ 26.3)
bun run lint         # lint the repository
bun run format       # format the repository
bun run format:check # verify formatting
```
