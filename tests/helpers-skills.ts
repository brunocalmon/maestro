import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { readAnchor } from "../src/extensions/anchor";
import { readExtensionRegistry, realChecksumEnvironment } from "../src/extensions/registry";

export const read = (root: string, rel: string): string => (existsSync(resolve(root, rel)) ? readFileSync(resolve(root, rel), "utf8") : "");
export const block = (root: string, rel: string, name: string): string | null => readAnchor(read(root, rel), "extension", name);
export const registry = (root: string) => readExtensionRegistry(realChecksumEnvironment(root));
export const artifact = (root: string, name: string) => registry(root).artifacts.find((a) => a.name === name);
export const count = (text: string, needle: string): number => text.split(needle).length - 1;

export const AGENT_SKILLS_SECTION = "## Agent skills\n\n### Issue tracker\n\nIssues live in GitHub. See `docs/agents/issue-tracker.md`.\n\n### Domain\n\nSee `docs/agents/domain.md`.\n";

/** Writes a skill directory with a SKILL.md. */
export function skill(root: string, dir: string, name: string, body = `---\nname: ${name}\n---\n# ${name}\n`): string {
  const path = join(root, dir, name);
  mkdirSync(path, { recursive: true });
  writeFileSync(join(path, "SKILL.md"), body);
  return path;
}

export const claudeSkill = (root: string, name: string): string => read(root, join(".claude", "skills", name, "SKILL.md"));
export const agentsSkill = (root: string, name: string): string => read(root, join(".agents", "skills", name, "SKILL.md"));
export const installRecord = (root: string) => JSON.parse(read(root, ".maestro/install.json") || "{}") as { projections?: { name: string; checksum: string }[] };
