import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { formatTask } from "../src/task/command";
import { cleanTaskDirectories, taskLabel, tmpClean, tmpNew } from "../src/task/tmp";
import { git, makeTaskRepo, withEnv, type TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
let tmpBase: string;
beforeEach(() => {
  repo = makeTaskRepo();
  tmpBase = join(repo.base, "tmp");
  mkdirSync(tmpBase);
});
afterEach(() => repo.cleanup());

const lstatOrNull = (p: string) => {
  try {
    return lstatSync(p);
  } catch {
    return null;
  }
};
const uid = process.getuid?.() ?? 0;
const rootOf = (): string => join(tmpBase, `maestro-${uid}`, createHash("sha1").update(join(realpathSync(repo.project), ".git")).digest("hex").slice(0, 8));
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
    expect(readFileSync(join(rootOf(), ".maestro-tmp-root"), "utf8").trim()).toBe(join(realpathSync(repo.project), ".git"));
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
    mkdirSync(rootOf(), { recursive: true, mode: 0o700 });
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

  it("--path that is a symlink inside the root to outside removes the link only", () => {
    mk("a");
    const outside = join(repo.base, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "keep"), "k");
    symlinkSync(outside, join(rootOf(), "lnk"));
    const r = inTmp(() => tmpClean(repo.project, join(rootOf(), "lnk")));
    expect(r.exitCode).toBe(0);
    expect(lstatOrNull(join(rootOf(), "lnk"))).toBeNull();
    expect(existsSync(join(outside, "keep"))).toBe(true);
  });

  it("a root that is a symlink is refused and its target is untouched", () => {
    const elsewhere = join(repo.base, "elsewhere");
    mkdirSync(elsewhere);
    writeFileSync(join(elsewhere, "keep"), "k");
    writeFileSync(join(elsewhere, ".maestro-tmp-root"), join(realpathSync(repo.project), ".git") + "\n");
    mkdirSync(join(tmpBase, `maestro-${uid}`), { recursive: true, mode: 0o700 });
    symlinkSync(elsewhere, rootOf());
    const r = inTmp(() => tmpClean(repo.project));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL .*symlink/m);
    expect(existsSync(join(elsewhere, "keep"))).toBe(true);
  });

  it("a root without marker is refused and keeps its content", () => {
    mkdirSync(rootOf(), { recursive: true, mode: 0o700 });
    writeFileSync(join(rootOf(), "keep"), "k");
    const r = inTmp(() => tmpClean(repo.project));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL .*marker/m);
    expect(existsSync(join(rootOf(), "keep"))).toBe(true);
  });

  it("a marker of another repository is refused and keeps its content", () => {
    mkdirSync(rootOf(), { recursive: true, mode: 0o700 });
    writeFileSync(join(rootOf(), ".maestro-tmp-root"), "/other/repo\n");
    writeFileSync(join(rootOf(), "keep"), "k");
    const r = inTmp(() => tmpClean(repo.project));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL .*another repository/m);
    expect(existsSync(join(rootOf(), "keep"))).toBe(true);
  });

  it("cleanTaskDirectories reports the count for close", () => {
    mk(taskLabel("a"));
    const s = inTmp(() => cleanTaskDirectories(repo.project, "a"));
    expect(s).toEqual({ ok: true, count: 1 });
  });
});

describe("maestro task tmp: defects of round 3 (R3-2, R3-3, R3-5, R3-6, R3-9)", () => {
  it("R3-2: --path that is a symlink to a sibling in the root removes the link and keeps the sibling", () => {
    const a = mk("a");
    const b = mk("b");
    writeFileSync(join(b, "keep"), "k");
    symlinkSync(b, join(rootOf(), "lnk"));
    const r = inTmp(() => tmpClean(repo.project, join(rootOf(), "lnk")));
    expect(r.exitCode).toBe(0);
    expect(lstatOrNull(join(rootOf(), "lnk"))).toBeNull();
    expect(existsSync(join(b, "keep"))).toBe(true);
    expect(existsSync(a)).toBe(true);
  });

  it("R3-3: two bare repositories in one parent get two roots, and cleaning one keeps the other", () => {
    const bare = (name: string): string => {
      const dir = join(repo.base, name);
      mkdirSync(dir);
      git(dir, "init", "--bare");
      return dir;
    };
    const x = bare("x.git");
    const y = bare("y.git");
    const dx = lastLine(inTmp(() => tmpNew(x)).output);
    const dy = lastLine(inTmp(() => tmpNew(y)).output);
    expect(dirname(dx)).not.toBe(dirname(dy));
    expect(inTmp(() => tmpClean(x)).exitCode).toBe(0);
    expect(existsSync(dx)).toBe(false);
    expect(existsSync(dy)).toBe(true);
  });

  it("R3-5: a root or a parent open to group or others is refused, with the chmod to run, and nothing is removed", () => {
    const a = mk("a");
    for (const dir of [rootOf(), dirname(rootOf())]) {
      chmodSync(dir, 0o777);
      for (const r of [inTmp(() => tmpNew(repo.project)), inTmp(() => tmpClean(repo.project))]) {
        expect(r.exitCode).toBe(1);
        expect(r.output).toMatch(/^FAIL tmp .*mode.*chmod 700/m);
      }
      chmodSync(dir, 0o700);
    }
    expect(existsSync(a)).toBe(true);
  });

  it("R3-6: a relative TMPDIR is refused and creates nothing inside the repository", () => {
    const r = withEnv({ TMPDIR: "rel" }, () => withCwd(repo.project, () => tmpNew(repo.project)));
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/^FAIL tmp .*TMPDIR.*absolute/m);
    expect(existsSync(join(repo.project, "rel"))).toBe(false);
    expect(git(repo.project, "status", "--porcelain")).toBe("");
  });

  it("R3-6: a TMPDIR that is a symlink is resolved, and the printed path is the real one", () => {
    const link = join(repo.base, "tmp-link");
    symlinkSync(tmpBase, link);
    const r = withEnv({ TMPDIR: link }, () => tmpNew(repo.project));
    expect(r.exitCode).toBe(0);
    expect(lastLine(r.output).startsWith(realpathSync(tmpBase) + "/")).toBe(true);
    expect(lastLine(r.output).startsWith(link)).toBe(false);
  });

  it("R3-9: a marker that is a directory, or a symlink to a file with the right text, is refused", () => {
    mkdirSync(join(rootOf(), ".maestro-tmp-root"), { recursive: true, mode: 0o700 });
    writeFileSync(join(rootOf(), "keep"), "k");
    for (const r of [inTmp(() => tmpNew(repo.project)), inTmp(() => tmpClean(repo.project))]) {
      expect(r.exitCode).toBe(1);
      expect(r.output).toMatch(/^FAIL tmp .*marker/m);
    }
    rmSync(join(rootOf(), ".maestro-tmp-root"), { recursive: true });
    const real = join(repo.base, "marker-target");
    writeFileSync(real, join(realpathSync(repo.project), ".git") + "\n");
    symlinkSync(real, join(rootOf(), ".maestro-tmp-root"));
    for (const r of [inTmp(() => tmpNew(repo.project)), inTmp(() => tmpClean(repo.project))]) {
      expect(r.exitCode).toBe(1);
      expect(r.output).toMatch(/^FAIL tmp .*marker/m);
    }
    expect(existsSync(join(rootOf(), "keep"))).toBe(true);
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
  });

  it("R3-7: tmp new --branch <name> computes the label of that branch; with --label it is a usage error", () => {
    const n = inTmp(() => withCwd(repo.project, () => formatTask(["tmp", "new", "--branch", "feat/x"])));
    expect(n.exitCode).toBe(0);
    expect(lastLine(n.output)).toContain(`/${taskLabel("feat/x")}-`);
    const both = inTmp(() => withCwd(repo.project, () => formatTask(["tmp", "new", "--branch", "b", "--label", "z"])));
    expect(both.exitCode).toBe(2);
    expect(formatTask(["tmp", "new", "--branch"]).exitCode).toBe(2);
    expect(formatTask(["tmp", "new", "--label", "z", "--label", "y"]).exitCode).toBe(2);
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
