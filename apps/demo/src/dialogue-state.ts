import { reactive } from "vue";

export const player = reactive({
  name: "Rina",
  hasMetSofia: false,
});

export const dialogue = reactive({
  index: 0,
  next() {
    dialogue.index += 1;
  },
  restart() {
    dialogue.index = 0;
  },
});
