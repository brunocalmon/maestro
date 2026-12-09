import { resolve } from "node:path";
import { closeTask } from "./close.js";
import { openTask } from "./open.js";
import { taskLabel, tmpClean, tmpNew, USAGE_TASK_TMP } from "./tmp.js";
import type { Outcome, TaskOptions } from "./shell.js";

export const USAGE_TASK_OPEN =
  'usage: maestro task open --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main]\n\n' +
  "Run in the primary repository. The branch name is validated first (A0), then steps A1-A6, stopping\n" +
  "at the first FAIL: on the default branch, equal to origin, clean, verify passes, then creates the\n" +
  "worktree and confirms it. A failure at A6 leaves the worktree and branch and prints how to remove them.\n" +
  "Without --verify, `npm run verify` is used when package.json has that script.";
export const USAGE_TASK_CLOSE =
  'usage: maestro task close --branch <name> --worktree <path> [--verify "<cmd>"] [--default-branch main] [--allow-ignored <path>]...\n\n' +
  "Run in the primary repository. Steps F1, F1b (preflight), F2-F6, stopping at the first FAIL: branch merged (and checked\n" +
  "out in --worktree), a preflight of the checks that do not depend on the merge (worktree clean and\n" +
  "pushed with no ignored files, primary clean, path guards, merged into origin), default branch fast-forwarded, verify passes, branch merged into\n" +
  "origin, then removes the worktree and branch (never forced), and confirms a single\n" +
  "healthy default branch, then F6 removes the temporary directories carrying the label of the branch (`tmp new --branch`).\n" +
  "A worktree under .claude/worktrees/ (even through a symlink) is never removed.\n\n" +
  "--allow-ignored <path>  (repeatable) names a top-level ignored path of the worktree, as `git status --porcelain --ignored`\n" +
  "  prints it (`node_modules` and `node_modules/` both work), that the removal may delete. The preflight refuses while any\n" +
  "  ignored path is not named, lists them and prints the ready command; a .env stays protected until named.\n" +
  "If the worktree directory and its registration are already gone (git worktree remove or prune) and the branch is merged,\n" +
  "close deletes only the branch (git branch -d) and cleans up the temporary directories.";
export const USAGE_TASK =
  "usage: maestro task <open|close|tmp> ...\n\n" +
  "  open    Start a task: verified default branch, then a new worktree.\n" +
  "  close   Finish a task: verified merge, then cleanup.\n" +
  "  tmp     A temporary root per project: `tmp new`, `tmp clean`.\n\n" +
  "Run `maestro task <open|close|tmp> --help` for either one's full usage.";

const FLAGS = ["branch", "worktree", "verify", "default-branch"];

/** Strict flag parse: every token must be a known `--flag value` pair, else a usage error; `--allow-ignored` (repeatable) is known to `close` only. */
function parse(args: readonly string[], close: boolean): TaskOptions | string {
  const known = new Set(close ? [...FLAGS, "allow-ignored"] : FLAGS);
  const f: Record<string, string> = {};
  const allowIgnored: string[] = [];
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i];
    const value = args[i + 1];
    if (flag === undefined || !flag.startsWith("--") || !known.has(flag.slice(2))) return `unrecognized: ${flag}`;
    if (value === undefined) return `missing value for ${flag}`;
    if (flag === "--allow-ignored") allowIgnored.push(value);
    else f[flag.slice(2)] = value;
  }
  if (!f.branch || !f.worktree) return "--branch and --worktree are required";
  const cwd = process.cwd();
  return { cwd, branch: f.branch, worktree: resolve(cwd, f.worktree), verify: f.verify, defaultBranch: f["default-branch"] ?? "main", allowIgnored };
}

/** `task tmp new [--label x | --branch b]` and `task tmp clean [--path d]`: strict, one optional flag each. */
function formatTmp(args: readonly string[], help: boolean): Outcome {
  const [action, ...rest] = args;
  if (help) return { output: USAGE_TASK_TMP, exitCode: 0 };
  const usageError = (why: string): Outcome => ({ output: `${USAGE_TASK_TMP}\n\n${why}`, exitCode: 2 });
  if (action !== "new" && action !== "clean") return usageError("expected `new` or `clean`");
  if (rest.length === 0) return action === "new" ? tmpNew(process.cwd()) : tmpClean(process.cwd());
  const [flag, value] = rest;
  const allowed = action === "new" ? ["--label", "--branch"] : ["--path"];
  if (rest.length !== 2 || flag === undefined || !allowed.includes(flag) || value === undefined) return usageError(`unrecognized arguments: ${rest.join(" ")}`);
  if (action === "clean") return tmpClean(process.cwd(), value);
  return tmpNew(process.cwd(), flag === "--branch" ? taskLabel(value) : value);
}

export function formatTask(args: readonly string[]): Outcome {
  const [sub, ...rest] = args;
  const help = args.some((a) => a === "--help" || a === "-h");
  if (sub === "tmp") return formatTmp(rest.filter((a) => a !== "--help" && a !== "-h"), help);
  if (sub !== "open" && sub !== "close") return { output: USAGE_TASK, exitCode: help ? 0 : 2 };
  const usage = sub === "open" ? USAGE_TASK_OPEN : USAGE_TASK_CLOSE;
  if (help) return { output: usage, exitCode: 0 };
  const parsed = parse(rest, sub === "close");
  if (typeof parsed === "string") return { output: `${usage}\n\n${parsed}`, exitCode: 2 };
  return sub === "open" ? openTask(parsed) : closeTask(parsed);
}
