import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isPresent } from "../config/yaml.js";
import { isDelivered } from "./delivered.js";

/** Raiz do pacote, para localizar os recursos versionados — não a do projeto alvo. */
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Recursos de fábrica de cada agente, versionados no pacote. */
export const AGENT_RESOURCES_DIR = join(PACKAGE_ROOT, "resources", "agents");

export interface SeedResult {
  /** Files that were absent. */
  written: string[];
  /** Never-edited copies of an earlier delivered text, replaced by the current one. */
  refreshed: string[];
  /** Files left as they are although they differ from the delivered text. */
  kept: string[];
}

/**
 * Whether the file may be replaced: its text is an earlier delivered one, and no symbolic link leads to it,
 * so the write stays on the file the project owns.
 */
function neverEdited(root: string, path: string, agentFile: string, text: string): boolean {
  return realpathSync(join(root, path)) === join(realpathSync(root), path) && isDelivered(agentFile, text);
}

/**
 * Writes an agent's factory files into the project when absent, and replaces
 * the ones still equal to an earlier delivered version.
 *
 * Anything else is kept: an agent's behavior is exactly what the person is
 * meant to customize, so an edited file belongs to them.
 * Returns relative paths, so `setup` can report without inspecting the disk again.
 */
export function seedAgentDefaults(root: string, agent = "maestro"): SeedResult {
  const result: SeedResult = { written: [], refreshed: [], kept: [] };
  const source = join(AGENT_RESOURCES_DIR, agent);
  if (!existsSync(source)) return result;

  mkdirSync(join(root, ".maestro", "subagents", agent), { recursive: true });

  for (const file of readdirSync(source)) {
    const path = join(".maestro", "subagents", agent, file);
    const target = join(root, path);
    if (!isPresent(target)) {
      copyFileSync(join(source, file), target);
      result.written.push(path);
      continue;
    }
    // Anything but a file (a folder, a FIFO, a dangling link) is not read; the projection reports it.
    if (!statSync(target, { throwIfNoEntry: false })?.isFile()) continue;
    const text = readFileSync(target, "utf8");
    const delivered = readFileSync(join(source, file), "utf8");
    if (text === delivered) continue;
    if (neverEdited(root, path, `${agent}/${file}`, text)) {
      writeFileSync(target, delivered);
      result.refreshed.push(path);
    } else {
      result.kept.push(path);
    }
  }
  return result;
}
