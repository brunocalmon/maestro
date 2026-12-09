import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";

export interface TaskOptions {
  /** The primary repository the command runs in. */
  cwd: string;
  branch: string;
  worktree: string;
  /** The verify command; undefined means "use `npm run verify` if package.json has it". */
  verify?: string | undefined;
  defaultBranch: string;
  /** `close` only: the top-level ignored paths of the worktree the human allowed to be deleted. */
  allowIgnored?: readonly string[] | undefined;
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

/** Variables that would point git at another repository than the one in `cwd`. */
const GIT_LOCATION_VARIABLES = ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE", "GIT_PREFIX"];

/** The environment of a child: ours, without any inherited repository location. */
export function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const name of GIT_LOCATION_VARIABLES) delete env[name];
  return env;
}

/** Runs one real program (git, gh), never through a shell, so a branch or path can't be reinterpreted. It runs without an inherited repository location. */
export function exec(cwd: string, bin: string, args: readonly string[]): Run {
  const env = cleanEnv();
  const r = spawnSync(bin, [...args], { cwd, encoding: "utf8", env });
  return { status: r.status ?? 1, stdout: (r.stdout ?? "").trim(), stderr: (r.stderr ?? "").trim() };
}

export const git = (cwd: string, ...args: string[]): Run => exec(cwd, "git", args);

export const ok = (id: string, what: string): Step => ({ ok: true, line: `OK ${id} ${what}` });
export const fail = (id: string, why: string): Step => ({ ok: false, line: `FAIL ${id} ${why}` });
/** A finding that is reported but does not stop or fail anything. */
export const warn = (id: string, why: string): Step => ({ ok: true, line: `WARN ${id} ${why}` });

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

/** Runs the verify command in `cwd`, without an inherited repository location; the command is the caller's own text, so it goes through `sh -c`. */
export function runVerify(cwd: string, command: string): boolean {
  return spawnSync("sh", ["-c", command], { cwd, env: cleanEnv(), stdio: ["ignore", "ignore", "ignore"] }).status === 0;
}

/** `[ahead, behind]` of `branch` against `origin/<branch>`, or null when it can't be read. */
export function aheadBehind(cwd: string, branch: string): [number, number] | null {
  const r = git(cwd, "rev-list", "--left-right", "--count", `${branch}...origin/${branch}`);
  if (r.status !== 0) return null;
  const [a, b] = r.stdout.split(/\s+/).map(Number);
  return a === undefined || b === undefined || Number.isNaN(a) || Number.isNaN(b) ? null : [a, b];
}

/** `path` with every symlink resolved; for a path that does not exist yet, its nearest existing ancestor is resolved and the rest is appended. */
export function realPath(path: string): string {
  let current = resolve(path);
  const rest: string[] = [];
  for (;;) {
    try {
      return join(realpathSync(current), ...rest.reverse());
    } catch {
      const parent = dirname(current);
      if (parent === current) return resolve(path);
      rest.push(basename(current));
      current = parent;
    }
  }
}

/** True when `child` is `parent` or lies below it; both must already be resolved. */
export function isInside(child: string, parent: string): boolean {
  return child === parent || child.startsWith(parent.endsWith(sep) ? parent : parent + sep);
}
