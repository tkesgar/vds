<script setup lang="ts">
defineProps<{
  speed?: number;
  variant?: string;
  disabled?: boolean;
}>();

defineEmits<{ complete: [] }>();
</script>

<template>
  <article
    class="vds-message"
    :class="[`vds-message--${variant ?? 'neutral'}`, { 'vds-message--disabled': disabled }]"
    :data-speed="speed"
    @click="$emit('complete')"
  >
    <div class="vds-message__speaker">
      <slot name="speaker" />
    </div>
    <div class="vds-message__body">
      <slot />
    </div>
  </article>
</template>
