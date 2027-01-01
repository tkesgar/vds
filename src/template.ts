export interface TemplateAttribute {
  kind: "bind" | "event";
  name: string;
  expression: string;
}

export interface TemplateEntry {
  rootComponentName: string;
  speakerComponentName: string;
  speakerSlotName: string;
  messageScopeName: string;
  speakerScopeName: string;
  attributes: TemplateAttribute[];
  /**
   * Transformed display name. `undefined` omits the speaker slot, while an
   * empty string renders an empty self-closing speaker component.
   */
  speaker?: string;
  speakerAttributeName?: string;
  speakerIdentity?: string;
  speakerAttributes?: TemplateAttribute[];
  body: string;
}

export const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/**
 * Escapes an expression for use inside a double-quoted template attribute.
 * Vue decodes HTML entities in attribute values, so `&quot;` and `&amp;`
 * reach the expression parser as `"` and `&`.
 */
export function escapeAttributeValue(expression: string): string {
  return expression.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
}

/**
 * Serializes a frontmatter literal to a JavaScript expression. Strings use
 * single quotes so literals rarely need entity escaping inside an attribute;
 * values that are not primitives, arrays, or plain objects throw.
 */
export function serializeLiteral(value: unknown): string {
  if (value === null) return "null";
  const type = typeof value;
  if (type === "boolean" || type === "number") return String(value);
  if (type === "string") return quoteString(value as string);
  if (Array.isArray(value)) return `[${value.map(serializeLiteral).join(", ")}]`;
  if (isPlainObject(value)) {
    const entries = Object.entries(value).map(
      ([key, item]) => `${serializeKey(key)}: ${serializeLiteral(item)}`,
    );
    return entries.length === 0 ? "{}" : `{ ${entries.join(", ")} }`;
  }
  throw new TypeError(`Cannot serialize a value of type ${type} as a JavaScript literal`);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function serializeKey(key: string): string {
  return IDENTIFIER.test(key) ? key : quoteString(key);
}

function quoteString(value: string): string {
  const escaped = value
    .replaceAll("\\", "\\\\")
    .replaceAll("'", "\\'")
    .replaceAll("\n", "\\n")
    .replaceAll("\r", "\\r")
    .replaceAll("\t", "\\t");
  return `'${escaped}'`;
}

/**
 * Renders one compiled entry. Each non-empty slot gets an indented template
 * block and the body stays verbatim on its own lines. An entry with neither a
 * speaker slot nor a body stays on a single line.
 */
export function renderEntry({
  rootComponentName,
  speakerComponentName,
  speakerSlotName,
  messageScopeName,
  speakerScopeName,
  attributes,
  speaker,
  speakerAttributeName = "speaker",
  speakerIdentity,
  speakerAttributes = [],
  body,
}: TemplateEntry): string {
  const open = renderOpenTag(rootComponentName, attributes);
  const blocks: string[] = [];

  if (speaker !== undefined) {
    const speakerMarkup =
      speaker === ""
        ? renderSelfClosingSpeakerTag(
            speakerComponentName,
            speakerAttributeName,
            speakerIdentity,
            speakerAttributes,
          )
        : renderSpeakerTag(
            speakerComponentName,
            speakerAttributeName,
            speakerIdentity,
            speakerAttributes,
            speakerScopeName,
            speaker,
          );
    blocks.push(
      [`  <template #${speakerSlotName}>`, `    ${speakerMarkup}`, `  </template>`].join("\n"),
    );
  }

  if (body !== "") {
    blocks.push([`  <template #default="${messageScopeName}">`, body, `  </template>`].join("\n"));
  }

  if (blocks.length === 0) return `${open}</${rootComponentName}>`;
  return `${open}\n${blocks.join("\n")}\n</${rootComponentName}>`;
}

function renderOpenTag(componentName: string, attributes: TemplateAttribute[]): string {
  const renderedAttributes = attributes.map(renderAttribute);
  return renderedAttributes.length > 0
    ? `<${componentName} ${renderedAttributes.join(" ")}>`
    : `<${componentName}>`;
}

function renderSelfClosingSpeakerTag(
  componentName: string,
  attributeName: string,
  identity: string | undefined,
  attributes: TemplateAttribute[],
): string {
  const renderedAttributes = collectSpeakerAttributes(attributeName, identity, attributes);
  return renderedAttributes.length > 0
    ? `<${componentName} ${renderedAttributes.join(" ")} />`
    : `<${componentName} />`;
}

function renderSpeakerTag(
  componentName: string,
  attributeName: string,
  identity: string | undefined,
  attributes: TemplateAttribute[],
  scopeName: string,
  content: string,
): string {
  const renderedAttributes = collectSpeakerAttributes(attributeName, identity, attributes);
  renderedAttributes.push(`v-slot="${escapeAttributeValue(scopeName)}"`);
  return `<${componentName} ${renderedAttributes.join(" ")}>${content}</${componentName}>`;
}

function collectSpeakerAttributes(
  attributeName: string,
  identity: string | undefined,
  attributes: TemplateAttribute[],
): string[] {
  const renderedAttributes: string[] = [];
  if (identity) {
    renderedAttributes.push(`${attributeName}="${escapeAttributeValue(identity)}"`);
  }
  renderedAttributes.push(...attributes.map(renderAttribute));
  return renderedAttributes;
}

function renderAttribute(attribute: TemplateAttribute): string {
  return `${attribute.kind === "bind" ? ":" : "@"}${attribute.name}="${escapeAttributeValue(attribute.expression)}"`;
}
