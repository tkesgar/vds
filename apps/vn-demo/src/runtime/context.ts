import { dialogue } from "./dialogue";
import { scene } from "./scene";
import { sprites } from "./sprites";
import { state } from "./state";

/**
 * Helpers exposed to compiled templates as `$scene`, `$sprites`,
 * `$dialogue`, and `$state` through `app.config.globalProperties`.
 */
export const runtimeContext = {
  $scene: scene,
  $sprites: sprites,
  $dialogue: dialogue,
  $state: state,
};
