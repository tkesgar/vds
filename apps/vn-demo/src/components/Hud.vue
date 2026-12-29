<script setup lang="ts">
import { computed } from "vue";
import { stateState } from "../runtime/state";

const emit = defineEmits<{ restart: [] }>();

const endings = computed(() => [
  { id: "ganska", label: "Ganska", seen: stateState.endings.ganska },
  { id: "finna", label: "Finna", seen: stateState.endings.finna },
]);
</script>

<template>
  <header class="hud">
    <div class="hud__endings">
      <span class="hud__title">Endings</span>
      <span
        v-for="ending in endings"
        :key="ending.id"
        class="hud__badge"
        :class="{ 'hud__badge--seen': ending.seen }"
      >
        {{ ending.label }}
      </span>
    </div>
    <button type="button" class="hud__button" @click.stop="emit('restart')">Restart</button>
  </header>
</template>
