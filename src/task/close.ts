import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { aheadBehind, exec, fail, git, isInside, ok, realPath, resolveVerify, runSteps, runVerify, type Outcome, type Step, type TaskOptions } from "./shell.js";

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
      if (!gone) {
        const on = git(wt, "rev-parse", "--abbrev-ref", "HEAD");
        if (on.status !== 0 || on.stdout !== o.branch) {
          return fail("F1", `the worktree ${wt} is on "${on.status === 0 ? on.stdout : `?? (${on.stderr})`}", not ${o.branch}; refusing, nothing was removed`);
        }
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
      const refusal = preflight(o, wt, gone);
      if (refusal !== null) return refusal;
      const steps: Step[] = [];
      if (gone) {
        git(o.cwd, "worktree", "prune");
        steps.push(ok("F4", `worktree directory ${wt} is already gone; stale registration pruned`));
      } else {
        const rm = git(o.cwd, "worktree", "remove", wt);
        if (rm.status !== 0) return fail("F4", `git worktree remove failed (${rm.stderr}); nothing was removed by this command`);
        steps.push(ok("F4", `worktree ${wt} removed`));
      }
      const del = git(o.cwd, "branch", "-d", o.branch);
      if (del.status !== 0) {
        return [...steps, fail("F4", `git branch -d refused (${del.stderr}) after the worktree was removed; inspect the branch by hand, it is never force-deleted`)];
      }
      git(o.cwd, "worktree", "prune");
      return [...steps, ok("F4", `branch ${o.branch} deleted, registrations pruned`)];
    },
    () => confirmSingleHealthy(o.cwd, o.branch, wt, d),
  ]);
}

/** Every check that must pass before anything is removed; null when all pass, else the FAIL that says nothing was removed. */
function preflight(o: TaskOptions, wt: string, gone: boolean): Step | null {
  const d = o.defaultBranch;
  const refuse = (why: string): Step => fail("F4", `${why}; nothing was removed`);
  const primary = realPath(o.cwd);
  const target = realPath(wt);
  if (target === primary) return refuse("the worktree path is the primary repository");
  if (isInside(primary, target)) return refuse(`"${wt}" is a parent of the primary repository`);
  for (const dir of [join(primary, ".claude", "worktrees"), realPath(join(o.cwd, ".claude", "worktrees"))]) {
    if (isInside(target, dir)) return refuse(`"${wt}" resolves to ${target}, under .claude/worktrees/, which is never removed by this command`);
  }
  if (!gone) {
    const on = git(wt, "rev-parse", "--abbrev-ref", "HEAD");
    if (on.status !== 0 || on.stdout !== o.branch) return refuse(`the worktree is on "${on.stdout}", not ${o.branch}`);
    const status = git(wt, "status", "--porcelain");
    if (status.status !== 0) return refuse(`cannot read the worktree status: git failed (${status.stderr})`);
    if (status.stdout !== "") return refuse("worktree is dirty; commit or discard its changes");
    const unpushed = git(wt, "rev-list", "HEAD", "--not", "--remotes", "--count");
    if (unpushed.status !== 0) return refuse(`cannot count unpushed commits: git failed (${unpushed.stderr})`);
    if (unpushed.stdout !== "0") return refuse(`worktree has ${unpushed.stdout} unpushed commit(s); push them`);
  }
  const primaryStatus = git(o.cwd, "status", "--porcelain");
  if (primaryStatus.status !== 0) return refuse(`cannot read the primary repository status: git failed (${primaryStatus.stderr})`);
  if (primaryStatus.stdout !== "") return refuse("primary repository is not clean; commit or discard its changes");
  if (git(o.cwd, "merge-base", "--is-ancestor", o.branch, d).status !== 0) {
    return refuse(
      `${o.branch} is not an ancestor of ${d} (a squash merge accepted by gh lands here), so git branch -d would refuse; ` +
        "confirm the work is in the default branch, then remove the worktree and the branch by hand",
    );
  }
  return null;
}

/** F5: a single healthy default branch, after the cleanup. */
export function confirmSingleHealthy(cwd: string, branch: string, wt: string, d: string): Step {
  if (git(cwd, "branch", "--list", branch).stdout !== "") return fail("F5", `branch ${branch} still exists`);
  if (existsSync(wt)) return fail("F5", `path ${wt} still exists`);
  if (/^prunable/m.test(git(cwd, "worktree", "list", "--porcelain").stdout)) return fail("F5", "a prunable worktree registration remains; run `git worktree prune`");
  const ab = aheadBehind(cwd, d);
  if (ab === null || ab[0] !== 0 || ab[1] !== 0) return fail("F5", `${d} does not equal origin/${d}`);
  if (git(cwd, "status", "--porcelain").stdout !== "") return fail("F5", "working tree is not clean");
  return ok("F5", `single healthy ${d}`);
}
