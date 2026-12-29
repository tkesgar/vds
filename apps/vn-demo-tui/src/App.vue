<script setup lang="ts">
import { Box, Text, computed, nextTick, onKeyDown, useExit } from "vue-termui";
import CompiledMessage from "./components/CompiledMessage.vue";
import EndingOverlay from "./components/EndingOverlay.vue";
import Hud from "./components/Hud.vue";
import SpriteLayer from "./components/SpriteLayer.vue";
import { advance, dialogueState, entries, restart } from "./runtime/dialogue";
import { sceneState } from "./runtime/scene";
import { resetEndings } from "./runtime/state";

const current = computed(() => entries[dialogueState.index]);
const stageTitle = computed(() =>
  sceneState.background ? ` ${sceneState.background} ` : undefined,
);
const hint = computed(() => {
  if (dialogueState.ended) return "space play again · x reset endings · q quit";
  if (dialogueState.locked) return "↑/↓ move · return choose · 1–3 select · q quit";
  return "space/return advance · r restart · q quit";
});

const exit = useExit();

// Key events can arrive back-to-back in one input chunk. Vue mounts entry
// components on the next tick, so let one action flush before the next key can
// skip an entry's @enter hooks.
let pendingTick = false;

function runAfterRender(action: () => void): void {
  if (pendingTick) return;
  pendingTick = true;
  action();
  void nextTick(() => {
    pendingTick = false;
  });
}

onKeyDown((key) => {
  if (key.eventType === "repeat") return;

  if (key.name === "q") {
    exit();
    return;
  }

  if (dialogueState.ended) {
    if (key.name === "space" || key.name === "return") {
      runAfterRender(restart);
      key.preventDefault();
    } else if (key.name === "x") {
      resetEndings();
      key.preventDefault();
    }
    return;
  }

  if (key.name === "r") {
    runAfterRender(restart);
    key.preventDefault();
    return;
  }

  if (key.name === "space" || key.name === "return") {
    runAfterRender(advance);
    key.preventDefault();
  }
});
</script>

<template>
  <Box
    width="100%"
    height="100%"
    flexDirection="column"
    border
    borderStyle="rounded"
    borderColor="#475569"
    :title="stageTitle"
  >
    <template v-if="!dialogueState.ended">
      <Hud />
      <SpriteLayer />
      <Box :flexShrink="0" :paddingX="2" :paddingBottom="1">
        <CompiledMessage v-if="current" :key="current.id" :template="current.content" />
      </Box>
    </template>
    <EndingOverlay v-else />
    <Box :flexShrink="0" :paddingX="2" :paddingBottom="1">
      <Text dim>{{ hint }}</Text>
    </Box>
  </Box>
</template>
