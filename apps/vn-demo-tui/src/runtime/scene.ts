import { reactive } from "vue-termui";
import { isKnownImage } from "./catalog";

export interface SceneManager {
  /** Changes the background or full-screen CG. Unknown names are ignored with a warning. */
  setBackground(name: string): void;
}

export const sceneState = reactive<{ background: string | undefined }>({ background: undefined });

export const scene: SceneManager = {
  setBackground(name) {
    if (!isKnownImage(name)) {
      console.warn(`[vn-demo-tui] Unknown background "${name}"`);
      return;
    }
    sceneState.background = name;
  },
};
