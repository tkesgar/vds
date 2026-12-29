<script setup lang="ts">
import { computed } from "vue";
import { resolveImage } from "../runtime/images";

const props = defineProps<{ speaker?: string }>();
const portrait = computed(() =>
  props.speaker ? resolveImage(`speaker-${props.speaker}`) : undefined,
);
</script>

<template>
  <span class="vds-speaker">
    <img v-if="portrait" class="vds-speaker__portrait" :src="portrait" alt="" aria-hidden="true" />
    <span class="vds-speaker__name"><slot /></span>
  </span>
</template>
