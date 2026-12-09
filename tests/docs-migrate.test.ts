import { afterEach, describe, expect, it } from "vitest";
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { formatDocs } from "../src/docs/command";
import { migrateDocs } from "../src/docs/migrate";
import { git, makeTaskRepo, type TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());

const put = (rel: string, text: string): void => {
  const path = join(repo.project, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
const read = (rel: string): string => readFileSync(join(repo.project, rel), "utf8");
const commit = (): void => {
  git(repo.project, "add", "-A");
  git(repo.project, "commit", "-m", "seed");
};
const snapshot = (): string => `${git(repo.project, "status", "--porcelain")}\n${(readdirSync(repo.project, { recursive: true }) as string[]).filter((f) => !f.startsWith(".git")).sort().join("\n")}`;

/** The old layout: a ticket, the template, findings at the root, workflow and adr. */
function oldLayout(): void {
  put("docs/T-1/INDEX.md", "# T-1\nSee [adr](../adr/0001-x.md) and [log](LOGBOOK.md) and [src](../../src/a.ts).\n");
  put("docs/T-1/LOGBOOK.md", "log, cites docs/T-1/INDEX.md and findings/internal/FIND-INT-001-x.md\n");
  put("docs/T-2/INDEX.md", "# T-2\n");
  put("docs/_template/INDEX.md", "# template\n");
  put("docs/adr/0001-x.md", "# 1\nTicket [T-1](../T-1/INDEX.md), finding [f](../../findings/internal/FIND-INT-001-x.md).\n");
  put("docs/workflow/spec.md", "see docs/_template/ and docs/T-1/ and docs/T-12/ and src/findings/x and myfindings/y and docs/T-1.md\n");
  put("docs/README.md", "index\n");
  put("findings/internal/FIND-INT-001-x.md", "finding, see [adr](../../docs/adr/0001-x.md) and [t](../../docs/T-1/INDEX.md) and [bad](../../nope.md)\n");
  put("findings/external/.keep", "");
  put("findings/archived/FIND-INT-000-y.md", "old\n");
  put("src/a.ts", "x\n");
  put("AGENTS.md", "Tickets in docs/T-1/ and findings/ at the root.\n");
  put("FINDINGS.md.txt", "docs/T-1/ in a txt is not scanned\n");
  put("node_modules/p/README.md", "docs/T-1/ stays\n");
  commit();
}

describe("maestro docs migrate", () => {
  it("--dry-run writes and moves nothing and prints the plan with DRY", () => {
    repo = makeTaskRepo();
    oldLayout();
    const before = snapshot();
    const r = migrateDocs(repo.project, true);
    expect(r.exitCode).toBe(0);
    expect(snapshot()).toBe(before);
    const lines = r.output.split("\n");
    expect(lines.every((l) => l.startsWith("DRY "))).toBe(true);
    expect(r.output).toContain("DRY OK M4 git mv docs/T-1 docs/tickets/T-1");
    expect(r.output).toContain("DRY OK M4 git mv docs/T-2 docs/tickets/T-2");
    expect(r.output).toContain("DRY OK M4 git mv docs/_template docs/tickets/_template");
    expect(r.output).toContain("DRY OK M5 git mv findings docs/findings");
    expect(r.output).toContain("would rewrite");
  });

  it("moves with git mv, shows renames only, rewrites whole segments and relative links, and never commits", () => {
    repo = makeTaskRepo();
    oldLayout();
    const head = git(repo.project, "rev-parse", "HEAD");
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode, r.output).toBe(0);
    expect(r.output).not.toContain("FAIL");
    expect(git(repo.project, "rev-parse", "HEAD")).toBe(head);
    expect(existsSync(join(repo.project, "docs/T-1"))).toBe(false);
    expect(existsSync(join(repo.project, "findings"))).toBe(false);
    for (const p of ["docs/tickets/T-1/INDEX.md", "docs/tickets/T-2/INDEX.md", "docs/tickets/_template/INDEX.md", "docs/findings/internal/FIND-INT-001-x.md", "docs/findings/archived/FIND-INT-000-y.md"])
      expect(existsSync(join(repo.project, p)), p).toBe(true);
    const status = git(repo.project, "status", "--porcelain").split("\n");
    expect(status.filter((l) => l.startsWith("R")).length).toBeGreaterThanOrEqual(7);
    // every kind exists now (M7) and nothing is loose
    expect(readdirSync(join(repo.project, "docs")).sort()).toEqual(["README.md", "adr", "agents", "brainstorms", "discussions", "findings", "issues", "prds", "rfcs", "tickets", "workflow"]);
    // relative links
    expect(read("docs/tickets/T-1/INDEX.md")).toBe("# T-1\nSee [adr](../../adr/0001-x.md) and [log](LOGBOOK.md) and [src](../../../src/a.ts).\n");
    expect(read("docs/adr/0001-x.md")).toContain("[T-1](../tickets/T-1/INDEX.md)");
    expect(read("docs/adr/0001-x.md")).toContain("[f](../findings/internal/FIND-INT-001-x.md)");
    expect(read("docs/findings/internal/FIND-INT-001-x.md")).toContain("[adr](../../adr/0001-x.md)");
    expect(read("docs/findings/internal/FIND-INT-001-x.md")).toContain("[t](../../tickets/T-1/INDEX.md)");
    // the unresolvable link is reported and left
    expect(read("docs/findings/internal/FIND-INT-001-x.md")).toContain("[bad](../../nope.md)");
    expect(r.output).toMatch(/WARN M6 docs\/findings\/internal\/FIND-INT-001-x\.md:1 link to \.\.\/\.\.\/nope\.md/);
    // cited paths, whole segments only
    expect(read("docs/tickets/T-1/LOGBOOK.md")).toBe("log, cites docs/tickets/T-1/INDEX.md and docs/findings/internal/FIND-INT-001-x.md\n");
    expect(read("docs/workflow/spec.md")).toBe("see docs/tickets/_template/ and docs/tickets/T-1/ and docs/T-12/ and src/findings/x and myfindings/y and docs/T-1.md\n");
    expect(read("AGENTS.md")).toBe("Tickets in docs/tickets/T-1/ and docs/findings/ at the root.\n");
    // not scanned
    expect(read("FINDINGS.md.txt")).toBe("docs/T-1/ in a txt is not scanned\n");
    expect(read("node_modules/p/README.md")).toBe("docs/T-1/ stays\n");
  });

  it("a second run changes nothing and says so", () => {
    repo = makeTaskRepo();
    oldLayout();
    migrateDocs(repo.project, false);
    git(repo.project, "add", "-A");
    git(repo.project, "commit", "-m", "migrated");
    const before = snapshot();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(0);
    expect(r.output).toContain("OK M2 already in the new layout");
    expect(snapshot()).toBe(before);
  });

  it("an already migrated tree is OK, nothing to do", () => {
    repo = makeTaskRepo();
    put("docs/tickets/T-1/INDEX.md", "# T-1\n");
    put("docs/findings/internal/F.md", "f\n");
    commit();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(0);
    expect(r.output).toBe("OK M1 the working tree is clean\nOK M2 already in the new layout");
  });

  it("refuses a dirty tree and leaves it byte-identical", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("docs/untracked.md", "x\n");
    const before = snapshot();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL M1 the working tree is not clean");
    expect(r.output).toContain("untracked.md");
    expect(snapshot()).toBe(before);
  });

  it("refuses an existing destination that holds content, names it, moves nothing", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("docs/tickets/T-1/INDEX.md", "already\n");
    commit();
    const before = snapshot();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL M3 docs/tickets/T-1 already exists with other content");
    expect(snapshot()).toBe(before);
    expect(migrateDocs(repo.project, true).exitCode).toBe(1);
  });

  it("an empty destination (init scaffold with no file) is not a collision", () => {
    repo = makeTaskRepo();
    oldLayout();
    mkdirSync(join(repo.project, "docs/findings/internal"), { recursive: true });
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode, r.output).toBe(0);
    expect(existsSync(join(repo.project, "docs/findings/archived/FIND-INT-000-y.md"))).toBe(true);
  });

  it("refuses a root folder that is neither a kind nor a ticket, naming it", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("docs/runbooks/x.md", "x\n");
    commit();
    const before = snapshot();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL M2 docs/runbooks/ is neither one of the ten kinds nor a ticket");
    expect(snapshot()).toBe(before);
  });

  it("refuses a ticket-pattern folder without INDEX.md, naming it, moving nothing; and a loose file", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("docs/T-9/notes.md", "n\n");
    put("docs/stray.txt", "s\n");
    commit();
    const before = snapshot();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("docs/T-9/ matches the ticket pattern but holds no INDEX.md; not moved");
    expect(r.output).toContain("docs/stray.txt is a loose file");
    expect(snapshot()).toBe(before);
  });

  it("outside a git working tree it is FAIL M1", () => {
    const r = migrateDocs("/", false);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL M1");
  });

  it("a failing git mv reports exactly what moved", () => {
    repo = makeTaskRepo();
    oldLayout();
    // renaming a directory into another parent needs write permission on the directory itself: T-1 moves, T-2 fails
    chmodSync(join(repo.project, "docs/T-2"), 0o555);
    try {
      const r = migrateDocs(repo.project, false);
      expect(r.exitCode).toBe(1);
      expect(r.output).toContain("OK M4 git mv docs/T-1 docs/tickets/T-1");
      expect(r.output).toMatch(/FAIL M4 git mv docs\/T-2 docs\/tickets\/T-2: .*moved so far: docs\/T-1 -> docs\/tickets\/T-1/);
      expect(existsSync(join(repo.project, "docs/tickets/T-1/INDEX.md"))).toBe(true);
      expect(existsSync(join(repo.project, "docs/T-2/INDEX.md"))).toBe(true);
      expect(existsSync(join(repo.project, "findings"))).toBe(true);
    } finally {
      chmodSync(join(repo.project, "docs/T-2"), 0o755);
    }
  });

  it("honors docs.root and a ticket pattern from the config", () => {
    repo = makeTaskRepo();
    put(".maestro/config.yaml", "workflow:\n  docs:\n    root: records\n    adr: records/decisions\n  ticket:\n    pattern: \"^ZZ-[0-9]+$\"\n");
    put("records/ZZ-1/INDEX.md", "# ZZ-1\n");
    put("records/T-1/INDEX.md", "# T-1\n");
    put("records/decisions/0001.md", "[z](../ZZ-1/INDEX.md) records/ZZ-1/\n");
    commit();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("records/T-1/ is neither one of the ten kinds nor a ticket");
    git(repo.project, "rm", "-rq", "records/T-1");
    git(repo.project, "commit", "-m", "rm");
    const r2 = migrateDocs(repo.project, false);
    expect(r2.exitCode, r2.output).toBe(0);
    expect(existsSync(join(repo.project, "records/tickets/ZZ-1/INDEX.md"))).toBe(true);
    expect(read("records/decisions/0001.md")).toBe("[z](../tickets/ZZ-1/INDEX.md) records/tickets/ZZ-1/\n");
  });

  it("usage: unknown flag exits 2, --help exits 0", () => {
    expect(formatDocs(["migrate", "--force"]).exitCode).toBe(2);
    expect(formatDocs(["migrate", "--help"]).exitCode).toBe(0);
    expect(formatDocs(["--help"]).output).toContain("migrate");
  });
});
