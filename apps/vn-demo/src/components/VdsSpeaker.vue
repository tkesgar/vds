<script setup lang="ts">
import { computed, useSlots } from "vue";
import { resolveImage } from "../runtime/images";

const slots = useSlots();

function collectText(nodes: unknown): string {
  if (typeof nodes === "string" || typeof nodes === "number") return String(nodes);
  if (Array.isArray(nodes)) return nodes.map(collectText).join("");
  if (nodes && typeof nodes === "object" && "children" in nodes) {
    return collectText((nodes as { children?: unknown }).children);
  }
  return "";
}

const name = computed(() => collectText(slots.default?.()).trim());
const portrait = computed(() => {
  if (!name.value) return undefined;
  return resolveImage(`speaker-${name.value.toLowerCase()}`);
});
</script>

<template>
  <span class="vds-speaker">
    <img v-if="portrait" class="vds-speaker__portrait" :src="portrait" alt="" aria-hidden="true" />
    <span class="vds-speaker__name"><slot /></span>
  </span>
</template>
