<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from "vue";
import CompiledMessage from "./components/CompiledMessage.vue";
import EndingOverlay from "./components/EndingOverlay.vue";
import Hud from "./components/Hud.vue";
import SpriteLayer from "./components/SpriteLayer.vue";
import { advance, dialogueState, entries, restart } from "./runtime/dialogue";
import { resolveImage } from "./runtime/images";
import { sceneState } from "./runtime/scene";

const current = computed(() => entries[dialogueState.index]);
const backgroundUrl = computed(() =>
  sceneState.background ? resolveImage(sceneState.background) : undefined,
);

function onKeydown(event: KeyboardEvent) {
  if (event.repeat || (event.key !== " " && event.key !== "Enter")) return;
  const target = event.target;
  if (target instanceof HTMLElement && target.closest("button, input, textarea, select, a")) {
    return;
  }
  event.preventDefault();
  advance();
}

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown));
</script>

<template>
  <main class="vn">
    <div class="stage" @click="advance()">
      <Transition name="fade">
        <img
          v-if="backgroundUrl"
          :key="backgroundUrl"
          class="stage__bg"
          :src="backgroundUrl"
          alt=""
        />
      </Transition>
      <SpriteLayer />
      <CompiledMessage
        v-if="current && !dialogueState.ended"
        :key="current.id"
        :template="current.content"
      />
      <Hud v-if="!dialogueState.ended" @restart="restart()" />
      <EndingOverlay v-if="dialogueState.ended" />
    </div>
  </main>
</template>
