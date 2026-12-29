<script setup lang="ts">
import { Text, computed, onBeforeUnmount, useSlots } from "vue-termui";
import { useChoices } from "./choiceContext";
import { collectText } from "./slotText";

const emit = defineEmits<{ select: [] }>();

const slots = useSlots();
const choices = useChoices();
const registration = choices?.register(() => emit("select"));
const id = registration?.id;

const selected = computed(() => id !== undefined && choices?.selectedId.value === id);

const label = computed(() => {
  const position = id === undefined ? undefined : choices?.positionOf(id);
  const text = collectText(slots.default?.()).trim();
  const prefix = position === undefined ? "" : `${position}. `;
  return `${selected.value ? "❯" : " "} ${prefix}${text}`;
});

onBeforeUnmount(() => registration?.unregister());
</script>

<template>
  <Text
    :fg="selected ? '#1a1405' : '#f4f4f8'"
    :bg="selected ? '#ffd166' : undefined"
    :bold="selected"
  >
    {{ label }}
  </Text>
</template>
