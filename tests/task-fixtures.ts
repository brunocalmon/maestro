import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Runs a real git command and throws on failure: fixtures must never be silently half-built. */
export function git(cwd: string, ...args: string[]): string {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed in ${cwd}: ${r.stderr}`);
  return r.stdout.trim();
}

export interface TaskRepo {
  /** A fresh temporary directory holding everything below. */
  base: string;
  /** The bare repository acting as `origin`. */
  origin: string;
  /** The primary clone, on `main`, in sync with origin. */
  project: string;
  /** Where a task worktree is expected to live. */
  worktree: string;
  /** A second clone, to push to origin "as another person". */
  other: string;
  cleanup: () => void;
}

/** One bare origin + one project clone + one other clone, all real, all under one fresh directory. */
export function makeTaskRepo(): TaskRepo {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "maestro-task-")));
  const origin = join(base, "origin.git");
  const project = join(base, "project");
  const other = join(base, "other");
  mkdirSync(origin);
  git(origin, "init", "--bare", "-b", "main");
  const clone = (dir: string): void => {
    git(base, "clone", origin, dir);
    git(dir, "config", "user.email", "t@example.com");
    git(dir, "config", "user.name", "Test");
    git(dir, "config", "commit.gpgsign", "false");
  };
  clone(project);
  git(project, "checkout", "-b", "main");
  writeFileSync(join(project, "a.txt"), "a\n");
  git(project, "add", ".");
  git(project, "commit", "-m", "init");
  git(project, "push", "-u", "origin", "main");
  clone(other);
  return { base, origin, project, other, worktree: join(base, "wt"), cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

/** Commits a new file in `dir` on its current branch. */
export function commitFile(dir: string, name: string): void {
  writeFileSync(join(dir, name), `${name}\n`);
  git(dir, "add", ".");
  git(dir, "commit", "-m", `add ${name}`);
}

/** Runs `fn` with the given environment variables set (undefined unsets), then restores them. */
export function withEnv<T>(patch: Record<string, string | undefined>, fn: () => T): T {
  const before: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(patch)) {
    before[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(before)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

/** Runs `fn` with a `gh` executable on PATH that always answers that the pull request is MERGED (the network service stand-in; git stays real). */
export function withGhSayingMerged<T>(base: string, fn: () => T): T {
  const bin = join(base, "fake-bin");
  mkdirSync(bin, { recursive: true });
  const gh = join(bin, "gh");
  writeFileSync(gh, '#!/bin/sh\necho \'{"state":"MERGED"}\'\n');
  chmodSync(gh, 0o755);
  return withEnv({ PATH: `${bin}:${process.env.PATH ?? ""}` }, fn);
}
