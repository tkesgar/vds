// vue-termui renders text only, so the TUI keeps an explicit catalog of the
// image names the script may reference instead of globbing PNG assets. The
// lookup mirrors the web demo's resolveImage so the same sprites, backgrounds,
// and unknown-name warnings behave identically.
const SPRITE_VARIANTS: Record<string, string[]> = {
  morfo: ["neutral", "surprised", "worried", "embarrassed", "happy", "confident"],
  ganska: ["happy", "angry", "smug", "curious"],
  finna: ["smug", "happy", "angry", "curious"],
};

const BACKGROUNDS = [
  "bg-tavern",
  "bg-family-home",
  "bg-dragon-flight",
  "cg-ending-ganska",
  "cg-ending-finna",
  "cg-ending-both",
];

const SPEAKERS = ["ganska", "finna", "morfo"];

const IMAGE_NAMES = new Set<string>([
  ...Object.entries(SPRITE_VARIANTS).flatMap(([id, variants]) =>
    variants.map((variant) => `${id}-${variant}`),
  ),
  ...BACKGROUNDS,
  ...SPEAKERS.map((name) => `speaker-${name}`),
]);

const SPRITE_COLORS: Record<string, string> = {
  morfo: "#7dd3fc",
  ganska: "#f9a8d4",
  finna: "#c4b5fd",
};

/**
 * Resolves an asset name the same way as the web demo: sprite names such as
 * `morfo-neutral` match directly, while background names such as `tavern`
 * fall back to the `bg-tavern` entry.
 */
export function isKnownImage(name: string): boolean {
  return IMAGE_NAMES.has(name) || IMAGE_NAMES.has(`bg-${name}`);
}

export function spriteColor(id: string): string {
  return SPRITE_COLORS[id] ?? "#f4f4f8";
}
