import { afterEach, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { run } from "../src/cli";
import { closeTask } from "../src/task/close";
import { openTask } from "../src/task/open";
import { commitFile, git, makeTaskRepo, type TaskRepo } from "./task-fixtures";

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

  it("F2 fails on a diverged local main and cleans nothing", () => {
    mergedTask();
    commitFile(repo.project, "diverge.txt");
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F2 /m);
    expect(existsSync(repo.worktree)).toBe(true);
  });

  it("F4 refuses a dirty worktree", () => {
    mergedTask();
    writeFileSync(join(repo.worktree, "dirty.txt"), "x");
    const r = close();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F4 .*dirty/m);
    expect(existsSync(repo.worktree)).toBe(true);
    expect(git(repo.project, "branch", "--list", "feat/x")).not.toBe("");
  });

  it("F4 refuses a worktree under .claude/worktrees/", () => {
    repo = makeTaskRepo();
    const wt = join(repo.project, ".claude", "worktrees", "w");
    mkdirSync(join(repo.project, ".claude", "worktrees"), { recursive: true });
    git(repo.project, "worktree", "add", wt, "-b", "feat/x", "main");
    const r = close("true", { worktree: wt });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL F4 .*\.claude\/worktrees/m);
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

describe("maestro task close: command line", () => {
  it("--help prints usage and exits 0; bad flags exit 2", () => {
    expect(run(["task", "close", "--help"]).exitCode).toBe(0);
    expect(run(["task", "close", "--bogus", "x", "--branch", "b", "--worktree", "w"]).exitCode).toBe(2);
    expect(run(["task", "close", "--worktree", "w"]).exitCode).toBe(2);
  });
});
