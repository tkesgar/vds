import { reactive, watch } from "vue";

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

const STORAGE_KEY = "vds-vn-demo:state";

const initialState: VNState = {
  endings: { ganska: false, finna: false },
};

function loadState(): VNState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(initialState);
    const stored = JSON.parse(raw) as Partial<VNState>;
    return {
      endings: {
        ganska: stored.endings?.ganska ?? false,
        finna: stored.endings?.finna ?? false,
      },
    };
  } catch {
    return structuredClone(initialState);
  }
}

export const stateState = reactive<VNState>(loadState());

// Persist every write so ending flags survive reloads and playthroughs.
watch(
  stateState,
  (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // Storage may be unavailable (private mode, quota); the demo still works in memory.
    }
  },
  { deep: true },
);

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
      console.warn(`[vn-demo] Unknown state path "${path}"`);
      return;
    }
    resolved.parent[resolved.key] = value;
  },
};

export function resetEndings(): void {
  state.setValue("endings.ganska", false);
  state.setValue("endings.finna", false);
}
