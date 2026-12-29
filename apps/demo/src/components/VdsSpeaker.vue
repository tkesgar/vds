<script setup lang="ts">
defineProps<{ speaker?: string }>();
</script>

<template>
  <span class="vds-speaker"><slot /></span>
</template>
