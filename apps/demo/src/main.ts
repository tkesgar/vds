import { createApp } from "vue";
import App from "./App.vue";
import VdsMessage from "./components/VdsMessage.vue";
import VdsPause from "./components/VdsPause.vue";
import VdsSpeaker from "./components/VdsSpeaker.vue";
import VdsTypewriter from "./components/VdsTypewriter.vue";
import { dialogue, player } from "./dialogue-state";
import "./style.css";

const app = createApp(App);

// Components referenced by compiled template strings resolve globally.
app.component("vds-message", VdsMessage);
app.component("vds-speaker", VdsSpeaker);
app.component("vds-typewriter", VdsTypewriter);
app.component("vds-pause", VdsPause);

// Execution context for expressions in the dialogue templates.
app.config.globalProperties.player = player;
app.config.globalProperties.dialogue = dialogue;

app.mount("#app");
