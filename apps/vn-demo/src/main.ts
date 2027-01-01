import { createApp } from "vue";
import App from "./App.vue";
import VdsChoice from "./components/VdsChoice.vue";
import VdsChoices from "./components/VdsChoices.vue";
import VdsMessage from "./components/VdsMessage.vue";
import VdsSpeaker from "./components/VdsSpeaker.vue";
import { runtimeContext } from "./runtime/context";
import "./style.css";

const app = createApp(App);

// Components referenced by compiled template strings resolve globally.
app.component("vds-message", VdsMessage);
app.component("vds-speaker", VdsSpeaker);
app.component("vds-choices", VdsChoices);
app.component("vds-choice", VdsChoice);

// Helpers referenced as $scene, $sprites, $dialogue, $state, and vdsAsyncHandler in templates.
Object.assign(app.config.globalProperties, runtimeContext);

app.mount("#app");
