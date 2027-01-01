<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useSlots } from "vue";
import { advance, lockDialogue, registerDismisser, unlockDialogue } from "../runtime/dialogue";

const props = defineProps<{ manual?: boolean }>();
const emit = defineEmits<{ enter: []; leave: [] }>();

const slots = useSlots();
const hasContent = computed(() => Boolean(slots.default || slots.speaker));

let unregister: (() => void) | undefined;

function leave(): void {
  unlockDialogue();
  advance();
}

onMounted(() => {
  emit("enter");
  if (props.manual) lockDialogue();
  unregister = registerDismisser(() => emit("leave"));
});

onBeforeUnmount(() => {
  unregister?.();
});
</script>

<template>
  <article v-if="hasContent" class="vds-message">
    <div v-if="$slots.speaker" class="vds-message__speaker">
      <slot name="speaker" />
    </div>
    <div class="vds-message__body">
      <slot :leave="leave" />
    </div>
  </article>
</template>
