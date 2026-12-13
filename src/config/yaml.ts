import { isUtf8 } from "node:buffer";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { CST, Document, isAlias, isMap, isScalar, isSeq, Lexer, parseDocument, visit, type Node } from "yaml";
import { SCHEMA_KEYS, type ConfigDocument } from "./schema.js";

const SECTION_COMMENTS: Record<string, string> = {
  language:
    "Reply follows the conversation's language. A generated document uses \"default\", except paths listed in \"exceptions\".",
  project:
    "Project stack metadata. Describe the current project stack here.",
  system: "Machine/environment profile. \"os\" is auto-detected; the rest can be filled by asking the agent to interview you.",
  git: "Controls what this project ignores in git. \"default\" applies to any group without an explicit \"ignored\".",
  agents: "Agent definitions \"setup\" writes to .claude/agents/. A definition edited by hand there is kept.",
  workflow: "Ticket workflow settings. \"mode\" is full or local; \"split_prs\" allows several sequential PRs per ticket.",
};

/** Renders a fresh document with section comments — used only for the create-when-absent path. */
export function serialize(doc: ConfigDocument): string {
  const document = new Document(doc);
  const contents = document.contents;
  if (contents && "items" in contents) {
    for (const pair of (contents as { items: { key?: { value?: unknown; commentBefore?: string } }[] }).items) {
      const key = pair.key?.value;
      if (typeof key === "string" && key in SECTION_COMMENTS) {
        pair.key!.commentBefore = ` ${SECTION_COMMENTS[key]}`;
      }
    }
  }
  return document.toString();
}

export function parse(text: string): Document.Parsed {
  return parseDocument(text);
}

/** The text of every comment, in order. */
function comments(text: string): string[] {
  const tokens = [...new Lexer().lex(text)];
  // A block scalar line may start with `#`: the lexer marks it as a value.
  return tokens.filter((token, at) => token.startsWith("#") && tokens[at - 1] !== CST.SCALAR).map((token) => token.trimEnd());
}

/** Whether a comment of `source` is not in `written`. */
export function losesComment(source: string, written: string): boolean {
  const left = comments(written);
  return comments(source).some((comment) => {
    const at = left.indexOf(comment);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

interface ScalarText {
  from: number;
  to: number;
  text: string;
}

/** The source text of every scalar, in order, but the `project` pairs named in `keys`. */
function scalarTexts(source: string, keys: string[]): ScalarText[] {
  const document = parse(source);
  if (hasNoContent(document)) return [];
  const project = document.getIn(["project"], true);
  const found: ScalarText[] = [];
  visit(document, {
    Pair: (_, { key }, path) =>
      path.at(-1) === project && isScalar(key) && keys.includes(String(key.value)) ? visit.SKIP : undefined,
    Scalar: (at, node, path) => {
      // The `project` key is new when the block is.
      if (at === "key" && node.value === "project" && path.at(-2) === document.contents) return;
      const [from, end] = node.range!;
      // A block string's range takes the line breaks after it.
      const text = source.slice(from, end).trimEnd();
      found.push({ from, to: from + text.length, text });
    },
  });
  return found;
}

/** The column the following lines of a scalar starting at `from` have to be indented past. */
function parentColumn(text: string, from: number): number {
  const before = text.slice(text.lastIndexOf("\n", from - 1) + 1, from);
  const lead = /^[ -]*/.exec(before)![0];
  // A list item itself hangs from its dash.
  return lead === before && lead.includes("-") ? lead.lastIndexOf("-") : lead.length;
}

/** The text with the lines after the first moved `by` columns, and further if they would leave the scalar. */
function reindented(text: string, by: number, column: number): string {
  const [first, ...rest] = text.split("\n");
  const indent = (line: string) => line.length - line.trimStart().length;
  const least = Math.min(...rest.filter((line) => line.trim()).map(indent));
  const shift = least + by > column ? by : column + 2 - least;
  const moved = rest.map((line) => {
    if (!line) return line;
    return shift > 0 ? " ".repeat(shift) + line : line.slice(Math.min(-shift, indent(line)));
  });
  return [first, ...moved].join("\n");
}

/**
 * The rewritten text with the scalars of `source` as `source` writes them:
 * serializing would round a long number, drop a `+` or a leading zero and
 * rewrap a string.
 */
export function keepScalarText(source: string, written: string, keys: string[]): string {
  const lf = source.replace(/\r\n/g, "\n");
  const from = scalarTexts(lf, keys);
  const to = scalarTexts(written, keys);
  if (from.length !== to.length) return written;
  return to.reduceRight((result, target, at) => {
    const scalar = from[at]!;
    if (scalar.text === target.text) return result;
    const column = parentColumn(written, target.from);
    const text = reindented(scalar.text, column - parentColumn(lf, scalar.from), column);
    return result.slice(0, target.from) + text + result.slice(target.to);
  }, written);
}

/** Whether every scalar but the written ones has the same text, indentation and line endings aside. */
export function sameScalarText(source: string, written: string, keys: string[]): boolean {
  const texts = (of: string) => scalarTexts(of, keys).map(({ text }) => text.replace(/\r?\n[ \t]*/g, "\n"));
  return isDeepStrictEqual(texts(source), texts(written));
}

/** Nothing, only comments, or a null document. */
export function hasNoContent({ contents }: Document.Parsed): boolean {
  return contents === null || (isScalar(contents) && contents.value === null);
}

/** The comments of a document with no content, as the header of a new one. */
export function commentHeader(empty: Document.Parsed): string {
  const comments = [empty.commentBefore, empty.contents?.commentBefore, empty.contents?.comment, empty.comment]
    .filter(Boolean)
    .join("\n");
  return comments && `${comments.replace(/^(?!$)/gm, "#")}\n\n`;
}

/** A fresh document under the comments of one with no content. */
export function serializeOver(empty: Document.Parsed, doc: ConfigDocument): string {
  return commentHeader(empty) + serialize(doc);
}

/** The config file as data, or why it cannot be read. Never throws. */
export function loadConfig(text: string): { data: Record<string, any> } | { reason: string } {
  try {
    const document = parseDocument(text);
    // The first line only: the rest of the message quotes the file.
    const error = document.errors[0]?.message.split("\n")[0]!.replace(/:$/, "");
    if (error !== undefined) return { reason: `invalid YAML: ${error}` };
    if (hasNoContent(document)) return { data: {} };
    const { contents } = document;
    // An alias to a missing anchor only fails here.
    const data: unknown = document.toJS();
    const tagged = taggedBlock(data);
    if (tagged !== undefined) return { reason: tagged };
    if (!isMap(contents)) return { reason: reasonFor(contents!) };
    return { data: data as Record<string, any> };
  } catch (error) {
    return { reason: `invalid YAML: ${(error as Error).message}` };
  }
}

/** Every block `SCHEMA_KEYS` walks into. */
const BLOCK_PATHS: readonly string[] = [
  ...new Set(SCHEMA_KEYS.flatMap((key) => key.split(".").slice(1).map((_, end) => key.split(".").slice(0, end + 1).join(".")))),
];

/** Why a block written as `!!set` or `!!omap` makes the file unreadable: no key can be added to it. */
function taggedBlock(data: unknown): string | undefined {
  for (const path of ["", ...BLOCK_PATHS]) {
    const value = path ? path.split(".").reduce<any>((block, key) => block?.[key], data) : data;
    const tag = value instanceof Set ? "!!set" : value instanceof Map ? "!!omap" : undefined;
    if (tag) return `${path && `${path} `}is a ${tag}, not a block of keys`;
  }
}

export interface ConfigFiles {
  exists(path: string): boolean;
  read(path: string): string;
}

const NOT_UTF8 = "NOT_UTF8";

const realFiles: ConfigFiles = { exists: existsSync, read: (path) => readFileSync(path, "utf8") };

/**
 * How a command that writes the config reads it, and one that reports on that
 * write: decoding turns a byte that is not UTF-8 into U+FFFD, which a write
 * would save.
 */
export const filesToRewrite: ConfigFiles = {
  exists: existsSync,
  read(path) {
    const bytes = readFileSync(path);
    if (!isUtf8(bytes)) throw Object.assign(new Error(), { code: NOT_UTF8 });
    return bytes.toString("utf8");
  },
};

/** Whether anything is at the path: a symlink counts, even a dangling one. */
export function isPresent(path: string, files: ConfigFiles = realFiles): boolean {
  if (files.exists(path)) return true;
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
}

const OPEN_ERRORS: Record<string, string> = {
  EISDIR: "is a directory, not a file",
  EACCES: "permission denied",
  ENOENT: "is a symbolic link to a file that does not exist",
  [NOT_UTF8]: "is not valid UTF-8",
};

/** The file at `path` as text and data, why it cannot be read, or `null` when there is none. Never throws. */
export function loadConfigFile(
  path: string,
  files: ConfigFiles = realFiles,
): { text: string; data: Record<string, any> } | { reason: string } | null {
  if (!isPresent(path, files)) return null;
  let text: string;
  try {
    text = files.read(path);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? "unknown error";
    return { reason: OPEN_ERRORS[code] ?? `cannot be opened (${code})` };
  }
  const loaded = loadConfig(text);
  return "reason" in loaded ? loaded : { text, ...loaded };
}

function resolveDefault(defaults: ConfigDocument, segments: string[]): unknown {
  let cursor: unknown = defaults;
  for (const segment of segments) {
    cursor = (cursor as Record<string, unknown> | undefined)?.[segment];
  }
  return cursor;
}

/** A block `SCHEMA_KEYS` walks into that holds something other than keys. */
export interface InvalidBlock {
  path: string;
  reason: string;
}

/** Every block present in the document that is not a mapping, so no key can be added under it. */
function nonMappingBlocks(document: Document.Parsed): { path: string; node: Node }[] {
  return BLOCK_PATHS.flatMap((path) => {
    const segments = path.split(".");
    if (!document.hasIn(segments)) return [];
    const node = document.getIn(segments, true) as Node;
    return isMap(node) ? [] : [{ path, node }];
  });
}

/** An alias is only a problem when the mapping it points at lacks a key. */
function isCompleteAlias(document: Document.Parsed, path: string, node: Node): boolean {
  if (!isAlias(node)) return false;
  const target = node.resolve(document);
  return (
    isMap(target) &&
    SCHEMA_KEYS.filter((key) => key.startsWith(`${path}.`)).every((key) => target.hasIn(key.slice(path.length + 1).split(".")))
  );
}

function reasonFor(node: Node): string {
  if (isScalar(node) && node.value === null) return "has no value";
  const found = isSeq(node) ? "a list" : isAlias(node) ? "an alias" : "a single value";
  return `is ${found}, not a block of keys`;
}

export function findInvalidBlocks(document: Document.Parsed): InvalidBlock[] {
  return nonMappingBlocks(document)
    .filter(({ path, node }) => !isCompleteAlias(document, path, node))
    .map(({ path, node }) => ({ path, reason: reasonFor(node) }));
}

/** An `!!omap` anywhere in the file makes the schema build every new mapping as one; this stops it. */
export function keepNewMappingsPlain(document: Document.Parsed): void {
  document.schema.tags = document.schema.tags.map((tag) =>
    tag.tag === "tag:yaml.org,2002:omap" ? { ...tag, identify: undefined } : tag,
  );
}

/**
 * Adds only the keys `SCHEMA_KEYS` declares missing — never touches a key
 * already present, nor anything under a block that is not a mapping.
 */
export function mergeMissingKeys(document: Document.Parsed, defaults: ConfigDocument): boolean {
  const closed = nonMappingBlocks(document).map(({ path }) => `${path}.`);
  keepNewMappingsPlain(document);
  let changed = false;
  for (const path of SCHEMA_KEYS) {
    const segments = path.split(".");
    if (closed.some((block) => path.startsWith(block)) || document.hasIn(segments)) continue;
    document.setIn(segments, resolveDefault(defaults, segments));
    changed = true;
  }
  return changed;
}

/** Where the text after a key's `:` starts, for a value that begins at `valueStart`. */
const afterColon = (text: string, valueStart: number): number => text.lastIndexOf(":", valueStart - 1) + 1;

/**
 * Serializes a merged document with each invalid block copied from the source:
 * re-serializing would fold a long value, respace a `[a,b]` list, or pull the
 * comment under an empty `key:` up to its line. A block-style list is left to
 * the serializer, since its lines depend on the indentation around them.
 */
export function renderMerged(document: Document.Parsed, source: string): string {
  const copies = nonMappingBlocks(document).flatMap(({ path, node }) => {
    const [start, valueEnd, nodeEnd] = node.range!;
    if (isSeq(node) && !node.flow) return [];
    if (start !== valueEnd) return [{ path, empty: false, text: source.slice(start, valueEnd) }];
    if (!node.comment) return [];
    node.comment = null;
    return [{ path, empty: true, text: source.slice(afterColon(source, start), nodeEnd) }];
  });
  const output = document.toString();
  const written = parseDocument(output);
  return copies
    .map(({ path, empty, text }) => {
      const [start, valueEnd] = (written.getIn(path.split("."), true) as Node).range!;
      const from = empty ? afterColon(output, start) : start;
      return { from, to: empty ? from : valueEnd, text };
    })
    .sort((a, b) => b.from - a.from)
    .reduce((result, { from, to, text }) => result.slice(0, from) + text + result.slice(to), output);
}
