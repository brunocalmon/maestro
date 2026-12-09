import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { cleanTaskDirectories } from "./tmp.js";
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

/** `maestro task close`: the deterministic end of a task, F1, F1b (preflight), F2-F6, stopping at the first FAIL. */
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
    () => preflight(o, wt, gone) ?? ok("F1b", "preflight: every check that does not depend on the fast-forward passed, nothing removed yet"),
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
      const steps: Step[] = [];
      if (gone) {
        const registered = registrationAt(registrations(o.cwd) ?? [], wt) !== undefined;
        if (registered) git(o.cwd, "worktree", "prune"); // global, but the preflight proved this task's is the only prunable registration; never run when it is already gone
        steps.push(ok("F4", `worktree directory ${wt} is already gone; ${registered ? "stale registration pruned" : "no registration left to prune"}`));
      } else {
        const rm = git(o.cwd, "worktree", "remove", wt);
        if (rm.status !== 0) return fail("F4", `git worktree remove failed (${rm.stderr}); nothing was removed by this command`);
        steps.push(ok("F4", `worktree ${wt} removed`));
      }
      const del = git(o.cwd, "branch", "-d", o.branch);
      if (del.status !== 0) {
        return [...steps, fail("F4", `git branch -d refused (${del.stderr}) after the worktree was removed; inspect the branch by hand, it is never force-deleted`)];
      }
      return [...steps, ok("F4", `branch ${o.branch} deleted`)];
    },
    () => confirmSingleHealthy(o.cwd, o.branch, wt, d),
    () => temporaryFiles(o.cwd, o.branch),
  ]);
}

const withoutSlash = (p: string): string => p.replace(/\/+$/, "");

interface Registration {
  path: string;
  branch: string | undefined;
  prunable: boolean;
}

/** The registrations of `git worktree list --porcelain`; null when git cannot list. */
function registrations(cwd: string): Registration[] | null {
  const list = git(cwd, "worktree", "list", "--porcelain");
  if (list.status !== 0) return null;
  const out: Registration[] = [];
  for (const block of list.stdout.split(/\n\n+/)) {
    const lines = block.split("\n");
    const path = lines.find((l) => l.startsWith("worktree "))?.slice("worktree ".length);
    if (path === undefined) continue;
    const branch = lines.find((l) => l.startsWith("branch refs/heads/"))?.slice("branch refs/heads/".length);
    out.push({ path, branch, prunable: lines.some((l) => l.startsWith("prunable")) });
  }
  return out;
}

/** The registration at `wt` (as given or resolved), if any. */
function registrationAt(all: readonly Registration[], wt: string): Registration | undefined {
  const paths = new Set([wt, realPath(wt)]);
  return all.find((r) => paths.has(r.path));
}

/** Every check that does not depend on the merge, run before F2 and F3 so a refusal leaves the default branch untouched; null when all pass, else the FAIL that says nothing was removed. */
function preflight(o: TaskOptions, wt: string, gone: boolean): Step | null {
  const d = o.defaultBranch;
  const refuse = (why: string): Step => fail("F1b", `${why}; nothing was removed`);
  const primary = realPath(o.cwd);
  const target = realPath(wt);
  if (target === primary) return refuse("the worktree path is the primary repository");
  if (isInside(primary, target)) return refuse(`"${wt}" is a parent of the primary repository`);
  for (const dir of [join(primary, ".claude", "worktrees"), realPath(join(o.cwd, ".claude", "worktrees"))]) {
    if (isInside(target, dir)) return refuse(`"${wt}" resolves to ${target}, under .claude/worktrees/, which is never removed by this command`);
  }
  if (gone) {
    const all = registrations(o.cwd);
    if (all === null) return refuse(`cannot list the worktrees: git failed; check the path "${wt}"`);
    const at = registrationAt(all, wt);
    const others = all.filter((r) => r.prunable && r !== at).map((r) => r.path);
    const elsewhere = all.find((r) => r.branch === o.branch && r !== at);
    if (at !== undefined && at.branch !== o.branch) return refuse(`no such worktree registered: "${wt}" is registered for ${at.branch ?? "another branch"}, not ${o.branch}; check the path`);
    if (at === undefined && elsewhere !== undefined) return refuse(`no such worktree registered: "${wt}" does not exist and is no registration, and ${o.branch} is checked out in ${elsewhere.path}; check the path`);
    if (at !== undefined && others.length > 0) {
      return refuse(
        `other stale registration(s) exist (${others.join(", ")}); \`git worktree prune\` would drop them together with this task's, and close still finishes afterwards. ` +
          "If they are dead, run it and close again; if their directories are on a disk that is only unmounted, mount it first",
      );
    }
  }
  if (!gone) {
    const on = git(wt, "rev-parse", "--abbrev-ref", "HEAD");
    if (on.status !== 0 || on.stdout !== o.branch) return refuse(`the worktree is on "${on.stdout}", not ${o.branch}`);
    const status = git(wt, "status", "--porcelain", "--ignored");
    if (status.status !== 0) return refuse(`cannot read the worktree status: git failed (${status.stderr})`);
    const lines = status.stdout.split("\n").filter((l) => l !== "");
    if (lines.some((l) => !l.startsWith("!! "))) return refuse("worktree is dirty; commit or discard its changes");
    const named = new Set((o.allowIgnored ?? []).map(withoutSlash));
    const unnamed = lines.map((l) => l.slice(3)).filter((p) => !named.has(withoutSlash(p)));
    if (unnamed.length > 0) {
      const flags = unnamed.map((p) => `--allow-ignored ${withoutSlash(p)}`).join(" ");
      return refuse(
        `worktree holds ${unnamed.length} ignored path(s) that git worktree remove would delete (${unnamed.join(", ")}); ` +
          `if they are disposable, run: maestro task close --branch ${o.branch} --worktree ${wt} ${flags}`,
      );
    }
    const unpushed = git(wt, "rev-list", "HEAD", "--not", "--remotes", "--count");
    if (unpushed.status !== 0) return refuse(`cannot count unpushed commits: git failed (${unpushed.stderr})`);
    if (unpushed.stdout !== "0") return refuse(`worktree has ${unpushed.stdout} unpushed commit(s); push them`);
  }
  const primaryStatus = git(o.cwd, "status", "--porcelain");
  if (primaryStatus.status !== 0) return refuse(`cannot read the primary repository status: git failed (${primaryStatus.stderr})`);
  if (primaryStatus.stdout !== "") return refuse("primary repository is not clean; commit or discard its changes");
  // F2 only fast-forwards the default branch to origin/<d>, so "ancestor of origin/<d>" decides, before anything moves, whether `git branch -d` will accept it
  if (git(o.cwd, "merge-base", "--is-ancestor", o.branch, `origin/${d}`).status !== 0) {
    return refuse(
      `${o.branch} is not an ancestor of origin/${d} (a squash merge accepted by gh lands here), so git branch -d would refuse; ` +
        "confirm the work is in the default branch, then remove the worktree and the branch by hand",
    );
  }
  return null;
}

/** F5: a single healthy default branch, after the cleanup. */
export function confirmSingleHealthy(cwd: string, branch: string, wt: string, d: string): Step {
  if (git(cwd, "branch", "--list", branch).stdout !== "") return fail("F5", `branch ${branch} still exists`);
  if (existsSync(wt)) return fail("F5", `path ${wt} still exists`);
  if (registrationAt(registrations(cwd) ?? [], wt)?.prunable === true) return fail("F5", "a prunable worktree registration remains for this task's path; run `git worktree prune`");
  const ab = aheadBehind(cwd, d);
  if (ab === null || ab[0] !== 0 || ab[1] !== 0) return fail("F5", `${d} does not equal origin/${d}`);
  if (git(cwd, "status", "--porcelain").stdout !== "") return fail("F5", "working tree is not clean");
  return ok("F5", `single healthy ${d}`);
}

/** F6, after everything else so a cleanup problem never blocks the branch and worktree cleanup; a failure undoes nothing and says what remains. */
function temporaryFiles(cwd: string, branch: string): Step {
  const r = cleanTaskDirectories(cwd, branch);
  return r.ok
    ? ok("F6", `temporary files removed (${r.count})`)
    : fail("F6", `${r.why}; the branch and worktree cleanup stands, what remains is under the project temporary root: run \`maestro task tmp clean\` after fixing the cause`);
}
