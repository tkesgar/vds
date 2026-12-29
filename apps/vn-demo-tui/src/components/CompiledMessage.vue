<script setup lang="ts">
import { computed, defineComponent, type Component } from "vue-termui";

const props = defineProps<{ template: string }>();

const compiled = computed<Component>(() => defineComponent({ template: props.template }));
</script>

<template>
  <component :is="compiled" />
</template>
