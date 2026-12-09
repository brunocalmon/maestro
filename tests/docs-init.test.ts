import { afterEach, describe, expect, it } from "vitest";
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { formatDocs } from "../src/docs/command";
import { initDocs } from "../src/docs/init";
import { KINDS } from "../src/docs/layout";
import { git, makeTaskRepo, type TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());
const tree = (dir: string): string[] => (existsSync(dir) ? (readdirSync(dir, { recursive: true }) as string[]).sort() : []);
const config = (text: string): void => {
  mkdirSync(join(repo.project, ".maestro"), { recursive: true });
  writeFileSync(join(repo.project, ".maestro", "config.yaml"), text);
};

describe("maestro docs init", () => {
  it("creates the ten kinds, each with a 3-line README, and the index, the template and the findings parts", () => {
    repo = makeTaskRepo();
    const r = initDocs(repo.project);
    expect(r.exitCode).toBe(0);
    expect(r.output.split("\n")[0]).toMatch(/^OK D1 /);
    expect(r.output).not.toMatch(/FAIL/);
    expect(KINDS).toHaveLength(10);
    for (const kind of KINDS) {
      const lines = readFileSync(join(repo.project, "docs", kind, "README.md"), "utf8").trim().split("\n");
      expect(lines, kind).toHaveLength(3);
    }
    for (const part of ["internal", "external", "archived"]) expect(statSync(join(repo.project, "docs", "findings", part)).isDirectory()).toBe(true);
    expect(existsSync(join(repo.project, "docs", "README.md"))).toBe(true);
    expect(existsSync(join(repo.project, "docs", "tickets", "_template", "INDEX.md"))).toBe(true);
    expect(readdirSync(join(repo.project, "docs")).sort()).toEqual([...KINDS, "README.md"].sort());
  });

  it("a second run changes nothing, and an existing README is not overwritten", () => {
    repo = makeTaskRepo();
    initDocs(repo.project);
    writeFileSync(join(repo.project, "docs", "rfcs", "README.md"), "mine\n");
    const before = tree(join(repo.project, "docs"));
    const r = initDocs(repo.project);
    expect(r.exitCode).toBe(0);
    expect(tree(join(repo.project, "docs"))).toEqual(before);
    expect(readFileSync(join(repo.project, "docs", "rfcs", "README.md"), "utf8")).toBe("mine\n");
  });

  it("a file where a folder is needed is exit 1 and nothing is created", () => {
    repo = makeTaskRepo();
    mkdirSync(join(repo.project, "docs"));
    writeFileSync(join(repo.project, "docs", "findings"), "a file\n");
    const r = initDocs(repo.project);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL D2");
    expect(readdirSync(join(repo.project, "docs"))).toEqual(["findings"]);
  });

  it("honors docs.root and docs.adr", () => {
    repo = makeTaskRepo();
    config("workflow:\n  docs:\n    root: records\n    adr: decisions\n");
    const r = initDocs(repo.project);
    expect(r.exitCode).toBe(0);
    expect(existsSync(join(repo.project, "decisions", "README.md"))).toBe(true);
    expect(existsSync(join(repo.project, "records", "adr"))).toBe(false);
    expect(existsSync(join(repo.project, "records", "tickets", "_template", "INDEX.md"))).toBe(true);
    expect(existsSync(join(repo.project, "docs"))).toBe(false);
  });

  it("outside a git working tree it is a FAIL D1", () => {
    const r = initDocs("/");
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL D1");
  });

  it("usage errors exit 2, --help exit 0", () => {
    expect(formatDocs([]).exitCode).toBe(2);
    expect(formatDocs(["nope"]).exitCode).toBe(2);
    expect(formatDocs(["init", "--force"]).exitCode).toBe(2);
    expect(formatDocs(["init", "extra"]).exitCode).toBe(2);
    expect(formatDocs(["--help"]).exitCode).toBe(0);
    expect(formatDocs(["init", "--help"]).exitCode).toBe(0);
  });

  it("C-2: in the old layout it refuses, names the migration and creates nothing", () => {
    repo = makeTaskRepo();
    mkdirSync(join(repo.project, "docs", "T-1"), { recursive: true });
    writeFileSync(join(repo.project, "docs", "T-1", "INDEX.md"), "# T-1\n");
    const r = initDocs(repo.project);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL D1 old layout found (docs/T-1/)");
    expect(r.output).toContain("maestro docs migrate --dry-run");
    expect(readdirSync(join(repo.project, "docs"))).toEqual(["T-1"]);
  });

  it("C-2: findings tracked at the repository root also mean the old layout", () => {
    repo = makeTaskRepo();
    mkdirSync(join(repo.project, "findings", "internal"), { recursive: true });
    writeFileSync(join(repo.project, "findings", "internal", "F.md"), "f\n");
    git(repo.project, "add", "-A");
    const r = initDocs(repo.project);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("old layout found (findings/)");
  });

  it("C-12: a read-only docs root fails up front and creates nothing", () => {
    repo = makeTaskRepo();
    mkdirSync(join(repo.project, "docs"));
    chmodSync(join(repo.project, "docs"), 0o555);
    try {
      const r = initDocs(repo.project);
      expect(r.exitCode).toBe(1);
      expect(r.output).toContain("FAIL D2 docs is not writable; nothing was created");
      expect(readdirSync(join(repo.project, "docs"))).toEqual([]);
    } finally {
      chmodSync(join(repo.project, "docs"), 0o755);
    }
  });

  it("C-12: a failure halfway lists what was already created", () => {
    repo = makeTaskRepo();
    mkdirSync(join(repo.project, "docs", "findings", "internal"), { recursive: true });
    chmodSync(join(repo.project, "docs", "findings"), 0o555);
    try {
      const r = initDocs(repo.project);
      expect(r.exitCode).toBe(1);
      expect(r.output).toContain("FAIL D2 could not create the layout");
      expect(r.output).toMatch(/already created: docs\/tickets\/, docs\/tickets\/README\.md/);
    } finally {
      chmodSync(join(repo.project, "docs", "findings"), 0o755);
    }
  });
});
