<script setup lang="ts">
import { Box, onBeforeUnmount, onKeyDown, onMounted } from "vue-termui";
import { lockDialogue, unlockDialogue } from "../runtime/dialogue";
import { provideChoices } from "./choiceContext";

const choices = provideChoices();

onMounted(lockDialogue);
onBeforeUnmount(unlockDialogue);

onKeyDown((key) => {
  if (key.eventType === "repeat") return;

  if (key.name === "up") {
    choices.move(-1);
    key.preventDefault();
  } else if (key.name === "down") {
    choices.move(1);
    key.preventDefault();
  } else if (key.name === "return") {
    choices.selectCurrent();
    key.preventDefault();
  } else if (/^[1-9]$/.test(key.name)) {
    choices.selectAt(Number(key.name));
    key.preventDefault();
  }
});
</script>

<template>
  <Box flexDirection="column">
    <slot />
  </Box>
</template>
