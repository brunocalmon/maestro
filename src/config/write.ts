import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { buildDefaultConfig } from "./schema.js";
import { findInvalidBlocks, mergeMissingKeys, parse, renderMerged, serialize, type InvalidBlock } from "./yaml.js";

export const CONFIG_PATH = ".maestro/config.yaml";

/** Creates `.maestro/config.yaml` only when absent — never overwrites an existing file. */
export function ensureConfigFile(root: string): void {
  const full = join(root, CONFIG_PATH);
  if (existsSync(full)) return;
  const doc = buildDefaultConfig({ platform: () => process.platform });
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, serialize(doc));
}

/** The line `setup` and `doctor` print for a block that could not be completed. */
export function describeInvalidBlock(block: InvalidBlock): string {
  return `${CONFIG_PATH}: ${block.path} not completed: ${block.reason}`;
}

/** Reads only. */
export function diagnoseConfigFile(root: string): InvalidBlock[] {
  const full = join(root, CONFIG_PATH);
  return existsSync(full) ? findInvalidBlocks(parse(readFileSync(full, "utf8"))) : [];
}

/**
 * Backfills a key the current schema declares but an existing file omits,
 * preserving every present key/value and comment.
 * Creates the file first when it's entirely absent, same as `ensureConfigFile`.
 * Returns the blocks it left as they were because they hold no keys.
 */
export function backfillConfigFile(root: string): InvalidBlock[] {
  ensureConfigFile(root);
  const full = join(root, CONFIG_PATH);
  const current = readFileSync(full, "utf8");
  const document = parse(current);
  const defaults = buildDefaultConfig({ platform: () => process.platform });
  const invalid = findInvalidBlocks(document);
  const changed = mergeMissingKeys(document, defaults);
  if (changed) writeFileSync(full, renderMerged(document, current));
  return invalid;
}
