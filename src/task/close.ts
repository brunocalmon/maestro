import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { aheadBehind, exec, fail, git, ok, resolveVerify, runSteps, runVerify, type Outcome, type Step, type TaskOptions } from "./shell.js";

/** True when `gh` says the pull request of `branch` is MERGED; false when `gh` is absent or says anything else. */
function ghSaysMerged(cwd: string, branch: string): boolean {
  const r = exec(cwd, "gh", ["pr", "view", branch, "--json", "state"]);
  if (r.status !== 0) return false;
  try {
    return (JSON.parse(r.stdout) as { state?: string }).state === "MERGED";
  } catch {
    return false;
  }
}

/** `maestro task close`: the deterministic end of a task, F1-F5, stopping at the first FAIL. */
export function closeTask(o: TaskOptions): Outcome {
  const d = o.defaultBranch;
  const wt = resolve(o.cwd, o.worktree);
  const gone = !existsSync(wt);
  return runSteps([
    () => {
      const f = git(o.cwd, "fetch", "origin");
      if (f.status !== 0) return fail("F1", `git fetch failed (${f.stderr}); check the network and the origin remote`);
      if (git(o.cwd, "rev-parse", "--verify", "--quiet", `refs/heads/${o.branch}`).status !== 0) {
        return fail("F1", `branch "${o.branch}" does not exist locally; nothing to close`);
      }
      if (git(o.cwd, "merge-base", "--is-ancestor", o.branch, `origin/${d}`).status === 0) return ok("F1", `${o.branch} is merged into origin/${d}`);
      if (ghSaysMerged(o.cwd, o.branch)) return ok("F1", `${o.branch} is recorded as MERGED by gh`);
      return fail("F1", `${o.branch} is not merged into origin/${d}; finish the pull request first, nothing was cleaned`);
    },
    () => {
      const cur = git(o.cwd, "rev-parse", "--abbrev-ref", "HEAD").stdout;
      if (cur !== d) return fail("F2", `current branch is "${cur}", not ${d}; run \`git switch ${d}\` in the primary repository`);
      const m = git(o.cwd, "merge", "--ff-only", `origin/${d}`);
      return m.status === 0 ? ok("F2", `${d} fast-forwarded to origin/${d}`) : fail("F2", `cannot fast-forward ${d} (${m.stderr}); resolve the divergence by hand, nothing was cleaned`);
    },
    () => {
      const cmd = resolveVerify(o.cwd, o.verify);
      if (cmd === null) return fail("F3", "no verify command: package.json has no `verify` script; pass --verify \"<cmd>\"");
      return runVerify(o.cwd, cmd)
        ? ok("F3", `verify passed on updated ${d} (${cmd})`)
        : fail(
            "F3",
            `\`${cmd}\` fails on updated ${d}; no cleanup was made. ` +
              "find out whether the defect came from this branch or from elsewhere, open an issue (`gh issue create`), record the origin and the priority",
          );
    },
    (): Step | Step[] => {
      if (wt === resolve(o.cwd)) return fail("F4", "the worktree path is the primary repository; refusing");
      if (wt.includes("/.claude/worktrees/") || wt.endsWith("/.claude/worktrees")) {
        return fail("F4", `"${wt}" is under .claude/worktrees/, which is never removed by this command`);
      }
      const steps: Step[] = [];
      if (gone) {
        git(o.cwd, "worktree", "prune");
        steps.push(ok("F4", `worktree directory ${wt} is already gone; stale registration pruned`));
      } else {
        if (git(wt, "status", "--porcelain").stdout !== "") return fail("F4", "worktree is dirty; commit or discard its changes, nothing was removed");
        const unpushed = git(wt, "rev-list", "HEAD", "--not", "--remotes", "--count").stdout;
        if (unpushed !== "0") return fail("F4", `worktree has ${unpushed} unpushed commit(s); push them, nothing was removed`);
        const rm = git(o.cwd, "worktree", "remove", wt);
        if (rm.status !== 0) return fail("F4", `git worktree remove failed: ${rm.stderr}`);
      }
      const del = git(o.cwd, "branch", "-d", o.branch);
      if (del.status !== 0) return [...steps, fail("F4", `git branch -d refused (${del.stderr}); inspect the branch by hand, it is never force-deleted`)];
      git(o.cwd, "worktree", "prune");
      return [...steps, ok("F4", `worktree removed, branch ${o.branch} deleted, registrations pruned`)];
    },
    () => {
      if (git(o.cwd, "branch", "--list", o.branch).stdout !== "") return fail("F5", `branch ${o.branch} still exists`);
      if (existsSync(wt)) return fail("F5", `path ${wt} still exists`);
      if (/^prunable/m.test(git(o.cwd, "worktree", "list", "--porcelain").stdout)) return fail("F5", "a prunable worktree registration remains; run `git worktree prune`");
      const ab = aheadBehind(o.cwd, d);
      if (ab === null || ab[0] !== 0 || ab[1] !== 0) return fail("F5", `${d} does not equal origin/${d}`);
      if (git(o.cwd, "status", "--porcelain").stdout !== "") return fail("F5", "working tree is not clean");
      return ok("F5", `single healthy ${d}`);
    },
  ]);
}
