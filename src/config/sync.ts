import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { Document, isAlias } from "yaml";
import { compareProject } from "./detect.js";
import { CONFIG_PATH, describeInvalidBlock, replaceFile } from "./write.js";
import {
  commentHeader,
  filesToRewrite,
  findInvalidBlocks,
  hasNoContent,
  keepNewMappingsPlain,
  keepScalarText,
  loadConfig,
  loadConfigFile,
  losesComment,
  parse,
  renderMerged,
  sameScalarText,
  type InvalidBlock,
} from "./yaml.js";

const isBlock = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Why `project` holds no keys, or `undefined` when it is absent or a block. */
export function projectNotABlock(text: string, data: Record<string, unknown>): InvalidBlock | undefined {
  if (!("project" in data) || isBlock(data.project)) return undefined;
  return findInvalidBlocks(parse(text)).find(({ path }) => path === "project");
}

/** A value of the config as JSON, or `undefined` for one that refers to itself. */
export function printed(value: unknown): string | undefined {
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
}

const refused = (output: string) => ({ output, exitCode: 1 });
const notWritten = (reason: string) => refused(`${CONFIG_PATH}: not written: ${reason}`);

/** The text with `values` written into `project`; a file with no content gets only that block. */
function withProjectValues(text: string, values: Record<string, string>): string {
  const document = parse(text);
  if (hasNoContent(document)) return commentHeader(document) + new Document({ project: values }).toString();
  keepNewMappingsPlain(document);
  for (const [key, value] of Object.entries(values)) document.setIn(["project", key], value);
  return keepScalarText(text, renderMerged(document, text), Object.keys(values));
}

/** Whether the written text holds `values` in `project` and every other value as it was. */
function onlyChanges(written: string, data: Record<string, any>, values: Record<string, string>): boolean {
  const reread = loadConfig(written);
  return "data" in reread && isDeepStrictEqual(reread.data, { ...data, project: { ...data.project, ...values } });
}

/** Why the rewritten text holds other data or another text of a value: only an anchor on a written value can carry it elsewhere. */
function changedValueReason(text: string, keys: string[]): string {
  const document = parse(text);
  const anchored = [["project"], ...keys.map((key) => ["project", key])].some(
    (path) => (document.getIn(path, true) as { anchor?: string } | undefined)?.anchor,
  );
  return anchored ? "an anchor would carry a value to another key" : "a value would not be read back as written";
}

/** `maestro config sync`: fills the empty `project` values the repository gives evidence for. */
export function syncConfig(root: string): { output: string; exitCode: number } {
  const full = join(root, CONFIG_PATH);
  const loaded = loadConfigFile(full, filesToRewrite);
  if (!loaded) return refused(`${CONFIG_PATH}: not found; run maestro setup`);
  if ("reason" in loaded) return refused(describeInvalidBlock({ path: "", reason: loaded.reason }));
  const { text, data } = loaded;
  const invalid = projectNotABlock(text, data);
  if (invalid) return refused(describeInvalidBlock(invalid));

  const lines: string[] = [];
  const values: Record<string, string> = {};
  for (const { key, current, empty, value, source } of compareProject(root, data.project ?? {})) {
    if (!empty) {
      const shown = printed(current);
      if (shown === undefined) return notWritten(`project.${key} refers to itself`);
      lines.push(`project.${key}: kept ${shown}; detected ${JSON.stringify(value)} (${source})`);
      continue;
    }
    values[key] = value;
    lines.push(`project.${key}: set ${JSON.stringify(value)} (${source})`);
  }

  const written = Object.keys(values).length;
  if (written > 0) {
    // Writing through an alias would change the block it points at.
    if (isAlias(parse(text).getIn(["project"], true))) {
      return refused(describeInvalidBlock({ path: "project", reason: "is an alias, not a block of keys" }));
    }
    try {
      const output = withProjectValues(text, values);
      const keys = Object.keys(values);
      if (!onlyChanges(output, data, values) || !sameScalarText(text, output, keys)) {
        return notWritten(changedValueReason(text, keys));
      }
      if (losesComment(text, output)) return notWritten("a comment would be lost");
      replaceFile(full, output);
    } catch (error) {
      return notWritten((error as Error).message.split("\n")[0]!);
    }
  }
  lines.push(`${CONFIG_PATH}: ${written > 0 ? `${written} value(s) written` : "nothing to change"}`);
  return { output: lines.join("\n"), exitCode: 0 };
}
