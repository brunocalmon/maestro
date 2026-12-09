import { chmodSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { runSetup } from "../src/setup/run";
import { claudeEnv } from "./helpers-hooks";
import { runScript, type RunResult } from "./helpers-shell-guards";

export const GIT_ENV = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };

export const git = (dir: string, ...args: string[]): string =>
  execFileSync("git", args, { cwd: dir, encoding: "utf8", env: { ...process.env, ...GIT_ENV }, stdio: ["ignore", "pipe", "ignore"] });

export const temporary = (prefix: string): string => realpathSync(mkdtempSync(join(tmpdir(), prefix)));

export function write(path: string, content: string): string {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  return path;
}

export const index = (status: string): string => `---\nstatus: ${status}\n---\n# Ticket\n`;

/** A repository on `main` with one commit. */
export function repository(prefix = "guards-repo-"): string {
  const root = temporary(prefix);
  git(root, "init", "-q", "-b", "main");
  write(join(root, "src", "a.ts"), "export const a = 1;\n");
  git(root, "add", ".");
  git(root, "commit", "-q", "-m", "init");
  return root;
}

export function worktree(root: string, branch: string): string {
  const path = join(temporary("guards-wt-"), "tree");
  git(root, "worktree", "add", "-q", path, "-b", branch);
  return path;
}

export const setWorkflow = (root: string, yaml: string): string => write(join(root, ".maestro", "config.yaml"), yaml);
export const ENABLED = "workflow:\n  enabled: true\n";

/** A repository configured by a real `setup`, with the workflow then turned on. */
export function configuredProject(): string {
  const root = repository("guards-project-");
  mkdirSync(join(root, ".claude"), { recursive: true });
  runSetup({ env: claudeEnv, root, write: true });
  setWorkflow(root, ENABLED);
  return root;
}

export const installed = (project: string, name: string): string => join(project, ".maestro", "hooks", `${name}.sh`);

/** Runs the installed script of `name` as the session in `cwd` would. */
export function fire(
  project: string,
  name: string,
  tool: string,
  input: Record<string, unknown>,
  cwd: string = project,
  env: Record<string, string> = {},
): RunResult {
  return runScript(installed(project, name), { session_id: "s", cwd, tool_name: tool, tool_input: input }, project, env);
}

export function executableFile(name: string, content: string): string {
  const path = write(join(temporary("guards-bin-"), name), `#!/bin/sh\n${content}\n`);
  chmodSync(path, 0o755);
  return path;
}
