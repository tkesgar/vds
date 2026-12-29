<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useSlots } from "vue";
import { registerDismisser } from "../runtime/dialogue";

const emit = defineEmits<{ enter: []; leave: [] }>();

const slots = useSlots();
const hasContent = computed(() => Boolean(slots.default || slots.speaker));

let unregister: (() => void) | undefined;

onMounted(() => {
  emit("enter");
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
      <slot />
    </div>
  </article>
</template>
