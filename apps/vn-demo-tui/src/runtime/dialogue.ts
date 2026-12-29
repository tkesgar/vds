import type { VDSCompilerEntry } from "@tkesgar/vds";
import { reactive } from "vue-termui";
import compiledOutput from "../assets/vn-script.vds";
import { sprites } from "./sprites";

export const entries: VDSCompilerEntry[] = compiledOutput.entries;

interface DialogueSession {
  index: number;
  ended: boolean;
  locked: boolean;
}

export const dialogueState = reactive<DialogueSession>({
  index: 0,
  ended: false,
  locked: false,
});

export interface DialogueController {
  jump(label: string): void;
  end(): void;
}

// The active message registers how to run its `@leave` handler so the
// controller can dismiss it before moving on.
let dismisser: (() => void) | undefined;

export function registerDismisser(dismiss: () => void): () => void {
  dismisser = dismiss;
  return () => {
    if (dismisser === dismiss) dismisser = undefined;
  };
}

export const dialogue: DialogueController = {
  jump(label) {
    const target = entries.findIndex((entry) => entry.label === label);
    if (target === -1) throw new Error(`[vn-demo-tui] Unknown dialogue label "${label}"`);
    dialogueState.index = target;
    dialogueState.locked = false;
  },

  end() {
    dialogueState.ended = true;
  },
};

/**
 * Dismisses the current entry and moves to the next one. The leave handler
 * runs first so it can navigate elsewhere or end the dialogue; if it did,
 * sequential progression stops here instead of falling through.
 */
export function advance(): void {
  if (dialogueState.locked || dialogueState.ended) return;

  const before = dialogueState.index;
  dismisser?.();
  if (dialogueState.ended || dialogueState.index !== before) return;

  if (dialogueState.index < entries.length - 1) {
    dialogueState.index += 1;
  } else {
    dialogueState.ended = true;
  }
}

export function lockDialogue(): void {
  dialogueState.locked = true;
}

export function unlockDialogue(): void {
  dialogueState.locked = false;
}

export function restart(): void {
  dialogueState.index = 0;
  dialogueState.ended = false;
  dialogueState.locked = false;
  sprites.clear();
}
