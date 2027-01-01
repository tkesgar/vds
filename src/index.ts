import { load } from "js-yaml";
import { hashSource } from "./hash";
import { IDENTIFIER, renderEntry, serializeLiteral, type TemplateAttribute } from "./template";

export interface VDSCompilerContext {
  /** Zero-based position of the compiled entry across messages and custom entries. */
  index: number;
  /** The entry's own source, with leading tabs, entry indentation, and surrounding blank lines removed. */
  source: string;
  /** The entry's own parsed frontmatter, including attribute keys. */
  frontmatter: Record<string, unknown>;
  /** Resolved entry type, defaulting to "message". */
  type: string;
  speaker?: string;
  body: string;
}

export interface VDSCompilerOptions {
  generateId?: (context: VDSCompilerContext) => string;
  frontmatter?:
    | Record<string, unknown>
    | ((context: VDSCompilerContext) => Record<string, unknown>);
  /** Recognize fence-less frontmatter that contains an attribute key or a `type` key. Defaults to `true`. */
  implicitFrontmatter?: boolean;
  rootComponentName?: string;
  speakerComponentName?: string;
  speakerSlotName?: string;
  /** Attribute on the speaker component receiving the speaker alias or slug. Defaults to `speaker`. */
  speakerAttributeName?: string;
  /** Slot prop name provided to the default (body) slot. Defaults to `$message`. */
  messageScopeName?: string;
  /** Slot prop name provided to the speaker slot. Defaults to `$speaker`. */
  speakerScopeName?: string;
  /** Global helper receiving `{ error }` from async event handlers. Defaults to `vdsAsyncHandler`. */
  asyncHandlerName?: string;
  transformSpeaker?: (speaker: string, context: VDSCompilerContext) => string;
  transformBody?: (body: string, context: VDSCompilerContext) => string;
  /** Processes bodies of `<transform>/<name>` custom entries, keyed by transform prefix. */
  transformCustom?: Record<string, (body: string, context: VDSCompilerContext) => unknown>;
}

export interface VDSCompilerEntry {
  id: string;
  content: string;
  [key: string]: unknown;
}

export interface VDSCompilerCustomEntry {
  id: string;
  content?: unknown;
  [key: string]: unknown;
}

export interface VDSCompilerOutput {
  entries: VDSCompilerEntry[];
  customEntries: Record<string, VDSCompilerCustomEntry[]>;
}

const SEPARATOR = "===";
const FRONTMATTER_FENCE = "---";
const BLANK = /^\s*$/;
const ATTRIBUTE_NAME = /^[^\s"'<>/=]+$/;
const ATTRIBUTE_KEY = /^\.(?:[:@])?[^\s:"'<>/=]+:(?=\s|$)/;
const METADATA_KEY = /^([A-Za-z_][\w-]*):(?=\s|$)/;
const SEQUENCE_ITEM = /^\s*-(?:\s|$)/;

const DEFAULT_ROOT_COMPONENT = "vds-message";
const DEFAULT_SPEAKER_COMPONENT = "vds-speaker";
const DEFAULT_SPEAKER_SLOT = "speaker";
const DEFAULT_SPEAKER_ATTRIBUTE = "speaker";
const DEFAULT_MESSAGE_SCOPE = "$message";
const DEFAULT_SPEAKER_SCOPE = "$speaker";
const DEFAULT_ASYNC_HANDLER = "vdsAsyncHandler";
const DISCARD_TYPES = new Set(["ignore", "note", "comment"]);
const AWAIT = /\bawait\b/;

interface ResolvedNames {
  messageScopeName: string;
  speakerScopeName: string;
  asyncHandlerName: string;
}

interface SpeakerDeclaration {
  /** Display name rendered inside the speaker component. */
  name: string;
  /** Explicit alias; an empty string suppresses the generated attribute. */
  alias?: string;
}

type CustomContent = { kind: "text" } | { kind: "data" } | { kind: "transform"; type: string };

interface ParsedType {
  kind: "message" | "discard" | "custom";
  content?: CustomContent;
  name?: string;
}

type CompileResult =
  | { kind: "discard" }
  | { kind: "message"; entry: VDSCompilerEntry }
  | { kind: "custom"; name: string; modeKey: string; entry: VDSCompilerCustomEntry };

export function compile(vds: string, opts: VDSCompilerOptions = {}): VDSCompilerOutput {
  const names = resolveNames(opts);
  const source = normalizeSource(vds);
  const hash = hashSource(source.trim());
  const output: VDSCompilerOutput = { entries: [], customEntries: {} };
  const seenIds = new Set<string>();
  const customModes = new Map<string, string>();
  let index = 0;

  for (const lines of splitEntries(source)) {
    const result = compileEntry(lines, index, hash, opts, names);
    if (result.kind === "discard") continue;

    const id = result.entry.id;
    if (seenIds.has(id)) fail(index, `duplicate id "${id}"`);
    seenIds.add(id);

    if (result.kind === "message") {
      output.entries.push(result.entry);
    } else {
      const previousMode = customModes.get(result.name);
      if (previousMode !== undefined && previousMode !== result.modeKey) {
        fail(index, `conflicting content types for custom entry "${result.name}"`);
      }
      customModes.set(result.name, result.modeKey);
      (output.customEntries[result.name] ??= []).push(result.entry);
    }

    index += 1;
  }

  return output;
}

function resolveNames(opts: VDSCompilerOptions): ResolvedNames {
  const names: ResolvedNames = {
    messageScopeName: opts.messageScopeName ?? DEFAULT_MESSAGE_SCOPE,
    speakerScopeName: opts.speakerScopeName ?? DEFAULT_SPEAKER_SCOPE,
    asyncHandlerName: opts.asyncHandlerName ?? DEFAULT_ASYNC_HANDLER,
  };
  assertIdentifierOption("messageScopeName", names.messageScopeName);
  assertIdentifierOption("speakerScopeName", names.speakerScopeName);
  assertIdentifierOption("asyncHandlerName", names.asyncHandlerName);
  return names;
}

function assertIdentifierOption(name: keyof ResolvedNames, value: string): void {
  if (!IDENTIFIER.test(value)) {
    throw new Error(`VDS: "${name}" must be a valid JavaScript identifier`);
  }
}

function compileEntry(
  lines: string[],
  index: number,
  hash: string,
  opts: VDSCompilerOptions,
  names: ResolvedNames,
): CompileResult {
  const source = lines.join("\n");
  const {
    frontmatter: own,
    speaker: speakerDeclaration,
    body,
  } = parseEntry(lines, index, opts.implicitFrontmatter !== false);
  const speaker = speakerDeclaration?.name;
  const initialContext: VDSCompilerContext = {
    index,
    source,
    frontmatter: own,
    type: typeof own.type === "string" ? own.type : "message",
    speaker,
    body,
  };

  const defaults =
    typeof opts.frontmatter === "function"
      ? opts.frontmatter(initialContext)
      : (opts.frontmatter ?? {});
  const merged = { ...defaults, ...own };
  const parsedType = parseType(merged.type, index);
  if (parsedType.kind === "discard") return { kind: "discard" };

  const context: VDSCompilerContext = {
    ...initialContext,
    type: parsedType.kind === "message" ? "message" : (merged.type as string),
  };

  if (parsedType.kind === "custom") {
    if ("content" in merged) fail(index, 'metadata key "content" is reserved');

    const metadata: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(merged)) {
      if (key === "type") continue;
      metadata[key] = value;
    }

    const id = resolveId(metadata, context, hash, opts);
    const entry: VDSCompilerCustomEntry = { id, ...metadata };
    const content = parsedType.content!;

    if (content.kind === "data") {
      entry.content = parseCustomData(body, index);
    } else if (content.kind === "transform") {
      const transform =
        opts.transformCustom && Object.hasOwn(opts.transformCustom, content.type)
          ? opts.transformCustom[content.type]
          : undefined;
      if (typeof transform !== "function") {
        fail(index, `missing "transformCustom" handler for type "${content.type}"`);
      }
      const transformed = transform(body, context);
      if (transformed !== undefined) entry.content = transformed;
    } else if (body !== "") {
      entry.content = body;
    }

    const modeKey = content.kind === "transform" ? `transform:${content.type}` : content.kind;
    return { kind: "custom", name: parsedType.name!, modeKey, entry };
  }

  const speakerAttributeName = opts.speakerAttributeName ?? DEFAULT_SPEAKER_ATTRIBUTE;
  if (speaker !== undefined) {
    assertAttributeName(index, "speakerAttributeName", speakerAttributeName);
  }

  const speakerAttributes: TemplateAttribute[] = [];
  if (Object.hasOwn(merged, "speaker")) {
    if (speaker === undefined) {
      fail(index, '"speaker" frontmatter requires a speaker declaration');
    }
    const config = merged.speaker;
    if (!isMapping(config)) fail(index, '"speaker" must be a mapping');
    for (const [key, value] of Object.entries(config)) {
      if (!key.startsWith(".")) {
        fail(index, `"speaker" only accepts attribute keys, got "${key}"`);
      }
      const parsed = parseAttribute(index, key, value, names.asyncHandlerName);
      if (parsed.name === speakerAttributeName) {
        fail(index, `"${key}" conflicts with speakerAttributeName "${speakerAttributeName}"`);
      }
      if (parsed.attribute) speakerAttributes.push(parsed.attribute);
    }
  }

  const metadata: Record<string, unknown> = {};
  const attributes: TemplateAttribute[] = [];

  for (const [key, value] of Object.entries(merged)) {
    if (key === "type" || key === "speaker") continue;
    if (key.startsWith(".")) {
      const parsed = parseAttribute(index, key, value, names.asyncHandlerName);
      if (parsed.attribute) attributes.push(parsed.attribute);
    } else {
      metadata[key] = value;
    }
  }

  if ("content" in metadata) fail(index, 'metadata key "content" is reserved');

  const id = resolveId(metadata, context, hash, opts);

  const transformedSpeaker =
    speakerDeclaration === undefined
      ? undefined
      : opts.transformSpeaker
        ? opts.transformSpeaker(speaker!, context) || undefined
        : speaker;
  const transformedBody = opts.transformBody ? opts.transformBody(body, context) : body;
  const content = renderEntry({
    rootComponentName: opts.rootComponentName ?? DEFAULT_ROOT_COMPONENT,
    speakerComponentName: opts.speakerComponentName ?? DEFAULT_SPEAKER_COMPONENT,
    speakerSlotName: opts.speakerSlotName ?? DEFAULT_SPEAKER_SLOT,
    messageScopeName: names.messageScopeName,
    speakerScopeName: names.speakerScopeName,
    attributes,
    speaker: transformedSpeaker,
    speakerAttributeName,
    speakerIdentity:
      speakerDeclaration === undefined ? undefined : resolveSpeakerIdentity(speakerDeclaration),
    speakerAttributes,
    body: transformedBody,
  });

  return { kind: "message", entry: { id, ...metadata, content } };
}

function parseType(value: unknown, index: number): ParsedType {
  if (value === undefined) return { kind: "message" };
  if (typeof value !== "string") fail(index, '"type" must be a string');
  if (value === "message") return { kind: "message" };
  if (DISCARD_TYPES.has(value)) return { kind: "discard" };

  const slash = value.indexOf("/");
  if (slash === -1) {
    if (!/^[^\s/]+$/.test(value)) fail(index, `invalid type "${value}"`);
    return { kind: "custom", content: { kind: "text" }, name: value };
  }

  const prefix = value.slice(0, slash);
  const name = value.slice(slash + 1);
  if (!/^[^\s/]+$/.test(prefix) || !/^[^\s/]+$/.test(name)) {
    fail(index, `invalid type "${value}"`);
  }
  const content: CustomContent =
    prefix === "text"
      ? { kind: "text" }
      : prefix === "data"
        ? { kind: "data" }
        : { kind: "transform", type: prefix };
  return { kind: "custom", content, name };
}

interface ParsedAttribute {
  name: string;
  attribute?: TemplateAttribute;
}

function parseAttribute(
  index: number,
  key: string,
  value: unknown,
  asyncHandlerName: string,
): ParsedAttribute {
  if (key.startsWith(".:") || key.startsWith(".@")) {
    const name = key.slice(2);
    assertAttributeName(index, key, name);
    if (key.startsWith(".:")) {
      if (typeof value !== "string") fail(index, `"${key}" must be a string expression`);
      return { name, attribute: { kind: "bind", name, expression: value } };
    }
    const expression = resolveEventHandler(index, key, value, asyncHandlerName);
    return {
      name,
      attribute: expression === undefined ? undefined : { kind: "event", name, expression },
    };
  }

  const name = key.slice(1);
  assertAttributeName(index, key, name);
  let expression: string;
  try {
    expression = serializeLiteral(value);
  } catch {
    fail(index, `"${key}" cannot be serialized as a JavaScript literal`);
  }
  return { name, attribute: { kind: "bind", name, expression } };
}

function parseCustomData(body: string, index: number): Record<string, unknown> {
  if (body.trim() === "") fail(index, "data custom entry body must be a YAML mapping");

  let value: unknown;
  try {
    value = load(body);
  } catch (error) {
    fail(
      index,
      `invalid custom content: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    fail(index, "data custom entry body must be a YAML mapping");
  }

  return value as Record<string, unknown>;
}

/**
 * Returns the handler expression for an event key, or `undefined` when the
 * key omits the attribute (an empty handler array). Arrays always become an
 * IIFE statement block so statement forms such as `let`/`const` work; strings
 * stay inline unless they await, in which case they become a caught async IIFE.
 *
 * IIFEs use `function` expressions rather than arrows: Vue's browser template
 * compiler matches `(() => ...)()` as a function expression, so the handler
 * would be invoked during render instead of when the event fires.
 */
function resolveEventHandler(
  index: number,
  key: string,
  value: unknown,
  asyncHandlerName: string,
): string | undefined {
  if (typeof value === "string") {
    return AWAIT.test(value) ? asyncHandler(value, asyncHandlerName) : value;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return undefined;
    if (!value.every((item) => typeof item === "string")) {
      fail(index, `"${key}" must be a string expression or an array of string expressions`);
    }
    const items = value as string[];
    const block = `{\n${items.map((item) => `  ${terminateStatement(item)}`).join("\n")}\n}`;
    return items.some((item) => AWAIT.test(item))
      ? `(async function () ${block})().catch(error => ${asyncHandlerName}({ error }))`
      : `(function () ${block})()`;
  }
  fail(index, `"${key}" must be a string expression or an array of string expressions`);
}

function asyncHandler(statement: string, asyncHandlerName: string): string {
  return `(async function () { ${statement} })().catch(error => ${asyncHandlerName}({ error }))`;
}

function terminateStatement(statement: string): string {
  const trimmed = statement.trimEnd();
  return trimmed.endsWith(";") ? trimmed : `${trimmed};`;
}

function resolveId(
  metadata: Record<string, unknown>,
  context: VDSCompilerContext,
  hash: string,
  opts: VDSCompilerOptions,
): string {
  if ("id" in metadata) {
    if (typeof metadata.id !== "string") fail(context.index, '"id" must be a string');
    return metadata.id;
  }
  if (opts.generateId) {
    const id = opts.generateId(context);
    if (typeof id !== "string") fail(context.index, '"generateId" must return a string');
    return id;
  }
  return `${hash}-${context.index}`;
}

interface ParsedEntry {
  frontmatter: Record<string, unknown>;
  speaker?: SpeakerDeclaration;
  body: string;
}

function parseEntry(lines: string[], index: number, implicitFrontmatter: boolean): ParsedEntry {
  const { frontmatterLines, bodyLines } = splitFrontmatter(lines, index, implicitFrontmatter);
  const frontmatter = parseFrontmatter(frontmatterLines, index);

  const remaining = trimLeadingBlankLines(bodyLines);
  let speaker: SpeakerDeclaration | undefined;
  let bodyStart = 0;

  const first = remaining[0];
  if (first !== undefined) {
    speaker = parseSpeakerDeclaration(first);
    if (speaker !== undefined) bodyStart = 1;
  }

  const body = trimLeadingBlankLines(remaining.slice(bodyStart)).join("\n");
  return { frontmatter, speaker, body };
}

function parseSpeakerDeclaration(line: string): SpeakerDeclaration | undefined {
  const trimmed = line.trim();
  if (trimmed.length < 2 || !trimmed.startsWith("[") || !trimmed.endsWith("]")) {
    return undefined;
  }

  const inner = trimmed.slice(1, -1);
  const colon = inner.indexOf(":");
  if (colon === -1) {
    return { name: inner.trim() };
  }

  const alias = inner.slice(0, colon).trim();
  const name = inner.slice(colon + 1).trim();
  return { name, alias };
}

function resolveSpeakerIdentity(declaration: SpeakerDeclaration): string | undefined {
  if (declaration.alias !== undefined) {
    return declaration.alias === "" ? undefined : declaration.alias;
  }
  const match = /^\W*(\w+)/.exec(declaration.name);
  return match ? match[1]!.toLowerCase() : undefined;
}

function isMapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function splitFrontmatter(
  lines: string[],
  index: number,
  implicitFrontmatter: boolean,
): { frontmatterLines: string[]; bodyLines: string[] } {
  if (lines.length > 0 && isFence(lines[0]!)) {
    const close = findFence(lines, 1, isFence);
    if (close === -1) fail(index, 'opening "---" has no closing "---"');
    return { frontmatterLines: lines.slice(1, close), bodyLines: lines.slice(close + 1) };
  }

  if (implicitFrontmatter) {
    const implicit = splitImplicitFrontmatter(lines);
    if (implicit) return implicit;
  }

  const close = findFence(lines, 0, isFence);
  if (close === -1) return { frontmatterLines: [], bodyLines: lines };
  return { frontmatterLines: lines.slice(0, close), bodyLines: lines.slice(close + 1) };
}

function isFence(line: string): boolean {
  return line.trim() === FRONTMATTER_FENCE;
}

/**
 * Detects frontmatter written without `---` fences at the top of an entry.
 * Only scans leading metadata and attribute lines, so plain prose (including
 * `Name: dialogue` lines) stays in the body unless an attribute key, `type`, or
 * `speaker` mapping appears. Returns undefined when the block has no trigger,
 * letting the normal parsing path treat the entry as fence-only or fence-free
 * text.
 */
function splitImplicitFrontmatter(
  lines: string[],
): { frontmatterLines: string[]; bodyLines: string[] } | undefined {
  let hasAttribute = false;
  let hasType = false;
  let hasSpeaker = false;
  let lastKeyEmpty = false;
  let blockScalar = false;
  let speakerMapping = false;
  let end = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;

    // Indented lines following a block scalar header (`|` or `>`) belong to
    // that value. A blank line inside it stays part of the scalar only when
    // the next non-blank line is still indented; otherwise it ends the block.
    if (blockScalar) {
      if (BLANK.test(line)) {
        const next = nextNonBlankLine(lines, i + 1);
        if (next !== -1 && /^\s/.test(lines[next]!)) continue;
        break;
      }
      if (/^\s/.test(line)) {
        end = i + 1;
        continue;
      }
      blockScalar = false;
    }

    // A blank line separates the frontmatter block from the body.
    if (BLANK.test(line)) break;
    if (line.trimStart().startsWith("#")) {
      end = i + 1;
      continue;
    }

    if (speakerMapping) {
      if (/^\s/.test(line)) {
        end = i + 1;
        continue;
      }
      speakerMapping = false;
    }

    const attribute = ATTRIBUTE_KEY.exec(line);
    if (attribute) {
      hasAttribute = true;
      const value = yamlValue(line, attribute[0].length);
      lastKeyEmpty = value === "" || value.startsWith("#");
      blockScalar = isBlockScalarHeader(value);
      end = i + 1;
      continue;
    }

    const metadata = METADATA_KEY.exec(line);
    if (metadata && (!hasAttribute || metadata[1] === "speaker")) {
      const key = metadata[1]!;
      if (key === "type") hasType = true;
      if (key === "speaker") hasSpeaker = true;
      const value = yamlValue(line, metadata[0].length);
      lastKeyEmpty = value === "" || value.startsWith("#");
      blockScalar = isBlockScalarHeader(value);
      speakerMapping = key === "speaker" && lastKeyEmpty && !blockScalar;
      end = i + 1;
      continue;
    }

    if (lastKeyEmpty && SEQUENCE_ITEM.test(line)) {
      end = i + 1;
      continue;
    }

    break;
  }

  if (!hasAttribute && !hasType && !hasSpeaker) return undefined;

  // An explicit terminator right after the block is optional and consumed.
  let bodyStart = end;
  if (bodyStart < lines.length && isFence(lines[bodyStart]!)) bodyStart += 1;

  return { frontmatterLines: lines.slice(0, end), bodyLines: lines.slice(bodyStart) };
}

function yamlValue(line: string, keyLength: number): string {
  return line.slice(keyLength).trimStart();
}

function nextNonBlankLine(lines: string[], from: number): number {
  for (let i = from; i < lines.length; i += 1) {
    if (!BLANK.test(lines[i]!)) return i;
  }
  return -1;
}

function isBlockScalarHeader(value: string): boolean {
  return /^[|>][+-]?\d*[+-]?\s*(?:#.*)?$/.test(value);
}

function findFence(lines: string[], from: number, matches: (line: string) => boolean): number {
  for (let i = from; i < lines.length; i += 1) {
    if (matches(lines[i]!)) return i;
  }
  return -1;
}

function parseFrontmatter(lines: string[], index: number): Record<string, unknown> {
  // js-yaml rejects an empty document, so blank or comment-only frontmatter is
  // treated as empty here instead of producing an invalid frontmatter error.
  if (lines.every((line) => BLANK.test(line) || line.trimStart().startsWith("#"))) return {};

  let value: unknown;
  try {
    value = load(lines.join("\n"));
  } catch (error) {
    fail(index, `invalid frontmatter: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (value === null || value === undefined) return {};
  if (typeof value !== "object" || Array.isArray(value)) {
    fail(index, "frontmatter must be a YAML mapping");
  }
  return value as Record<string, unknown>;
}

function splitEntries(source: string): string[][] {
  const entries: string[][] = [];
  let current: string[] = [];

  for (const line of source.split("\n")) {
    // Anything after the `===` marker is a comment and ignored.
    if (line.trim().startsWith(SEPARATOR)) {
      pushEntry(entries, current);
      current = [];
    } else {
      current.push(line);
    }
  }
  pushEntry(entries, current);

  return entries;
}

function pushEntry(entries: string[][], lines: string[]): void {
  const trimmed = trimEntry(lines);
  if (trimmed.length > 0) entries.push(trimmed);
}

function trimEntry(lines: string[]): string[] {
  const stripped = lines.map((line) => line.replace(/^\t+/, ""));
  const anchor = stripped.find((line) => !BLANK.test(line) && !line.trimStart().startsWith("#"));
  const indent = anchor ? leadingSpaces(anchor) : 0;
  const dedented = stripped.map((line) => line.slice(Math.min(indent, leadingSpaces(line))));
  let start = 0;
  let end = dedented.length;
  while (start < end && BLANK.test(dedented[start]!)) start += 1;
  while (end > start && BLANK.test(dedented[end - 1]!)) end -= 1;
  return dedented.slice(start, end);
}

function leadingSpaces(line: string): number {
  return /^ */.exec(line)![0].length;
}

function trimLeadingBlankLines(lines: string[]): string[] {
  let start = 0;
  while (start < lines.length && BLANK.test(lines[start]!)) start += 1;
  return lines.slice(start);
}

function assertAttributeName(index: number, key: string, name: string): void {
  if (name === "" || !ATTRIBUTE_NAME.test(name)) {
    fail(index, `"${key}" does not have a valid attribute name`);
  }
}

function normalizeSource(source: string): string {
  return source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

function fail(index: number, message: string): never {
  throw new Error(`VDS: entry ${index}: ${message}`);
}
