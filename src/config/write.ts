import { randomUUID } from "node:crypto";
import { accessSync, chmodSync, constants, mkdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { buildDefaultConfig } from "./schema.js";
import {
  filesToRewrite,
  findInvalidBlocks,
  hasNoContent,
  isPresent,
  loadConfigFile,
  mergeMissingKeys,
  parse,
  renderMerged,
  serialize,
  serializeOver,
  type InvalidBlock,
} from "./yaml.js";

export const CONFIG_PATH = ".maestro/config.yaml";

/**
 * Replaces the content of the existing file at `path`, whole or not at all:
 * a temporary file beside the target is renamed over it. A symbolic link stays
 * a link, and the mode is kept.
 */
export function replaceFile(path: string, text: string): void {
  const target = realpathSync(path);
  // A rename would get past a read-only file.
  accessSync(target, constants.W_OK);
  const mode = statSync(target).mode & 0o7777;
  const temporary = `${target}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, text, { flag: "wx", mode });
    // The umask narrows the mode given at creation.
    chmodSync(temporary, mode);
    renameSync(temporary, target);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}

/** Creates `.maestro/config.yaml` only when absent — never overwrites an existing file. */
export function ensureConfigFile(root: string): void {
  const full = join(root, CONFIG_PATH);
  // A dangling symlink is left alone: writing would create its target, wherever that is.
  if (isPresent(full)) return;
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
function invalidBlocksOf(loaded: NonNullable<ReturnType<typeof loadConfigFile>>): InvalidBlock[] {
  return "reason" in loaded ? [{ path: "", reason: loaded.reason }] : findInvalidBlocks(parse(loaded.text));
}

/** Why the backfill would leave the file or a block of it as it is. Reads only. */
export function diagnoseConfigFile(root: string): InvalidBlock[] {
  const loaded = loadConfigFile(join(root, CONFIG_PATH), filesToRewrite);
  return loaded ? invalidBlocksOf(loaded) : [];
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
  const loaded = loadConfigFile(full, filesToRewrite)!;
  const invalid = invalidBlocksOf(loaded);
  if ("reason" in loaded) return invalid;
  const current = loaded.text;
  const document = parse(current);
  const defaults = buildDefaultConfig({ platform: () => process.platform });
  if (hasNoContent(document)) writeFileSync(full, serializeOver(document, defaults));
  else if (mergeMissingKeys(document, defaults)) writeFileSync(full, renderMerged(document, current));
  return invalid;
}
