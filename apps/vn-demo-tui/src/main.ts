import { createApp } from "vue-termui";
import App from "./App.vue";
import VdsChoice from "./components/VdsChoice.vue";
import VdsChoices from "./components/VdsChoices.vue";
import VdsMessage from "./components/VdsMessage.vue";
import VdsSpeaker from "./components/VdsSpeaker.vue";
import { installRuntimeCompiler } from "./compiler";
import { runtimeContext } from "./runtime/context";

installRuntimeCompiler();

const app = await createApp(App);

// Components referenced by compiled template strings resolve globally.
app.component("vds-message", VdsMessage);
app.component("vds-speaker", VdsSpeaker);
app.component("vds-choices", VdsChoices);
app.component("vds-choice", VdsChoice);

// Helpers referenced as $scene, $sprites, $dialogue, $state, and vdsAsyncHandler in templates.
Object.assign(app.config.globalProperties, runtimeContext);

app.mount();

await app.waitUntilExit();
