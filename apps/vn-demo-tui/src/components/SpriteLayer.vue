<script setup lang="ts">
import { Box, Text, computed } from "vue-termui";
import { spriteColor } from "../runtime/catalog";
import { focusedIds, spritesState, type SpritePosition } from "../runtime/sprites";

const POSITIONS: SpritePosition[] = ["left", "center", "right"];

const columns = computed(() =>
  POSITIONS.map((position) => ({
    position,
    sprites: Object.values(spritesState).filter((sprite) => sprite.position === position),
  })),
);

function isDimmed(id: string): boolean {
  const focused = focusedIds.value;
  return focused !== null && !focused.includes(id);
}

function title(id: string): string {
  return id.charAt(0).toUpperCase() + id.slice(1);
}
</script>

<template>
  <Box
    :flexGrow="1"
    :flexShrink="1"
    flexDirection="row"
    alignItems="flex-end"
    overflow="hidden"
    :paddingX="2"
  >
    <Box
      v-for="column in columns"
      :key="column.position"
      :flexGrow="1"
      :flexBasis="0"
      flexDirection="column"
      alignItems="center"
      justifyContent="flex-end"
    >
      <Box
        v-for="sprite in column.sprites"
        :key="sprite.id"
        flexDirection="column"
        alignItems="center"
        :opacity="isDimmed(sprite.id) ? 0.4 : 1"
      >
        <Text bold :fg="spriteColor(sprite.id)">{{ title(sprite.id) }}</Text>
        <Text :fg="spriteColor(sprite.id)">({{ sprite.variant }})</Text>
      </Box>
    </Box>
  </Box>
</template>
