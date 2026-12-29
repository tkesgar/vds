<script setup lang="ts">
import { computed } from "vue";
import { resolveImage } from "../runtime/images";
import { focusedIds, spritesState, type SpritePosition } from "../runtime/sprites";

const POSITION_LEFT: Record<SpritePosition, string> = {
  left: "22%",
  center: "50%",
  right: "78%",
};

const visible = computed(() => {
  const focused = focusedIds.value;
  return Object.values(spritesState).map((sprite) => ({
    id: sprite.id,
    src: resolveImage(`${sprite.id}-${sprite.variant}`) ?? "",
    left: POSITION_LEFT[sprite.position],
    moveDuration: sprite.moveDuration,
    dimmed: focused !== null && !focused.includes(sprite.id),
  }));
});
</script>

<template>
  <TransitionGroup name="sprite" tag="div" class="stage__sprites">
    <div
      v-for="sprite in visible"
      :key="sprite.id"
      class="sprite"
      :class="{ 'sprite--dimmed': sprite.dimmed }"
      :data-sprite-id="sprite.id"
      :style="{
        left: sprite.left,
        '--move-duration': `${sprite.moveDuration}ms`,
      }"
    >
      <img class="sprite__image" :src="sprite.src" :alt="sprite.id" />
    </div>
  </TransitionGroup>
</template>
