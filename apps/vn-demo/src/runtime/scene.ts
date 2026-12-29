import { reactive } from "vue";
import { resolveImage } from "./images";

export interface SceneManager {
  /** Changes the background or full-screen CG. Unknown names are ignored with a warning. */
  setBackground(name: string): void;
}

export const sceneState = reactive<{ background: string | undefined }>({ background: undefined });

export const scene: SceneManager = {
  setBackground(name) {
    if (!resolveImage(name)) {
      console.warn(`[vn-demo] Unknown background "${name}"`);
      return;
    }
    sceneState.background = name;
  },
};
