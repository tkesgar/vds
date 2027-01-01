<script setup lang="ts">
import { computed } from "vue";
import { resolveImage } from "../runtime/images";
import { spritesState } from "../runtime/sprites";

const SPEAKER_NAMES: Record<string, string> = {
  finna: "Finna",
  ganska: "Ganska Olofsdotter",
  morfo: "Morfo",
};

const props = defineProps<{ speaker?: string }>();
const portrait = computed(() =>
  props.speaker ? resolveImage(`speaker-${props.speaker}`) : undefined,
);
const status = computed(() => (props.speaker ? spritesState[props.speaker]?.variant : undefined));
const fallbackName = computed(() => (props.speaker ? (SPEAKER_NAMES[props.speaker] ?? "") : ""));
</script>

<template>
  <span class="vds-speaker">
    <img v-if="portrait" class="vds-speaker__portrait" :src="portrait" alt="" aria-hidden="true" />
    <span class="vds-speaker__name">
      <slot :status="status">{{ fallbackName }}</slot>
    </span>
  </span>
</template>
