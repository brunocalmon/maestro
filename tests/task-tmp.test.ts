import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { formatTask } from "../src/task/command";
import { cleanProjectRoot, tmpClean, tmpNew } from "../src/task/tmp";
import { git, makeTaskRepo, withEnv, type TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
let tmpBase: string;
beforeEach(() => {
  repo = makeTaskRepo();
  tmpBase = join(repo.base, "tmp");
  mkdirSync(tmpBase);
});
afterEach(() => repo.cleanup());

const uid = process.getuid?.() ?? 0;
const rootOf = (): string => join(tmpBase, `maestro-${uid}`, createHash("sha1").update(realpathSync(repo.project)).digest("hex").slice(0, 8));
const inTmp = <T>(fn: () => T): T => withEnv({ TMPDIR: tmpBase }, fn);
const lastLine = (s: string): string => s.split("\n").at(-1) ?? "";
const mk = (label?: string): string => {
  const r = inTmp(() => tmpNew(repo.project, label));
  expect(r.exitCode).toBe(0);
  return lastLine(r.output);
};

describe("maestro task tmp new", () => {
  it("creates the root (0700, marker) and a labelled directory, printing its path last", () => {
    const dir = mk("clone-x");
    expect(dir.startsWith(rootOf() + "/clone-x-")).toBe(true);
    expect(lstatSync(dir).isDirectory()).toBe(true);
    expect(lstatSync(rootOf()).mode & 0o777).toBe(0o700);
    expect(readFileSync(join(rootOf(), ".maestro-tmp-root"), "utf8").trim()).toBe(realpathSync(repo.project));
  });

  it("defaults the label to tmp and works from a linked worktree (same root)", () => {
    const a = mk();
    expect(a.startsWith(rootOf() + "/tmp-")).toBe(true);
    git(repo.project, "worktree", "add", "-b", "w", repo.worktree);
    const r = inTmp(() => tmpNew(repo.worktree));
    expect(r.exitCode).toBe(0);
    expect(lastLine(r.output).startsWith(rootOf() + "/")).toBe(true);
  });

  it("rejects a label outside [a-z0-9-] and creates nothing", () => {
    for (const bad of ["Up", "a/b", "..", "a b", ""]) {
      const r = inTmp(() => tmpNew(repo.project, bad));
      expect(r.exitCode).toBe(1);
      expect(r.output).toMatch(/^FAIL /m);
    }
    expect(existsSync(rootOf())).toBe(false);
  });

  it("FAILs outside a git repository", () => {
    const r = inTmp(() => tmpNew(tmpBase));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL .*git/m);
  });

  it("refuses a root without a marker, a root that is a symlink, and a marker of another repository", () => {
    mkdirSync(rootOf(), { recursive: true });
    expect(inTmp(() => tmpNew(repo.project)).output).toMatch(/^FAIL .*marker/m);
    writeFileSync(join(rootOf(), ".maestro-tmp-root"), "/somewhere/else\n");
    expect(inTmp(() => tmpNew(repo.project)).output).toMatch(/^FAIL .*another repository/m);
    rmSync(rootOf(), { recursive: true });
    const elsewhere = join(repo.base, "elsewhere");
    mkdirSync(elsewhere);
    symlinkSync(elsewhere, rootOf());
    expect(inTmp(() => tmpNew(repo.project)).output).toMatch(/^FAIL .*symlink/m);
    expect(readdirSync(elsewhere)).toEqual([]);
  });
});

describe("maestro task tmp clean", () => {
  it("removes everything inside the root, keeps the root and says how many", () => {
    const a = mk("a");
    mk("b");
    writeFileSync(join(a, "f.txt"), "x");
    const r = inTmp(() => tmpClean(repo.project));
    expect(r.exitCode).toBe(0);
    expect(r.output).toMatch(/removed 2 entries/);
    expect(r.output).toMatch(/^OK single clean$/m);
    expect(existsSync(a)).toBe(false);
    expect(existsSync(join(rootOf(), ".maestro-tmp-root"))).toBe(true);
  });

  it("a missing root is OK nothing to clean", () => {
    const r = inTmp(() => tmpClean(repo.project));
    expect(r.exitCode).toBe(0);
    expect(r.output).toMatch(/^OK nothing to clean$/m);
  });

  it("FAILs outside a git repository", () => {
    const r = inTmp(() => tmpClean(tmpBase));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL /m);
  });

  it("--path inside the root removes only that entry", () => {
    const a = mk("a");
    const b = mk("b");
    const r = inTmp(() => tmpClean(repo.project, a));
    expect(r.exitCode).toBe(0);
    expect(existsSync(a)).toBe(false);
    expect(existsSync(b)).toBe(true);
  });

  it("--path outside, the root's parent, / and the home directory are refused and nothing is removed", () => {
    const a = mk("a");
    const outside = join(repo.base, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "keep"), "k");
    for (const p of [outside, join(tmpBase, `maestro-${uid}`), "/", homedir(), join(a, "..", "..", "..")]) {
      const r = inTmp(() => tmpClean(repo.project, p));
      expect(r.exitCode).toBe(1);
      expect(r.output).toMatch(/^FAIL /m);
    }
    expect(existsSync(a)).toBe(true);
    expect(existsSync(join(outside, "keep"))).toBe(true);
  });

  it("a symlink inside the root pointing outside is removed as a link and its target survives", () => {
    const a = mk("a");
    const outside = join(repo.base, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "keep"), "k");
    symlinkSync(outside, join(a, "link"));
    symlinkSync(outside, join(rootOf(), "toplink"));
    const r = inTmp(() => tmpClean(repo.project));
    expect(r.exitCode).toBe(0);
    expect(existsSync(join(outside, "keep"))).toBe(true);
    expect(existsSync(join(rootOf(), "toplink"))).toBe(false);
  });

  it("--path that is a symlink inside the root to outside is refused", () => {
    mk("a");
    const outside = join(repo.base, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "keep"), "k");
    symlinkSync(outside, join(rootOf(), "lnk"));
    const r = inTmp(() => tmpClean(repo.project, join(rootOf(), "lnk")));
    expect(r.exitCode).toBe(1);
    expect(existsSync(join(outside, "keep"))).toBe(true);
  });

  it("a root that is a symlink is refused and its target is untouched", () => {
    const elsewhere = join(repo.base, "elsewhere");
    mkdirSync(elsewhere);
    writeFileSync(join(elsewhere, "keep"), "k");
    writeFileSync(join(elsewhere, ".maestro-tmp-root"), realpathSync(repo.project) + "\n");
    mkdirSync(join(tmpBase, `maestro-${uid}`), { recursive: true });
    symlinkSync(elsewhere, rootOf());
    const r = inTmp(() => tmpClean(repo.project));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL .*symlink/m);
    expect(existsSync(join(elsewhere, "keep"))).toBe(true);
  });

  it("a root without marker is refused and keeps its content", () => {
    mkdirSync(rootOf(), { recursive: true });
    writeFileSync(join(rootOf(), "keep"), "k");
    const r = inTmp(() => tmpClean(repo.project));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL .*marker/m);
    expect(existsSync(join(rootOf(), "keep"))).toBe(true);
  });

  it("a marker of another repository is refused and keeps its content", () => {
    mkdirSync(rootOf(), { recursive: true });
    writeFileSync(join(rootOf(), ".maestro-tmp-root"), "/other/repo\n");
    writeFileSync(join(rootOf(), "keep"), "k");
    const r = inTmp(() => tmpClean(repo.project));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL .*another repository/m);
    expect(existsSync(join(rootOf(), "keep"))).toBe(true);
  });

  it("cleanProjectRoot reports the count for close", () => {
    mk("a");
    const s = inTmp(() => cleanProjectRoot(repo.project));
    expect(s).toEqual({ ok: true, count: 1 });
  });
});

describe("maestro task tmp: command", () => {
  it("routes new and clean, with usage and exit 2 on a bad flag", () => {
    const n = inTmp(() => withCwd(repo.project, () => formatTask(["tmp", "new", "--label", "z"])));
    expect(n.exitCode).toBe(0);
    expect(lastLine(n.output)).toContain("/z-");
    const c = inTmp(() => withCwd(repo.project, () => formatTask(["tmp", "clean"])));
    expect(c.exitCode).toBe(0);
    expect(c.output).toMatch(/OK single clean/);
    expect(formatTask(["tmp", "new", "--bogus", "x"]).exitCode).toBe(2);
    expect(formatTask(["tmp"]).exitCode).toBe(2);
    expect(formatTask(["tmp", "--help"]).exitCode).toBe(0);
  });
});

function withCwd<T>(dir: string, fn: () => T): T {
  const before = process.cwd();
  process.chdir(dir);
  try {
    return fn();
  } finally {
    process.chdir(before);
  }
}
