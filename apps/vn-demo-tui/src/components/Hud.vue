<script setup lang="ts">
import { Box, Text, computed } from "vue-termui";
import { stateState } from "../runtime/state";

const endings = computed(() => [
  { id: "ganska", label: "Ganska", seen: stateState.endings.ganska },
  { id: "finna", label: "Finna", seen: stateState.endings.finna },
]);
</script>

<template>
  <Box
    flexDirection="row"
    alignItems="center"
    :flexShrink="0"
    :gap="2"
    :paddingX="2"
    :paddingTop="1"
  >
    <Text bold fg="#94a3b8">ENDINGS</Text>
    <Text
      v-for="ending in endings"
      :key="ending.id"
      :fg="ending.seen ? '#ffd166' : '#64748b'"
      :bold="ending.seen"
      :dim="!ending.seen"
    >
      [{{ ending.label }}]
    </Text>
  </Box>
</template>
