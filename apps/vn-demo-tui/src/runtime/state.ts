import { reactive } from "vue-termui";

export interface StateManager {
  getValue<T = unknown>(path: string): T | undefined;
  setValue(path: string, value: unknown): void;
}

export interface VNState {
  endings: {
    ganska: boolean;
    finna: boolean;
  };
}

// Endings live for the process lifetime only; the TUI demo keeps state in memory.
export const stateState = reactive<VNState>({
  endings: { ganska: false, finna: false },
});

function resolveParent(path: string): { parent: Record<string, unknown>; key: string } | undefined {
  const keys = path.split(".");
  const key = keys.pop();
  if (!key) return undefined;
  let current: unknown = stateState;
  for (const part of keys) {
    if (typeof current !== "object" || current === null) return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  if (typeof current !== "object" || current === null) return undefined;
  return { parent: current as Record<string, unknown>, key };
}

export const state: StateManager = {
  getValue<T = unknown>(path: string): T | undefined {
    const resolved = resolveParent(path);
    return resolved ? (resolved.parent[resolved.key] as T | undefined) : undefined;
  },

  setValue(path, value) {
    const resolved = resolveParent(path);
    if (!resolved) {
      console.warn(`[vn-demo-tui] Unknown state path "${path}"`);
      return;
    }
    resolved.parent[resolved.key] = value;
  },
};

export function resetEndings(): void {
  state.setValue("endings.ganska", false);
  state.setValue("endings.finna", false);
}
