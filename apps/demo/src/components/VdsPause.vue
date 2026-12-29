<script setup lang="ts">
defineProps<{ duration?: number }>();
</script>

<template>
  <span class="vds-pause" :data-duration="duration">…</span>
</template>
