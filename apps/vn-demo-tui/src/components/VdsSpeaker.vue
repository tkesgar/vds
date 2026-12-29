<script setup lang="ts">
import { computed, Text, useSlots } from "vue-termui";
import { collectText } from "./slotText";

defineProps<{ speaker?: string }>();

const slots = useSlots();
const name = computed(() => collectText(slots.default?.()).trim());
</script>

<template>
  <Text bold fg="#ffd166">{{ name }}</Text>
</template>
