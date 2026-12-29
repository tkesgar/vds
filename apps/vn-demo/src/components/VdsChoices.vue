<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";
import { lockDialogue, unlockDialogue } from "../runtime/dialogue";

onMounted(lockDialogue);
onBeforeUnmount(unlockDialogue);
</script>

<template>
  <div class="vds-choices" role="group" aria-label="Choices" @click.stop>
    <slot />
  </div>
</template>
