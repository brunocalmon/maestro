import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface TaskOptions {
  /** The primary repository the command runs in. */
  cwd: string;
  branch: string;
  worktree: string;
  /** The verify command; undefined means "use `npm run verify` if package.json has it". */
  verify?: string | undefined;
  defaultBranch: string;
}

export interface Step {
  ok: boolean;
  line: string;
}

export interface Outcome {
  output: string;
  exitCode: number;
}

export interface Run {
  status: number;
  stdout: string;
  stderr: string;
}

/** Runs one real program, never through a shell, so a branch or path can't be reinterpreted. */
export function exec(cwd: string, bin: string, args: readonly string[]): Run {
  const r = spawnSync(bin, [...args], { cwd, encoding: "utf8" });
  return { status: r.status ?? 1, stdout: (r.stdout ?? "").trim(), stderr: (r.stderr ?? "").trim() };
}

export const git = (cwd: string, ...args: string[]): Run => exec(cwd, "git", args);

export const ok = (id: string, what: string): Step => ({ ok: true, line: `OK ${id} ${what}` });
export const fail = (id: string, why: string): Step => ({ ok: false, line: `FAIL ${id} ${why}` });

/** Runs steps in order, one line each, stopping at the first FAIL. */
export function runSteps(steps: readonly (() => Step | Step[])[]): Outcome {
  const lines: string[] = [];
  for (const step of steps) {
    const result = step();
    for (const s of Array.isArray(result) ? result : [result]) {
      lines.push(s.line);
      if (!s.ok) return { output: lines.join("\n"), exitCode: 1 };
    }
  }
  return { output: lines.join("\n"), exitCode: 0 };
}

/** The verify command to run: the one given, else `npm run verify` when package.json declares it, else none. */
export function resolveVerify(cwd: string, given: string | undefined): string | null {
  if (given !== undefined) return given;
  const pkg = join(cwd, "package.json");
  if (!existsSync(pkg)) return null;
  try {
    const scripts = (JSON.parse(readFileSync(pkg, "utf8")) as { scripts?: Record<string, string> }).scripts;
    return scripts?.verify !== undefined ? "npm run verify" : null;
  } catch {
    return null;
  }
}

/** Runs the verify command in `cwd`; the command is the caller's own text, so it goes through `sh -c`. */
export function runVerify(cwd: string, command: string): boolean {
  return spawnSync("sh", ["-c", command], { cwd, stdio: ["ignore", "ignore", "ignore"] }).status === 0;
}

/** `[ahead, behind]` of `branch` against `origin/<branch>`, or null when it can't be read. */
export function aheadBehind(cwd: string, branch: string): [number, number] | null {
  const r = git(cwd, "rev-list", "--left-right", "--count", `${branch}...origin/${branch}`);
  if (r.status !== 0) return null;
  const [a, b] = r.stdout.split(/\s+/).map(Number);
  return a === undefined || b === undefined || Number.isNaN(a) || Number.isNaN(b) ? null : [a, b];
}
