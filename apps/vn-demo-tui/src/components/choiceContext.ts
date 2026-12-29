import { computed, inject, provide, ref, type ComputedRef, type InjectionKey } from "vue-termui";

export interface ChoiceContext {
  /** Id of the currently highlighted choice, if any. */
  selectedId: ComputedRef<number | undefined>;
  /** Registers a choice in mount order and returns its id and cleanup. */
  register(select: () => void): { id: number; unregister: () => void };
  /** 1-based position of a choice in the list, or undefined. */
  positionOf(id: number): number | undefined;
  move(delta: number): void;
  selectCurrent(): void;
  selectAt(position: number): void;
}

const choiceContextKey: InjectionKey<ChoiceContext> = Symbol("vds-choices");

export function provideChoices(): ChoiceContext {
  const items = ref<{ id: number; select: () => void }[]>([]);
  const selected = ref(0);
  let nextId = 0;

  const selectedId = computed(() => items.value[selected.value]?.id);

  function clampSelection(): void {
    if (selected.value >= items.value.length) {
      selected.value = Math.max(0, items.value.length - 1);
    }
  }

  const context: ChoiceContext = {
    selectedId,

    register(select) {
      const id = nextId++;
      items.value.push({ id, select });
      return {
        id,
        unregister() {
          items.value = items.value.filter((item) => item.id !== id);
          clampSelection();
        },
      };
    },

    positionOf(id) {
      const index = items.value.findIndex((item) => item.id === id);
      return index === -1 ? undefined : index + 1;
    },

    move(delta) {
      const count = items.value.length;
      if (count === 0) return;
      selected.value = (selected.value + delta + count) % count;
    },

    selectCurrent() {
      const id = selectedId.value;
      if (id === undefined) return;
      items.value.find((item) => item.id === id)?.select();
    },

    selectAt(position) {
      items.value[position - 1]?.select();
    },
  };

  provide(choiceContextKey, context);
  return context;
}

export function useChoices(): ChoiceContext | undefined {
  return inject(choiceContextKey, undefined);
}
