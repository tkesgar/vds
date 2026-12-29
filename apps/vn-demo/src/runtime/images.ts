// Every image under assets/images is collected into a name → URL map so the
// script can refer to assets by name (e.g. 'tavern' or 'cg-ending-finna')
// without importing each file. All images are preloaded so swaps never flash
// while the network fetch is in flight.
const modules = import.meta.glob("../assets/images/*.{jpg,jpeg,png,gif,webp}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const images: Record<string, string> = {};
for (const [path, url] of Object.entries(modules)) {
  const name = path
    .split("/")
    .pop()!
    .replace(/\.(?:jpe?g|png|gif|webp)$/i, "");
  images[name] = url;
}

if (typeof Image !== "undefined") {
  for (const url of Object.values(images)) {
    const image = new Image();
    image.src = url;
  }
}

/**
 * Resolves an asset name to its URL. Sprite names such as `morfo-neutral`
 * match directly; background names such as `tavern` fall back to the
 * `bg-tavern` file. Returns undefined for unknown names.
 */
export function resolveImage(name: string): string | undefined {
  return images[name] ?? images[`bg-${name}`];
}
