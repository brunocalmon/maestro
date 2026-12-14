import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { run, type CommandOutcome } from "../src/cli";
import { buildDefaultConfig } from "../src/config/schema";
import { serialize } from "../src/config/yaml";

export const REPO = resolve(__dirname, "..");
export const CONFIG = ".maestro/config.yaml";

/** The config `setup` writes: every `project` value empty. */
export const DEFAULT_CONFIG = serialize(buildDefaultConfig({ platform: () => "linux" }));

/** A disposable project holding the given files. */
export function folder(files: Record<string, string> = {}): string {
  const root = mkdtempSync(join(tmpdir(), "config-drift-"));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), content);
  }
  return root;
}

/** A disposable copy of this repository's own config and evidence files. */
export function repositoryCopy(): string {
  const root = folder({ [CONFIG]: "" });
  for (const name of [CONFIG, "package.json", "package-lock.json", "tsconfig.json"]) cpSync(join(REPO, name), join(root, name));
  return root;
}

export const config = (root: string): string => readFileSync(join(root, CONFIG), "utf8");

/** Runs a command in `root`, as the binary does in the project directory. */
export function runIn(root: string, ...args: string[]): CommandOutcome {
  const before = process.cwd();
  process.chdir(root);
  try {
    return run(args);
  } finally {
    process.chdir(before);
  }
}

/** Every file of the folder with its content and modification time. */
export function snapshot(root: string): Record<string, string> {
  const entries = readdirSync(root, { recursive: true, encoding: "utf8" }).sort();
  return Object.fromEntries(
    entries.map((name) => {
      const stat = statSync(join(root, name));
      return [name, stat.isDirectory() ? "directory" : `${stat.mtimeMs} ${readFileSync(join(root, name), "utf8")}`];
    }),
  );
}
