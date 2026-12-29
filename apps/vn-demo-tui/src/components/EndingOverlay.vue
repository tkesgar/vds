<script setup lang="ts">
import { Box, Text, computed } from "vue-termui";
import { stateState } from "../runtime/state";

const endings = computed(() => [
  { id: "ganska", label: "A caring family", seen: stateState.endings.ganska },
  { id: "finna", label: "A thrilling adventure", seen: stateState.endings.finna },
]);
</script>

<template>
  <Box :flexGrow="1" justifyContent="center" alignItems="center" flexDirection="column">
    <Box
      border
      borderStyle="rounded"
      borderColor="#ffd166"
      flexDirection="column"
      alignItems="center"
      :paddingX="4"
      :paddingY="1"
      :gap="1"
    >
      <Text bold fg="#ffd166">THE END</Text>
      <Text bold>Endings discovered</Text>
      <Box flexDirection="column">
        <Text
          v-for="ending in endings"
          :key="ending.id"
          :fg="ending.seen ? '#ffd166' : '#64748b'"
          :dim="!ending.seen"
        >
          {{ ending.seen ? "✓" : "?" }} {{ ending.label }}
        </Text>
      </Box>
      <Box flexDirection="row" :gap="2">
        <Text bold fg="#1a1405" bg="#ffd166"> Play again </Text>
        <Text fg="#94a3b8" underline> Reset endings </Text>
      </Box>
    </Box>
  </Box>
</template>
