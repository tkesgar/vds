import { dialogue } from "./dialogue";
import { scene } from "./scene";
import { sprites } from "./sprites";
import { state } from "./state";

/** Reports failures from awaited event handlers emitted by the compiler. */
export function vdsAsyncHandler({ error }: { error: unknown }): void {
  console.error("[vn-demo-tui] Async handler failed", error);
}

/**
 * Helpers exposed to compiled templates as `$scene`, `$sprites`,
 * `$dialogue`, `$state`, and `vdsAsyncHandler` through
 * `app.config.globalProperties`.
 */
export const runtimeContext = {
  $scene: scene,
  $sprites: sprites,
  $dialogue: dialogue,
  $state: state,
  vdsAsyncHandler,
};
