<script setup lang="ts">
const emit = defineEmits<{ select: [] }>();
</script>

<template>
  <button type="button" class="vds-choice" @click.stop="emit('select')">
    <slot />
  </button>
</template>
