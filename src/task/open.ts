import { existsSync } from "node:fs";
import { aheadBehind, fail, git, ok, resolveVerify, runSteps, runVerify, type Outcome, type TaskOptions } from "./shell.js";

/** `maestro task open`: the deterministic start of a task, A1-A6, stopping at the first FAIL. */
export function openTask(o: TaskOptions): Outcome {
  const d = o.defaultBranch;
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
      if (existsSync(o.worktree)) return fail("A5", `path "${o.worktree}" already exists; choose another path`);
      const w = git(o.cwd, "worktree", "add", o.worktree, "-b", o.branch, d);
      return w.status === 0 ? ok("A5", `worktree ${o.worktree} created on new branch ${o.branch}`) : fail("A5", `git worktree add failed: ${w.stderr}`);
    },
    () => {
      if (!existsSync(o.worktree)) return fail("A6", "the worktree path does not exist after creation");
      const branch = git(o.worktree, "rev-parse", "--abbrev-ref", "HEAD").stdout;
      if (branch !== o.branch) return fail("A6", `worktree is on "${branch}", expected ${o.branch}`);
      if (git(o.worktree, "rev-parse", "HEAD").stdout !== git(o.cwd, "rev-parse", d).stdout) return fail("A6", `worktree HEAD differs from ${d}`);
      if (git(o.worktree, "status", "--porcelain").stdout !== "") return fail("A6", "worktree is not clean");
      return ok("A6", `worktree on ${o.branch}, HEAD equals ${d}, tree clean`);
    },
  ]);
}
