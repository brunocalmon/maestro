import { afterEach, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { run } from "../src/cli";
import { openTask } from "../src/task/open";
import { commitFile, git, makeTaskRepo, withEnv, type TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());

const open = (verify = "true", extra: Partial<Parameters<typeof openTask>[0]> = {}) =>
  openTask({ cwd: repo.project, branch: "feat/x", worktree: repo.worktree, verify, defaultBranch: "main", ...extra });

describe("maestro task open", () => {
  it("opens the worktree on a healthy main, one OK line per step", () => {
    repo = makeTaskRepo();
    const r = open();
    expect(r.exitCode).toBe(0);
    expect(r.output.split("\n").map((l) => l.split(" ")[0] + " " + l.split(" ")[1])).toEqual([
      "OK A1", "OK A2", "OK A3", "OK A4", "OK A5", "OK A6",
    ]);
    expect(existsSync(repo.worktree)).toBe(true);
    expect(git(repo.worktree, "rev-parse", "--abbrev-ref", "HEAD")).toBe("feat/x");
    expect(git(repo.worktree, "rev-parse", "HEAD")).toBe(git(repo.project, "rev-parse", "main"));
  });

  it("A1 fails off the default branch and creates nothing", () => {
    repo = makeTaskRepo();
    git(repo.project, "checkout", "-b", "other");
    const r = open();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A1 /m);
    expect(existsSync(repo.worktree)).toBe(false);
  });

  it("A2 fails when main is behind origin and says to fast-forward", () => {
    repo = makeTaskRepo();
    git(repo.other, "checkout", "main");
    commitFile(repo.other, "b.txt");
    git(repo.other, "push", "origin", "main");
    const r = open();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL A2 .*merge --ff-only/);
    expect(r.output).not.toMatch(/A3/);
    expect(existsSync(repo.worktree)).toBe(false);
  });

  it("A2 fails when main is ahead of origin", () => {
    repo = makeTaskRepo();
    commitFile(repo.project, "local.txt");
    const r = open();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL A2 .*ahead/);
  });

  it("A3 fails on a dirty tree", () => {
    repo = makeTaskRepo();
    commitFile(repo.project, "c.txt");
    git(repo.project, "push", "origin", "main");
    // untracked file makes it dirty
    writeFileSync(`${repo.project}/untracked.txt`, "x");
    const r = open();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A3 /m);
  });

  it("A4 failing verify says main is not healthy, asks for a follow-up issue and creates nothing", () => {
    repo = makeTaskRepo();
    const r = open("false");
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL A4 .*main is not healthy/);
    expect(r.output).toMatch(/issue/);
    expect(existsSync(repo.worktree)).toBe(false);
  });

  it("A4 without --verify and without a verify script asks for --verify", () => {
    repo = makeTaskRepo();
    const r = open(undefined, { verify: undefined });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL A4 .*--verify/);
  });

  it("A5 refuses an existing branch", () => {
    repo = makeTaskRepo();
    git(repo.project, "branch", "feat/x");
    const r = open();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A5 .*branch/m);
    expect(existsSync(repo.worktree)).toBe(false);
  });

  it("A5 refuses an existing path", () => {
    repo = makeTaskRepo();
    mkdirSync(repo.worktree);
    const r = open();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A5 .*path/m);
    expect(git(repo.project, "branch", "--list", "feat/x")).toBe("");
  });
});

describe("maestro task open: failures after a partial effect, bad input and the environment", () => {
  it("A2 fails with the git error when the fetch fails", () => {
    repo = makeTaskRepo();
    git(repo.project, "remote", "set-url", "origin", join(repo.base, "does-not-exist.git"));
    const r = open();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A2 git fetch failed \([\s\S]+\)/m);
    expect(existsSync(repo.worktree)).toBe(false);
  });

  it("A2 fails when origin has no default branch to compare with", () => {
    repo = makeTaskRepo();
    const empty = join(repo.base, "empty.git");
    mkdirSync(empty);
    git(empty, "init", "--bare", "-b", "main");
    git(repo.project, "remote", "set-url", "origin", empty);
    git(repo.project, "update-ref", "-d", "refs/remotes/origin/main");
    const r = open();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A2 cannot compare main with origin\/main/m);
  });

  it("A6 fails honestly: it says the worktree and branch were created, how to remove them, and removes nothing", () => {
    repo = makeTaskRepo();
    const hook = join(repo.project, ".git", "hooks", "post-checkout");
    writeFileSync(hook, '#!/bin/sh\necho stray > stray.txt\n', { mode: 0o755 });
    const r = open();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A6 .*not clean/m);
    expect(r.output).toContain(`git worktree remove ${repo.worktree}`);
    expect(r.output).toContain("git branch -d feat/x");
    expect(r.output).toMatch(/created and remain/);
    expect(existsSync(repo.worktree)).toBe(true);
    expect(git(repo.project, "branch", "--list", "feat/x")).not.toBe("");
  });

  it.each(["a b", "-x", "a..b"])("an invalid branch name %j fails before verify runs, without git's usage text", (name) => {
    repo = makeTaskRepo();
    const marker = join(repo.base, "verify-ran");
    const r = open(`touch ${marker}`, { branch: name });
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL A0 .*not a valid branch name/m);
    expect(r.output).not.toMatch(/usage:/i);
    expect(r.output).not.toMatch(/A4/);
    expect(existsSync(marker)).toBe(false);
    expect(existsSync(repo.worktree)).toBe(false);
  });

  it("P7: an inherited GIT_DIR pointing to another repository does not redirect the worktree", () => {
    repo = makeTaskRepo();
    const r = withEnv({ GIT_DIR: join(repo.other, ".git"), GIT_WORK_TREE: repo.other }, () => open());
    expect(r.exitCode).toBe(0);
    expect(git(repo.project, "branch", "--list", "feat/x")).not.toBe("");
    expect(git(repo.other, "branch", "--list", "feat/x")).toBe("");
    expect(git(repo.worktree, "rev-parse", "--abbrev-ref", "HEAD")).toBe("feat/x");
  });
});

describe("maestro task open: command line", () => {
  it("--help prints usage and exits 0", () => {
    const r = run(["task", "--help"]);
    expect(r.exitCode).toBe(0);
    expect(r.output).toMatch(/maestro task <open\|close>/);
    expect(run(["task", "open", "--help"]).exitCode).toBe(0);
  });

  it("an unknown flag or a missing required flag is a usage error (2)", () => {
    expect(run(["task", "open", "--bogus", "x", "--branch", "b", "--worktree", "w"]).exitCode).toBe(2);
    expect(run(["task", "open", "--branch", "b"]).exitCode).toBe(2);
    expect(run(["task"]).exitCode).toBe(2);
    expect(run(["task", "nope"]).exitCode).toBe(2);
  });
});
