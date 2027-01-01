<script setup lang="ts">
import {
  Box,
  Comment,
  Text,
  computed,
  defineComponent,
  h,
  isVNode,
  onBeforeUnmount,
  onMounted,
  useSlots,
} from "vue-termui";
import { advance, lockDialogue, registerDismisser, unlockDialogue } from "../runtime/dialogue";
import { collectText, isTextualContent } from "./slotText";

const props = defineProps<{ manual?: boolean }>();
const emit = defineEmits<{ enter: []; leave: [] }>();

const slots = useSlots();
const hasContent = computed(() => Boolean(slots.default || slots.speaker));

let unregister: (() => void) | undefined;

function leave(): void {
  unlockDialogue();
  advance();
}

onMounted(() => {
  emit("enter");
  if (props.manual) lockDialogue();
  unregister = registerDismisser(() => emit("leave"));
});

onBeforeUnmount(() => {
  unregister?.();
});

// VDS message bodies are either plain text (wrapped in one <Text>) or
// components such as <vds-choices> (laid out in a <Box>), never both.
const MessageBody = defineComponent({
  name: "VdsMessageBody",
  setup(_, { slots: bodySlots }) {
    return () => {
      const nodes = (bodySlots.default?.() ?? []).filter(
        (node) => !(isVNode(node) && node.type === Comment),
      );
      if (nodes.length === 0) return null;
      if (isTextualContent(nodes)) {
        return h(Text, null, collectText(nodes).trim());
      }
      return h(Box, { flexDirection: "column" }, { default: () => nodes });
    };
  },
});
</script>

<template>
  <Box
    v-if="hasContent"
    flexDirection="column"
    border
    borderStyle="rounded"
    borderColor="#475569"
    backgroundColor="#1e1e2e"
    :paddingX="2"
    :paddingY="1"
    :minHeight="5"
  >
    <Box v-if="$slots.speaker">
      <slot name="speaker" />
    </Box>
    <MessageBody>
      <slot :leave="leave" />
    </MessageBody>
  </Box>
</template>
