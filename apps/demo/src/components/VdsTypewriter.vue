<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";

const props = defineProps<{ text: string }>();

const shown = ref("");
let timer: ReturnType<typeof setInterval> | undefined;

function start() {
  clearInterval(timer);
  shown.value = "";
  let length = 0;
  timer = setInterval(() => {
    length += 1;
    shown.value = props.text.slice(0, length);
    if (length >= props.text.length) clearInterval(timer);
  }, 35);
}

watch(() => props.text, start, { immediate: true });
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <span class="vds-typewriter">{{ shown }}</span>
</template>
