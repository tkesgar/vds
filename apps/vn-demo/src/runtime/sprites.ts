import { nextTick, reactive, ref } from "vue";
import { playAnimation } from "./animations";
import { resolveImage } from "./images";

export type SpritePosition = "left" | "center" | "right";

export interface Sprite {
  id: string;
  position: SpritePosition;
  variant: string;
  /** Milliseconds the sprite takes to slide to a new position. */
  moveDuration: number;
}

export interface SpriteManager {
  show(id: string, position: SpritePosition, variant: string): void;
  hide(id: string): void;
  clear(): void;
  move(id: string, position: SpritePosition, duration?: number): Promise<void>;
  setVariant(id: string, variant: string): void;
  animate(id: string, name: string): void;
  focus(...ids: string[]): void;
  focusAll(): void;
}

export const spritesState = reactive<Record<string, Sprite>>({});

/** Visible sprite ids that are emphasized, or null when all are emphasized. */
export const focusedIds = ref<string[] | null>(null);

function setVariantOn(sprite: Sprite, variant: string): void {
  if (!resolveImage(`${sprite.id}-${variant}`)) {
    console.warn(`[vn-demo] Unknown variant "${variant}" for sprite "${sprite.id}"`);
    return;
  }
  sprite.variant = variant;
}

export const sprites: SpriteManager = {
  show(id, position, variant) {
    if (!resolveImage(`${id}-${variant}`)) {
      console.warn(`[vn-demo] Unknown sprite "${id}" with variant "${variant}"`);
      return;
    }
    const existing = spritesState[id];
    if (existing) {
      existing.position = position;
      existing.variant = variant;
      return;
    }
    spritesState[id] = { id, position, variant, moveDuration: 400 };
  },

  hide(id) {
    delete spritesState[id];
  },

  clear() {
    for (const id of Object.keys(spritesState)) delete spritesState[id];
    focusedIds.value = null;
  },

  move(id, position, duration = 400) {
    const sprite = spritesState[id];
    if (!sprite) {
      console.warn(`[vn-demo] Cannot move hidden sprite "${id}"`);
      return Promise.resolve();
    }
    sprite.moveDuration = duration;
    sprite.position = position;
    return new Promise((resolve) => setTimeout(resolve, duration));
  },

  setVariant(id, variant) {
    const sprite = spritesState[id];
    if (!sprite) {
      console.warn(`[vn-demo] Cannot change variant of hidden sprite "${id}"`);
      return;
    }
    setVariantOn(sprite, variant);
  },

  animate(id, name) {
    if (!spritesState[id]) {
      console.warn(`[vn-demo] Cannot animate hidden sprite "${id}"`);
      return;
    }
    void nextTick(() => {
      const element = document.querySelector<HTMLElement>(
        `.sprite[data-sprite-id="${id}"] .sprite__image`,
      );
      if (!element) {
        console.warn(`[vn-demo] Cannot find element for sprite "${id}"`);
        return;
      }
      playAnimation(element, name);
    });
  },

  focus(...ids) {
    focusedIds.value = ids;
  },

  focusAll() {
    focusedIds.value = null;
  },
};
