import { animate, type AnimationParams } from "animejs";
import compiledOutput from "../assets/vn-script.vds";

const animations = new Map<string, AnimationParams>();

for (const entry of compiledOutput.customEntries.animation ?? []) {
  if (typeof entry.name !== "string" || entry.name === "") {
    console.warn(`[vn-demo] Animation entry "${entry.id}" has no name`);
    continue;
  }
  if (entry.content === null || typeof entry.content !== "object" || Array.isArray(entry.content)) {
    console.warn(`[vn-demo] Animation "${entry.name}" has no YAML object content`);
    continue;
  }
  if (animations.has(entry.name)) {
    console.warn(`[vn-demo] Duplicate animation "${entry.name}"`);
    continue;
  }
  animations.set(entry.name, entry.content as AnimationParams);
}

/** Runs a named animation definition from the VDS custom entries on an element. */
export function playAnimation(element: Element, name: string): void {
  const params = animations.get(name);
  if (!params) {
    console.warn(`[vn-demo] Unknown animation "${name}"`);
    return;
  }
  animate(element, params);
}
