import { reactive, ref } from "vue-termui";
import { isKnownImage } from "./catalog";

export type SpritePosition = "left" | "center" | "right";

export interface Sprite {
  id: string;
  position: SpritePosition;
  variant: string;
}

export interface SpriteManager {
  show(id: string, position: SpritePosition, variant: string): void;
  hide(id: string): void;
  clear(): void;
  move(id: string, position: SpritePosition, duration?: number): Promise<void>;
  setVariant(id: string, variant: string): void;
  animate(id: string, name: string): Promise<void>;
  focus(...ids: string[]): void;
  focusAll(): void;
}

export const spritesState = reactive<Record<string, Sprite>>({});

/** Visible sprite ids that are emphasized, or null when all are emphasized. */
export const focusedIds = ref<string[] | null>(null);

function setVariantOn(sprite: Sprite, variant: string): void {
  if (!isKnownImage(`${sprite.id}-${variant}`)) {
    console.warn(`[vn-demo-tui] Unknown variant "${variant}" for sprite "${sprite.id}"`);
    return;
  }
  sprite.variant = variant;
}

export const sprites: SpriteManager = {
  show(id, position, variant) {
    if (!isKnownImage(`${id}-${variant}`)) {
      console.warn(`[vn-demo-tui] Unknown sprite "${id}" with variant "${variant}"`);
      return;
    }
    const existing = spritesState[id];
    if (existing) {
      existing.position = position;
      existing.variant = variant;
      return;
    }
    spritesState[id] = { id, position, variant };
  },

  hide(id) {
    delete spritesState[id];
  },

  clear() {
    for (const id of Object.keys(spritesState)) delete spritesState[id];
    focusedIds.value = null;
  },

  // The terminal layout has no slide transition, so the move applies at once
  // while keeping the asynchronous API the script expects.
  move(id, position, _duration) {
    const sprite = spritesState[id];
    if (!sprite) {
      console.warn(`[vn-demo-tui] Cannot move hidden sprite "${id}"`);
      return Promise.resolve();
    }
    sprite.position = position;
    return Promise.resolve();
  },

  setVariant(id, variant) {
    const sprite = spritesState[id];
    if (!sprite) {
      console.warn(`[vn-demo-tui] Cannot change variant of hidden sprite "${id}"`);
      return;
    }
    setVariantOn(sprite, variant);
  },

  // The terminal layout has no animation; accept the call so shared scripts run.
  animate(_id, _name) {
    return Promise.resolve();
  },

  focus(...ids) {
    focusedIds.value = ids;
  },

  focusAll() {
    focusedIds.value = null;
  },
};
