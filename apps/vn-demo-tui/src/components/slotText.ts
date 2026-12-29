import { Comment, Fragment, isVNode } from "vue-termui";

// vue-termui exports its own `<Text>` component, which shadows runtime-core's
// Text vnode symbol, so match the runtime symbol directly.
const TEXT_VNODE = Symbol.for("v-txt");

/** Flattens text and VNode children into their visible text. */
export function collectText(nodes: unknown): string {
  if (typeof nodes === "string" || typeof nodes === "number") return String(nodes);
  if (Array.isArray(nodes)) return nodes.map(collectText).join("");
  if (isVNode(nodes)) return collectText(nodes.children);
  if (nodes && typeof nodes === "object" && "children" in nodes) {
    return collectText((nodes as { children?: unknown }).children);
  }
  return "";
}

/**
 * True when slot content is only text (and fragments/comments around it), so
 * it can be rendered inside a single `<Text>` without nesting components.
 */
export function isTextualContent(nodes: unknown): boolean {
  if (typeof nodes === "string" || typeof nodes === "number") return true;
  if (nodes == null || typeof nodes === "boolean") return true;
  if (Array.isArray(nodes)) return nodes.every(isTextualContent);
  if (!isVNode(nodes)) return false;
  const type: unknown = nodes.type;
  if (type === TEXT_VNODE || type === Comment) return true;
  if (type === Fragment) return isTextualContent(nodes.children);
  return false;
}
