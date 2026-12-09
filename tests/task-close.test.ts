import { afterEach, describe, expect, it } from "vitest";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { readdirSync, realpathSync } from "node:fs";
import { cleanTaskDirectories, taskLabel, tmpNew } from "../src/task/tmp";
import { run } from "../src/cli";
import { closeTask, confirmSingleHealthy } from "../src/task/close";
import { openTask } from "../src/task/open";
import { commitFile, git, makeTaskRepo, withEnv, withGhSayingMerged, type TaskRepo } from "./task-fixtures";

const lastLineOf = (s: string): string => s.split("\n").at(-1) ?? "";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());

/** Opens a task, does work in it, pushes the branch and merges it into origin/main (as a PR merge would). */
function mergedTask(): void {
  repo = makeTaskRepo();
  const o = openTask({ cwd: repo.project, branch: "feat/x", worktree: repo.worktree, verify: "true", defaultBranch: "main" });
  expect(o.exitCode).toBe(0);
  git(repo.worktree, "config", "user.email", "t@example.com");
  git(repo.worktree, "config", "user.name", "Test");
  commitFile(repo.worktree, "work.txt");
  git(repo.worktree, "push", "-u", "origin", "feat/x");
  git(repo.other, "fetch", "origin");
  git(repo.other, "checkout", "main");
  git(repo.other, "merge", "--no-ff", "origin/feat/x", "-m", "merge feat/x");
  git(repo.other, "push", "origin", "main");
}

const close = (verify = "true", extra: Partial<Parameters<typeof closeTask>[0]> = {}) =>
  closeTask({ cwd: repo.project, branch: "feat/x", worktree: repo.worktree, verify, defaultBranch: "main", ...extra });

describe("maestro task close", () => {
  it("fast-forwards, verifies, cleans up and ends with a single healthy main", () => {
    mergedTask();
    const r = close();
    expect(r.exitCode).toBe(0);
    expect(r.output).toMatch(/^OK F5 single healthy main$/m);
    expect(r.output.split("\n").at(-1)).toBe("OK F6 temporary files removed (0)");
    expect(existsSync(repo.worktree)).toBe(false);
    expect(git(repo.project, "branch", "--list", "feat/x")).toBe("");
    expect(git(repo.project, "rev-parse", "main")).toBe(git(repo.project, "rev-parse", "origin/main"));
    expect(git(repo.project, "worktree", "list", "--porcelain")).not.toMatch(/prunable/);
  });

  it("F1 fails when the branch is not merged, cleaning nothing", () => {
    mergedTask();
    commitFile(repo.worktree, "more.txt");
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1 /m);
    expect(existsSync(repo.worktree)).toBe(true);
    expect(git(repo.project, "branch", "--list", "feat/x")).not.toBe("");
  });

  it("F3 failing verify makes no cleanup and says to find the origin and open an issue", () => {
    mergedTask();
    const r = close("false");
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL F3 /);
    expect(r.output).toMatch(/find out whether the defect came from this branch or from elsewhere, open an issue \(`gh issue create`\), record the origin and the priority/);
    expect(existsSync(repo.worktree)).toBe(true);
    expect(git(repo.project, "branch", "--list", "feat/x")).not.toBe("");
  });

  it("R3-9: an F3 failure never reaches F6 and the temporary directory survives", () => {
    mergedTask();
    const tmp = join(repo.base, "tmp");
    mkdirSync(tmp);
    const dir = withEnv({ TMPDIR: tmp }, () => lastLineOf(tmpNew(repo.project, "feat-x").output));
    const r = withEnv({ TMPDIR: tmp }, () => close("false"));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F3 /m);
    expect(r.output).not.toMatch(/F6/);
    expect(existsSync(dir)).toBe(true);
  });

  it("R3-9: the step ids are printed in order, F1, F1b, F2, F3, F4, F5, F6", () => {
    mergedTask();
    const r = close();
    expect(r.exitCode).toBe(0);
    const ids = r.output.split("\n").map((l) => l.split(" ")[1]);
    expect([...new Set(ids)]).toEqual(["F1", "F1b", "F2", "F3", "F4", "F5", "F6"]);
    expect(ids).toEqual([...ids].sort());
  });

  it("F2 fails on a diverged local main and cleans nothing", () => {
    mergedTask();
    commitFile(repo.project, "diverge.txt");
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F2 /m);
    expect(existsSync(repo.worktree)).toBe(true);
  });

  it("F1b refuses a dirty worktree", () => {
    mergedTask();
    writeFileSync(join(repo.worktree, "dirty.txt"), "x");
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*dirty/m);
    expect(existsSync(repo.worktree)).toBe(true);
    expect(git(repo.project, "branch", "--list", "feat/x")).not.toBe("");
  });

  it("F1b refuses a worktree under .claude/worktrees/", () => {
    repo = makeTaskRepo();
    const wt = join(repo.project, ".claude", "worktrees", "w");
    mkdirSync(join(repo.project, ".claude", "worktrees"), { recursive: true });
    git(repo.project, "worktree", "add", wt, "-b", "feat/x", "main");
    const r = close("true", { worktree: wt });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*\.claude\/worktrees/m);
    expect(existsSync(wt)).toBe(true);
  });

  it("is idempotent when the worktree directory is already gone: prunes and deletes the merged branch", () => {
    mergedTask();
    rmSync(repo.worktree, { recursive: true, force: true });
    const r = close();
    expect(r.exitCode).toBe(0);
    expect(r.output).toMatch(/already gone/);
    expect(r.output).toMatch(/^OK F5 single healthy main$/m);
    expect(git(repo.project, "branch", "--list", "feat/x")).toBe("");
    expect(git(repo.project, "worktree", "list", "--porcelain")).not.toMatch(/prunable/);
  });
});

/** Nothing was removed: the worktree, the branch and the registration are all still there. */
function expectNothingRemoved(wt = repo.worktree, branch = "feat/x"): void {
  expect(existsSync(wt)).toBe(true);
  expect(git(repo.project, "branch", "--list", branch)).not.toBe("");
  expect(git(repo.project, "worktree", "list", "--porcelain")).toContain(wt);
}

describe("maestro task close: the preflight removes nothing on a refusal", () => {
  it("F1 fetch failure fails with the git error and touches nothing", () => {
    mergedTask();
    git(repo.project, "remote", "set-url", "origin", join(repo.base, "does-not-exist.git"));
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1 git fetch failed \([\s\S]+\)/m);
    expectNothingRemoved();
  });

  it("P1: a worktree on another branch is refused at F1 and neither worktree is removed", () => {
    mergedTask();
    const wt2 = join(repo.base, "wt2");
    git(repo.project, "worktree", "add", wt2, "-b", "feat/y", "main");
    const r = close("true", { worktree: wt2 });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1 .*feat\/y.*feat\/x/m);
    expectNothingRemoved(wt2, "feat/y");
    expectNothingRemoved(repo.worktree, "feat/x");
  });

  it("F3 without a verify command asks for --verify", () => {
    mergedTask();
    const r = close(undefined, { verify: undefined });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F3 .*--verify/m);
    expectNothingRemoved();
  });

  it("F1b refuses unpushed commits (gh says MERGED, the local commit is on no remote) and says nothing was removed", () => {
    mergedTask();
    git(repo.worktree, "config", "user.email", "t@example.com");
    commitFile(repo.worktree, "local-only.txt");
    const r = withGhSayingMerged(repo.base, () => close());
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b worktree has 1 unpushed commit\(s\).*nothing was removed/m);
    expectNothingRemoved();
  });

  it("F1b says so, with the git error, when git cannot count the unpushed commits", () => {
    repo = makeTaskRepo();
    openTask({ cwd: repo.project, branch: "feat/x", worktree: repo.worktree, verify: "true", defaultBranch: "main" });
    commitFile(repo.worktree, "w.txt");
    git(repo.worktree, "push", "-u", "origin", "feat/x");
    // git cannot prove the merge, so F1 asks gh; this gh stand-in answers MERGED and, after the fetch, plants a remote ref to a missing object:
    // only `git rev-list HEAD --not --remotes` in the F1b preflight trips on it
    const bin = join(repo.base, "plant-bin");
    mkdirSync(bin);
    const broken = join(repo.project, ".git", "refs", "remotes", "elsewhere");
    writeFileSync(join(bin, "gh"), `#!/bin/sh\nmkdir -p ${broken}\nprintf '%s\\n' ${"1".repeat(40)} > ${broken}/broken\necho '{"state":"MERGED"}'\n`);
    chmodSync(join(bin, "gh"), 0o755);
    const r = withEnv({ PATH: `${bin}:${process.env.PATH ?? ""}` }, () => close());
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b cannot count unpushed commits: git failed \([\s\S]+\)[\s\S]*nothing was removed/m);
    expect(r.output).not.toMatch(/has\s+unpushed/);
    expectNothingRemoved();
  });

  it("F1b refuses the primary repository itself", () => {
    repo = makeTaskRepo();
    const r = close("true", { branch: "main", worktree: repo.project });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*primary repository.*nothing was removed/m);
    expect(git(repo.project, "branch", "--list", "main")).not.toBe("");
  });

  it("F1b refuses a path that is a parent of the primary repository", () => {
    repo = makeTaskRepo();
    git(repo.base, "init", "-b", "feat/x");
    git(repo.base, "-c", "user.email=t@example.com", "-c", "user.name=T", "commit", "--allow-empty", "-m", "root");
    git(repo.project, "branch", "feat/x");
    const r = close("true", { worktree: repo.base });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*parent of the primary repository.*nothing was removed/m);
    expect(existsSync(repo.project)).toBe(true);
    expect(git(repo.project, "branch", "--list", "feat/x")).not.toBe("");
  });

  it("F1b refuses a dirty primary repository before removing anything", () => {
    mergedTask();
    writeFileSync(join(repo.project, "dirty-primary.txt"), "x");
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b primary repository is not clean.*nothing was removed/m);
    expectNothingRemoved();
  });

  it("F1b refuses a branch that is not merged into the local default (a squash merge accepted by gh) and removes nothing", () => {
    mergedTask();
    // replace the real merge by a squash merge: origin/main has the content, not the commits
    git(repo.other, "reset", "--hard", "HEAD~1");
    git(repo.other, "merge", "--squash", "origin/feat/x");
    git(repo.other, "commit", "-m", "squash feat/x");
    git(repo.other, "push", "--force", "origin", "main");
    const before = git(repo.project, "rev-parse", "main");
    const r = withGhSayingMerged(repo.base, () => close());
    expect(r.exitCode).toBe(1);
    expect(r.output).not.toMatch(/F2|F3/); // R3-8: decided in the preflight, before F2 moves the default branch
    expect(git(repo.project, "rev-parse", "main")).toBe(before);
    expect(r.output).toMatch(/^FAIL F1b .*not an ancestor of origin\/main.*nothing was removed/m);
    expectNothingRemoved();
  });

  it("P5: a symlink to a worktree under .claude/worktrees/ is refused and the worktree stays", () => {
    repo = makeTaskRepo();
    const real = join(repo.project, ".claude", "worktrees", "w");
    mkdirSync(join(repo.project, ".claude", "worktrees"), { recursive: true });
    git(repo.project, "worktree", "add", real, "-b", "feat/x", "main");
    const link = join(repo.base, "link");
    symlinkSync(real, link);
    const r = close("true", { worktree: link });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*\.claude\/worktrees.*nothing was removed/m);
    expectNothingRemoved(real);
  });

  it("F5: a path below a symlink to .claude/worktrees/ is refused too", () => {
    repo = makeTaskRepo();
    const dir = join(repo.project, ".claude", "worktrees");
    mkdirSync(dir, { recursive: true });
    git(repo.project, "worktree", "add", join(dir, "w"), "-b", "feat/x", "main");
    const linkDir = join(repo.base, "linkdir");
    symlinkSync(dir, linkDir);
    const r = close("true", { worktree: join(linkDir, "w") });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*\.claude\/worktrees.*nothing was removed/m);
    expectNothingRemoved(join(dir, "w"));
  });

  it("P7: an inherited GIT_DIR pointing to another repository does not redirect the close", () => {
    mergedTask();
    const r = withEnv({ GIT_DIR: join(repo.other, ".git"), GIT_WORK_TREE: repo.other }, () => close());
    expect(r.exitCode).toBe(0);
    expect(git(repo.project, "branch", "--list", "feat/x")).toBe("");
  });

  it("a second close after success exits 1 at F1: the branch no longer exists", () => {
    mergedTask();
    expect(close().exitCode).toBe(0);
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1 branch "feat\/x" does not exist locally/m);
  });
});

describe("maestro task close: F5 confirmation, each way it can fail", () => {
  const confirm = () => confirmSingleHealthy(repo.project, "feat/x", repo.worktree, "main");

  it("fails while the branch still exists", () => {
    mergedTask();
    rmSync(repo.worktree, { recursive: true, force: true });
    git(repo.project, "worktree", "prune");
    expect(confirm().line).toMatch(/^FAIL F5 branch feat\/x still exists/);
  });

  it("fails while the path still exists", () => {
    mergedTask();
    git(repo.worktree, "checkout", "--detach");
    git(repo.project, "branch", "-D", "feat/x");
    expect(confirm().line).toMatch(/^FAIL F5 path .* still exists/);
  });

  it("fails while a prunable registration remains", () => {
    mergedTask();
    git(repo.worktree, "checkout", "--detach");
    git(repo.project, "branch", "-D", "feat/x");
    rmSync(repo.worktree, { recursive: true, force: true });
    expect(confirm().line).toMatch(/^FAIL F5 a prunable worktree registration remains/);
  });

  it("fails when the default branch differs from origin", () => {
    repo = makeTaskRepo();
    commitFile(repo.project, "ahead.txt");
    expect(confirm().line).toMatch(/^FAIL F5 main does not equal origin\/main/);
  });

  it("fails when the primary working tree is not clean", () => {
    repo = makeTaskRepo();
    writeFileSync(join(repo.project, "stray.txt"), "x");
    expect(confirm().line).toMatch(/^FAIL F5 working tree is not clean/);
  });

  it("passes on a single healthy default branch", () => {
    repo = makeTaskRepo();
    expect(confirm().line).toBe("OK F5 single healthy main");
  });
});

describe("maestro task close: command line", () => {
  it("--help prints usage and exits 0; bad flags exit 2", () => {
    expect(run(["task", "close", "--help"]).exitCode).toBe(0);
    expect(run(["task", "close", "--bogus", "x", "--branch", "b", "--worktree", "w"]).exitCode).toBe(2);
    expect(run(["task", "close", "--worktree", "w"]).exitCode).toBe(2);
  });
});

describe("maestro task close: defects of round 2 (D3, D4, D6)", () => {
  it("D3: a typo path is a FAIL (no such worktree registered) and prunes nothing", () => {
    mergedTask();
    const stale = join(repo.base, "stale");
    git(repo.project, "worktree", "add", stale, "-b", "feat/stale", "main");
    rmSync(stale, { recursive: true, force: true });
    const r = close("true", { worktree: join(repo.base, "wt-typo") });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*no such worktree registered/m);
    expect(r.output).not.toMatch(/already gone/);
    expect(git(repo.project, "worktree", "list", "--porcelain")).toMatch(/prunable/);
    expect(existsSync(repo.worktree)).toBe(true);
    expect(git(repo.project, "branch", "--list", "feat/x")).not.toBe("");
  });

  it("D3: a prunable registration of that path but of another branch is a FAIL, left in place", () => {
    mergedTask();
    const wt2 = join(repo.base, "wt2");
    git(repo.project, "worktree", "add", wt2, "-b", "feat/y", "main");
    rmSync(wt2, { recursive: true, force: true });
    const r = close("true", { worktree: wt2 });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*no such worktree registered/m);
    expect(git(repo.project, "worktree", "list", "--porcelain")).toContain(wt2);
  });

  it("D3: the real case, a prunable registration for exactly that path and branch, is still closed", () => {
    mergedTask();
    rmSync(repo.worktree, { recursive: true, force: true });
    const r = close();
    expect(r.exitCode).toBe(0);
    expect(r.output).toMatch(/already gone/);
  });

  it("D4: the verify command runs without the git location variables", () => {
    mergedTask();
    const seen = join(repo.base, "seen");
    const probe = `env | grep -E '^GIT_(DIR|WORK_TREE|COMMON_DIR|INDEX_FILE|PREFIX)=' > ${seen}; true`;
    const r = withEnv(
      { GIT_DIR: join(repo.other, ".git"), GIT_WORK_TREE: repo.other, GIT_COMMON_DIR: join(repo.other, ".git"), GIT_INDEX_FILE: join(repo.other, ".git", "index"), GIT_PREFIX: "x/" },
      () => close(probe),
    );
    expect(r.exitCode).toBe(0);
    expect(readFileSync(seen, "utf8")).toBe("");
  });

  it("D4: gh runs without the git location variables (the spy is reached: git cannot prove the merge)", () => {
    repo = makeTaskRepo();
    const o = openTask({ cwd: repo.project, branch: "feat/x", worktree: repo.worktree, verify: "true", defaultBranch: "main" });
    expect(o.exitCode).toBe(0);
    commitFile(repo.worktree, "w.txt");
    const seen = join(repo.base, "seen");
    const bin = join(repo.base, "spy-bin");
    mkdirSync(bin);
    writeFileSync(join(bin, "gh"), `#!/bin/sh\nenv | grep -E '^GIT_(DIR|WORK_TREE|COMMON_DIR|INDEX_FILE|PREFIX)=' >> ${seen}\necho called >> ${seen}.calls\necho '{"state":"OPEN"}'\n`);
    chmodSync(join(bin, "gh"), 0o755);
    withEnv({ PATH: `${bin}:${process.env.PATH ?? ""}`, GIT_DIR: join(repo.other, ".git"), GIT_PREFIX: "x/" }, () => close());
    expect(existsSync(`${seen}.calls`)).toBe(true);
    expect(existsSync(seen) ? readFileSync(seen, "utf8") : "").toBe("");
  });

  it("D6: a refusal leaves the default branch exactly where it was (dirty worktree)", () => {
    mergedTask();
    const before = git(repo.project, "rev-parse", "main");
    writeFileSync(join(repo.worktree, "dirty.txt"), "x\n");
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*dirty.*nothing was removed/m);
    expect(r.output).not.toMatch(/F2/);
    expect(git(repo.project, "rev-parse", "main")).toBe(before);
    expectNothingRemoved();
  });

  it("D6: a refusal leaves the default branch where it was (worktree under .claude/worktrees)", () => {
    mergedTask();
    const before = git(repo.project, "rev-parse", "main");
    mkdirSync(join(repo.project, ".claude"), { recursive: true });
    git(repo.project, "worktree", "move", repo.worktree, join(repo.project, ".claude", "w"));
    const r = close("true", { worktree: join(repo.project, ".claude", "w") });
    expect(r.exitCode).toBe(1);
    expect(git(repo.project, "rev-parse", "main")).toBe(before);
  });

  it("D6: a refusal leaves the default branch where it was (dirty primary)", () => {
    mergedTask();
    const before = git(repo.project, "rev-parse", "main");
    writeFileSync(join(repo.project, "untracked.txt"), "x\n");
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*primary repository is not clean.*nothing was removed/m);
    expect(git(repo.project, "rev-parse", "main")).toBe(before);
  });

  it("D6: F1 still comes first: an unmerged branch fails at F1", () => {
    repo = makeTaskRepo();
    openTask({ cwd: repo.project, branch: "feat/x", worktree: repo.worktree, verify: "true", defaultBranch: "main" });
    commitFile(repo.worktree, "unmerged.txt");
    const r = close();
    expect(r.output).toMatch(/^FAIL F1 .*not merged/m);
  });
});

describe("maestro task close: F6 temporary files", () => {
  it("F6 removes the project temporary root contents and counts them", () => {
    mergedTask();
    const tmp = join(repo.base, "tmp");
    mkdirSync(tmp);
    const r = withEnv({ TMPDIR: tmp }, () => {
      const n = tmpNew(repo.project, taskLabel("feat/x"));
      expect(n.exitCode).toBe(0);
      return close();
    });
    expect(r.exitCode).toBe(0);
    expect(r.output.split("\n").at(-1)).toBe("OK F6 temporary files removed (1)");
  });

  it("an F6 failure does not undo F4 and prints what remains", () => {
    mergedTask();
    const tmp = join(repo.base, "tmp");
    mkdirSync(tmp);
    const r = withEnv({ TMPDIR: tmp }, () => {
      const root = join(tmp, `maestro-${process.getuid?.() ?? 0}`);
      mkdirSync(root, { recursive: true, mode: 0o700 });
      const sub = readdirSync(root);
      expect(sub).toEqual([]);
      const dir = realpathSync(repo.project);
      const id = createHash("sha1").update(join(dir, ".git")).digest("hex").slice(0, 8);
      mkdirSync(join(root, id), { mode: 0o700 });
      writeFileSync(join(root, id, "keep"), "k"); // a root with no marker
      return close();
    });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^OK F5 /m);
    expect(r.output).toMatch(/^FAIL F6 .*marker.*remains/m);
    expect(existsSync(repo.worktree)).toBe(false);
    expect(git(repo.project, "branch", "--list", "feat/x")).toBe("");
  });
});

describe("maestro task close: defects of round 3 (R3-1, R3-4, R3-7)", () => {
  it("R3-1: a worktree holding an ignored file is refused, lists it, says nothing was removed, and keeps it", () => {
    mergedTask();
    writeFileSync(join(repo.project, ".git", "info", "exclude"), ".env\n");
    writeFileSync(join(repo.worktree, ".env"), "SECRET=1\n");
    const before = git(repo.project, "rev-parse", "main");
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*ignored.*\.env.*nothing was removed/m);
    expect(git(repo.project, "rev-parse", "main")).toBe(before);
    expect(readFileSync(join(repo.worktree, ".env"), "utf8")).toBe("SECRET=1\n");
    expectNothingRemoved();
  });

  it("R3-4: another stale registration makes a gone worktree a refusal and is never pruned", () => {
    mergedTask();
    const stale = join(repo.base, "stale");
    git(repo.project, "worktree", "add", stale, "-b", "feat/stale", "main");
    rmSync(stale, { recursive: true, force: true });
    rmSync(repo.worktree, { recursive: true, force: true });
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*other stale registration.*nothing was removed/m);
    const list = git(repo.project, "worktree", "list", "--porcelain");
    expect(list).toContain(stale);
    expect(list).toContain(repo.worktree);
    expect(git(repo.project, "branch", "--list", "feat/x")).not.toBe("");
  });

  it("R3-4: closing an existing worktree leaves another stale registration in place", () => {
    mergedTask();
    const stale = join(repo.base, "stale");
    git(repo.project, "worktree", "add", stale, "-b", "feat/stale", "main");
    rmSync(stale, { recursive: true, force: true });
    close();
    expect(existsSync(repo.worktree)).toBe(false);
    expect(git(repo.project, "worktree", "list", "--porcelain")).toContain(stale);
  });

  it("R3-7: F6 removes only the directories labelled with the branch, not those of another task", () => {
    mergedTask();
    const tmp = join(repo.base, "tmp");
    mkdirSync(tmp);
    const [mine, other] = withEnv({ TMPDIR: tmp }, () => [lastLineOf(tmpNew(repo.project, taskLabel("feat/x")).output), lastLineOf(tmpNew(repo.project, "feat-y").output)]);
    const r = withEnv({ TMPDIR: tmp }, () => close());
    expect(r.exitCode).toBe(0);
    expect(r.output.split("\n").at(-1)).toBe("OK F6 temporary files removed (1)");
    expect(existsSync(mine)).toBe(false);
    expect(existsSync(other)).toBe(true);
  });

  it("R3-7: the label is the simplified branch plus 6 hex of the sha1 of the exact branch", () => {
    const hex = (b: string): string => createHash("sha1").update(b).digest("hex").slice(0, 6);
    expect(taskLabel("feat/x")).toBe(`feat-x-${hex("feat/x")}`);
    expect(taskLabel("Fix/Bug_1.2")).toBe(`fix-bug-1-2-${hex("Fix/Bug_1.2")}`);
    expect(new Set(["Feat_X", "feat-x", "feat/x"].map(taskLabel)).size).toBe(3);
  });

  it("R3-7: close of feat/x keeps the directories of Feat_X, feat-x, a plain --label feat-x and the default label", () => {
    mergedTask();
    const tmp = join(repo.base, "tmp");
    mkdirSync(tmp);
    const mk = (label: string): string => lastLineOf(tmpNew(repo.project, label).output);
    const [mine, others, r] = withEnv({ TMPDIR: tmp }, () => {
      const m = mk(taskLabel("feat/x"));
      const o = [mk(taskLabel("Feat_X")), mk(taskLabel("feat-x")), mk("feat-x"), lastLineOf(tmpNew(repo.project).output)];
      return [m, o, close()] as const;
    });
    expect(r.exitCode).toBe(0);
    expect(r.output.split("\n").at(-1)).toBe("OK F6 temporary files removed (1)");
    expect(existsSync(mine)).toBe(false);
    for (const d of others) expect(existsSync(d)).toBe(true);
  });

  it("R3-7: a branch named tmp does not take the default-label directories", () => {
    mergedTask();
    const tmp = join(repo.base, "tmp");
    mkdirSync(tmp);
    const d = withEnv({ TMPDIR: tmp }, () => {
      const kept = lastLineOf(tmpNew(repo.project).output);
      expect(cleanTaskDirectories(repo.project, "tmp")).toEqual({ ok: true, count: 0 });
      return kept;
    });
    expect(existsSync(d)).toBe(true);
  });
});

describe("maestro task close: N1, no deadlock when the registration is already gone", () => {
  const staleOther = (): string => {
    const stale = join(repo.base, "stale");
    git(repo.project, "worktree", "add", stale, "-b", "feat/stale", "main");
    rmSync(stale, { recursive: true, force: true });
    return stale;
  };

  it("N1: two stale registrations, a refusal that names the other one, then a prune, then close completes", () => {
    mergedTask();
    const stale = staleOther();
    rmSync(repo.worktree, { recursive: true, force: true });
    const refused = close();
    expect(refused.exitCode).toBe(1);
    expect(refused.output).toMatch(/^FAIL F1b .*other stale registration.*nothing was removed/m);
    expect(refused.output).toContain(stale);
    git(repo.project, "worktree", "prune");
    const r = close();
    expect(r.exitCode).toBe(0);
    expect(r.output).toMatch(/^OK F5 single healthy main$/m);
    expect(r.output.split("\n").at(-1)).toMatch(/^OK F6 /);
    expect(git(repo.project, "branch", "--list", "feat/x")).toBe("");
  });

  it("N1: a git worktree remove before close still lets close finish", () => {
    mergedTask();
    git(repo.project, "worktree", "remove", repo.worktree);
    const r = close();
    expect(r.exitCode).toBe(0);
    expect(r.output).toMatch(/^OK F4 branch feat\/x deleted$/m);
    expect(git(repo.project, "branch", "--list", "feat/x")).toBe("");
  });

  it("N1: with the registration gone, another stale registration is neither a refusal nor pruned", () => {
    mergedTask();
    const stale = staleOther();
    git(repo.project, "worktree", "remove", repo.worktree);
    const r = close();
    expect(r.exitCode).toBe(0);
    expect(r.output).toMatch(/^OK F5 /m);
    expect(git(repo.project, "worktree", "list", "--porcelain")).toContain(stale);
  });

  it("N1: a gone path that is no registration while the branch is checked out elsewhere is still refused", () => {
    mergedTask();
    const r = close("true", { worktree: join(repo.base, "wt-typo") });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*no such worktree registered/m);
    expectNothingRemoved();
  });
});

describe("maestro task close: N2, --allow-ignored", () => {
  const ignoreNodeModules = (): void => {
    mergedTask();
    writeFileSync(join(repo.project, ".git", "info", "exclude"), "node_modules/\n.env\n");
    mkdirSync(join(repo.worktree, "node_modules"));
    writeFileSync(join(repo.worktree, "node_modules", "p.js"), "x\n");
  };
  const withCwd = <T>(dir: string, fn: () => T): T => {
    const before = process.cwd();
    process.chdir(dir);
    try {
      return fn();
    } finally {
      process.chdir(before);
    }
  };

  it("N2: without the flag the refusal lists the ignored paths and prints the ready command", () => {
    ignoreNodeModules();
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*ignored.*node_modules.*nothing was removed/m);
    expect(r.output).toContain(`maestro task close --branch feat/x --worktree ${repo.worktree} --allow-ignored node_modules`);
    expectNothingRemoved();
  });

  it("N2: naming node_modules (with or without the slash) lets the close finish", () => {
    for (const named of ["node_modules", "node_modules/"]) {
      ignoreNodeModules();
      const r = close("true", { allowIgnored: [named] });
      expect(r.exitCode).toBe(0);
      expect(existsSync(repo.worktree)).toBe(false);
      repo.cleanup();
    }
  });

  it("N2: a .env that is not named stays protected even when node_modules is named", () => {
    ignoreNodeModules();
    writeFileSync(join(repo.worktree, ".env"), "SECRET=1\n");
    const r = close("true", { allowIgnored: ["node_modules"] });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F1b .*\.env.*nothing was removed/m);
    expect(r.output).toContain("--allow-ignored .env");
    expect(readFileSync(join(repo.worktree, ".env"), "utf8")).toBe("SECRET=1\n");
    expectNothingRemoved();
  });

  it("N2: strict parsing, a missing value or an unknown flag exits 2, a repeated flag is accepted", () => {
    repo = makeTaskRepo();
    const wt = repo.worktree;
    expect(run(["task", "close", "--branch", "b", "--worktree", wt, "--allow-ignored"]).exitCode).toBe(2);
    expect(run(["task", "close", "--branch", "b", "--worktree", wt, "--force", "x"]).exitCode).toBe(2);
    expect(run(["task", "close", "--help"]).output).toContain("--allow-ignored");
    const r = withCwd(repo.project, () => run(["task", "close", "--branch", "nope", "--worktree", wt, "--allow-ignored", "a", "--allow-ignored", "b"]));
    expect(r.exitCode).toBe(1);
  });
});
