<script setup lang="ts">
import { compile } from "@tkesgar/vds";
import { computed } from "vue";
import dialogueSource from "./dialogue.vds?raw";
import CompiledMessage from "./components/CompiledMessage.vue";
import { dialogue, player } from "./dialogue-state";

const { entries } = compile(dialogueSource, {
  transformBody: (body) => body.replaceAll("[pause]", '<vds-pause :duration="500" />'),
});

const currentIndex = computed(() => Math.min(dialogue.index, entries.length - 1));
const current = computed(() => entries[currentIndex.value]);
const atEnd = computed(() => dialogue.index >= entries.length - 1);
</script>

<template>
  <main class="demo">
    <header class="demo__header">
      <div>
        <h1>VDS demo</h1>
        <p>Entry {{ currentIndex + 1 }} of {{ entries.length }}</p>
      </div>
      <label>
        <input v-model="player.hasMetSofia" type="checkbox" />
        hasMetSofia
      </label>
    </header>

    <CompiledMessage v-if="current" :key="current.id" :template="current.content" />

    <footer class="demo__actions">
      <button v-if="!atEnd" type="button" @click="dialogue.next()">Next</button>
      <button v-else type="button" @click="dialogue.restart()">Restart</button>
    </footer>

    <details v-if="current" class="demo__output">
      <summary>Compiled entry</summary>
      <pre>{{ current }}</pre>
    </details>
  </main>
</template>
