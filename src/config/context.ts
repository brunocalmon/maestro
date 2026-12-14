import { join } from "node:path";
import { compareProject } from "./detect.js";
import { printed, projectNotABlock } from "./sync.js";
import { CONFIG_PATH } from "./write.js";
import { filesToRewrite, loadConfigFile } from "./yaml.js";

const SYNC = "run maestro config sync";
const SETUP = "run maestro setup";
const EDIT = `edit ${CONFIG_PATH}`;

/** `maestro context`: a line per drift of the config and one with the fix, or nothing. Reads only. */
export function reportDrift(root: string): string {
  // Read as `config sync` reads it, so the report says why that cannot be used.
  const loaded = loadConfigFile(join(root, CONFIG_PATH), filesToRewrite);
  // No config: the project has not been set up.
  if (!loaded) return "";
  const drifts: string[] = [];
  const fixes = new Set<string>();
  const drift = (line: string, fix: string) => {
    drifts.push(`config drift: ${line}`);
    fixes.add(fix);
  };

  if ("reason" in loaded) drift(`${CONFIG_PATH} cannot be read: ${loaded.reason}`, EDIT);
  else {
    const { text, data } = loaded;
    const invalid = projectNotABlock(text, data);
    if (invalid) drift(`${CONFIG_PATH}: project ${invalid.reason}`, EDIT);
    else {
      for (const { key, current, empty, value, source } of compareProject(root, data.project ?? {})) {
        const found = `detected ${JSON.stringify(value)} (${source})`;
        if (empty) drift(`project.${key} is empty; ${found}`, SYNC);
        else {
          const shown = printed(current);
          drift(`project.${key} ${shown === undefined ? "refers to itself" : `is ${shown}`}; ${found}`, EDIT);
        }
      }
    }
    for (const block of ["agents", "workflow"]) {
      if (!(block in data)) drift(`${CONFIG_PATH} has no ${block} block`, SETUP);
    }
  }

  if (drifts.length === 0) return "";
  const fix = [SYNC, SETUP, EDIT].filter((part) => fixes.has(part)).join("; ");
  return [...drifts, `fix: ${fix}`].join("\n");
}
