<script setup lang="ts">
import { computed } from "vue";
import { restart } from "../runtime/dialogue";
import { resetEndings, stateState } from "../runtime/state";

const endings = computed(() => [
  { id: "ganska", label: "A caring family", seen: stateState.endings.ganska },
  { id: "finna", label: "A thrilling adventure", seen: stateState.endings.finna },
]);
</script>

<template>
  <section class="ending" @click.stop>
    <div class="ending__card">
      <p class="ending__eyebrow">The End</p>
      <h2 class="ending__title">Endings discovered</h2>
      <ul class="ending__list">
        <li
          v-for="ending in endings"
          :key="ending.id"
          class="ending__item"
          :class="{ 'ending__item--seen': ending.seen }"
        >
          <span class="ending__mark" aria-hidden="true">{{ ending.seen ? "✓" : "?" }}</span>
          {{ ending.label }}
        </li>
      </ul>
      <div class="ending__actions">
        <button type="button" class="ending__button" @click="restart()">Play again</button>
        <button type="button" class="ending__button ending__button--ghost" @click="resetEndings()">
          Reset endings
        </button>
      </div>
    </div>
  </section>
</template>
