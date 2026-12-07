import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { buildDefaultConfig } from "./schema.js";
import {
  findInvalidBlocks,
  hasNoContent,
  loadConfig,
  mergeMissingKeys,
  parse,
  renderMerged,
  serialize,
  serializeOver,
  type InvalidBlock,
} from "./yaml.js";

export const CONFIG_PATH = ".maestro/config.yaml";

/** Creates `.maestro/config.yaml` only when absent — never overwrites an existing file. */
export function ensureConfigFile(root: string): void {
  const full = join(root, CONFIG_PATH);
  if (existsSync(full)) return;
  const doc = buildDefaultConfig({ platform: () => process.platform });
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, serialize(doc));
}

/** The line `setup` and `doctor` print for a block that could not be completed; an empty path is the whole file. */
export function describeInvalidBlock(block: InvalidBlock): string {
  if (block.path === "") return `${CONFIG_PATH}: not read: ${block.reason}`;
  return `${CONFIG_PATH}: ${block.path} not completed: ${block.reason}`;
}

/** The blocks that hold no keys, or the whole file when it cannot be read. */
function invalidBlocksOf(text: string): InvalidBlock[] {
  const loaded = loadConfig(text);
  return "reason" in loaded ? [{ path: "", reason: loaded.reason }] : findInvalidBlocks(parse(text));
}

/** Reads only. */
export function diagnoseConfigFile(root: string): InvalidBlock[] {
  const full = join(root, CONFIG_PATH);
  return existsSync(full) ? invalidBlocksOf(readFileSync(full, "utf8")) : [];
}

/**
 * Backfills a key the current schema declares but an existing file omits,
 * preserving every present key/value and comment.
 * A file with no content gets the whole default document.
 * Creates the file first when it's entirely absent, same as `ensureConfigFile`.
 * Returns the blocks it left as they were because they hold no keys; a file
 * that cannot be read is not written at all.
 */
export function backfillConfigFile(root: string): InvalidBlock[] {
  ensureConfigFile(root);
  const full = join(root, CONFIG_PATH);
  const current = readFileSync(full, "utf8");
  const invalid = invalidBlocksOf(current);
  if (invalid.some((block) => block.path === "")) return invalid;
  const document = parse(current);
  const defaults = buildDefaultConfig({ platform: () => process.platform });
  if (hasNoContent(document)) writeFileSync(full, serializeOver(document, defaults));
  else if (mergeMissingKeys(document, defaults)) writeFileSync(full, renderMerged(document, current));
  return invalid;
}
