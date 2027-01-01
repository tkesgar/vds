<script setup lang="ts">
import { computed, Text, useSlots } from "vue-termui";
import { spritesState } from "../runtime/sprites";
import { collectText } from "./slotText";

const SPEAKER_NAMES: Record<string, string> = {
  finna: "Finna",
  ganska: "Ganska Olofsdotter",
  morfo: "Morfo",
};

const props = defineProps<{ speaker?: string }>();

const slots = useSlots();
const status = computed(() => (props.speaker ? spritesState[props.speaker]?.variant : undefined));
const name = computed(() => {
  const content = collectText(slots.default?.({ status: status.value })).trim();
  return content || (props.speaker ? (SPEAKER_NAMES[props.speaker] ?? "") : "");
});
</script>

<template>
  <Text bold fg="#ffd166">{{ name }}</Text>
</template>
