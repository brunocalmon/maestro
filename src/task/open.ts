import { existsSync, lstatSync } from "node:fs";
import { aheadBehind, fail, git, isInside, ok, realPath, resolveVerify, runSteps, runVerify, type Outcome, type Step, type TaskOptions } from "./shell.js";

/** The branch name and the path, checked before anything runs (and before the long verify), so a bad one fails at once. */
function validateInput(o: TaskOptions): Step | null {
  const refusedName = o.branch.startsWith("-") || o.branch === "@" || o.branch.startsWith("refs/");
  const name = refusedName ? { status: 1 } : git(o.cwd, "check-ref-format", "--branch", o.branch);
  if (name.status !== 0) return fail("A0", `"${o.branch}" is not a valid branch name; nothing was created`);
  const primary = realPath(o.cwd);
  const target = realPath(o.worktree);
  if (target === primary || isInside(primary, target)) return fail("A0", `"${o.worktree}" is the primary repository or a parent of it; nothing was created`);
  if (isInside(target, primary)) return fail("A0", `"${o.worktree}" resolves to ${target}, inside the primary repository; choose a path outside it; nothing was created`);
  return null;
}

/** True when anything is at `path`, a dangling symlink included (`existsSync` follows the link and says false). */
function pathTaken(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

/** `maestro task open`: the deterministic start of a task, A1-A6, stopping at the first FAIL. */
export function openTask(o: TaskOptions): Outcome {
  const d = o.defaultBranch;
  const invalid = validateInput(o);
  if (invalid !== null) return { output: invalid.line, exitCode: 1 };
  /** What a failure after A5 must say: the worktree and the branch exist and stay. */
  const leftBehind = `the worktree ${o.worktree} and branch ${o.branch} were created and remain; remove them with \`git worktree remove ${o.worktree}\` then \`git branch -d ${o.branch}\``;
  return runSteps([
    () => {
      const cur = git(o.cwd, "rev-parse", "--abbrev-ref", "HEAD").stdout;
      return cur === d ? ok("A1", `on the default branch ${d}`) : fail("A1", `current branch is "${cur}", not ${d}; run \`git switch ${d}\` in the primary repository`);
    },
    () => {
      const f = git(o.cwd, "fetch", "origin");
      if (f.status !== 0) return fail("A2", `git fetch failed (${f.stderr}); check the network and the origin remote`);
      const ab = aheadBehind(o.cwd, d);
      if (ab === null) return fail("A2", `cannot compare ${d} with origin/${d}; check that origin has a ${d} branch`);
      const [ahead, behind] = ab;
      if (ahead > 0) return fail("A2", `${d} is ${ahead} ahead of origin/${d}; push or resolve it, a task never starts from unpushed work`);
      if (behind > 0) return fail("A2", `${d} is ${behind} behind origin/${d}; fast-forward with \`git merge --ff-only origin/${d}\` and run again`);
      return ok("A2", `${d} equals origin/${d} (0 ahead, 0 behind)`);
    },
    () => {
      const s = git(o.cwd, "status", "--porcelain");
      return s.stdout === "" ? ok("A3", "working tree clean") : fail("A3", "working tree is not clean; commit, stash or discard the changes first");
    },
    () => {
      const cmd = resolveVerify(o.cwd, o.verify);
      if (cmd === null) return fail("A4", "no verify command: package.json has no `verify` script; pass --verify \"<cmd>\"");
      return runVerify(o.cwd, cmd)
        ? ok("A4", `verify passed on ${d} (${cmd})`)
        : fail("A4", `main is not healthy: \`${cmd}\` fails on ${d}; do not start the task, record a follow-up issue (\`gh issue create\`) for it`);
    },
    () => {
      if (git(o.cwd, "rev-parse", "--verify", "--quiet", `refs/heads/${o.branch}`).status === 0) {
        return fail("A5", `branch "${o.branch}" already exists; choose another name or finish that task`);
      }
      if (pathTaken(o.worktree)) return fail("A5", `path "${o.worktree}" already exists; choose another path`);
      const w = git(o.cwd, "worktree", "add", o.worktree, "-b", o.branch, d);
      if (w.status === 0) return ok("A5", `worktree ${o.worktree} created on new branch ${o.branch}`);
      // `git worktree add -b` may have created the branch before failing; it is empty (equal to the default branch), so remove it and a retry works.
      if (git(o.cwd, "rev-parse", "--verify", "--quiet", `refs/heads/${o.branch}`).status !== 0) return fail("A5", `git worktree add failed: ${w.stderr}; nothing was created`);
      const del = git(o.cwd, "branch", "-d", o.branch);
      return del.status === 0
        ? fail("A5", `git worktree add failed: ${w.stderr}; the branch ${o.branch} it had created was removed again, nothing remains`)
        : fail("A5", `git worktree add failed: ${w.stderr}; the branch ${o.branch} it had created remains (${del.stderr}); remove it with \`git branch -d ${o.branch}\``);
    },
    () => {
      const bad = (why: string): Step => fail("A6", `${why}; ${leftBehind}`);
      if (!existsSync(o.worktree)) return bad("the worktree path does not exist after creation");
      const branch = git(o.worktree, "rev-parse", "--abbrev-ref", "HEAD").stdout;
      if (branch !== o.branch) return bad(`worktree is on "${branch}", expected ${o.branch}`);
      if (git(o.worktree, "rev-parse", "HEAD").stdout !== git(o.cwd, "rev-parse", d).stdout) return bad(`worktree HEAD differs from ${d}`);
      if (git(o.worktree, "status", "--porcelain").stdout !== "") return bad("worktree is not clean");
      return ok("A6", `worktree on ${o.branch}, HEAD equals ${d}, tree clean`);
    },
  ]);
}
