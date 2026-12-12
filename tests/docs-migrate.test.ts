import { afterEach, describe, expect, it } from "vitest";
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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
    // rewritten files are staged, so small ones show as a D + A pair instead of an R
    const renamed = status.filter((l) => l.startsWith("R")).length;
    const added = status.filter((l) => l.startsWith("A ")).map((l) => l.slice(3).split("/").pop());
    const pairs = status.filter((l) => l.startsWith("D ") && added.includes(l.slice(3).split("/").pop())).length;
    expect(renamed + pairs).toBeGreaterThanOrEqual(7);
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

  it("a resume accepts a mode-only change on a rewritten file, and still refuses a content change", () => {
    repo = makeTaskRepo();
    oldLayout();
    moveAll();
    // an interrupted run that staged the rewrite of a moved file and of one that does not move
    put("docs/tickets/T-1/LOGBOOK.md", "log, cites docs/tickets/T-1/INDEX.md and docs/findings/internal/FIND-INT-001-x.md\n");
    put("AGENTS.md", "Tickets in docs/tickets/T-1/ and docs/findings/ at the root.\n");
    git(repo.project, "add", "docs/tickets/T-1/LOGBOOK.md", "AGENTS.md");
    chmodSync(join(repo.project, "docs/tickets/T-1/LOGBOOK.md"), 0o755);
    chmodSync(join(repo.project, "AGENTS.md"), 0o755);

    put("docs/tickets/T-1/LOGBOOK.md", "edited by someone else\n");
    const refused = migrateDocs(repo.project, false);
    expect(refused.exitCode, refused.output).toBe(1);
    expect(refused.output).toContain("docs/tickets/T-1/LOGBOOK.md");
    put("docs/tickets/T-1/LOGBOOK.md", "log, cites docs/tickets/T-1/INDEX.md and docs/findings/internal/FIND-INT-001-x.md\n");

    const r = migrateDocs(repo.project, false);
    expect(r.exitCode, r.output).toBe(0);
    expect(r.output).toContain("OK M1 resuming:");
    expect(read("docs/tickets/T-1/LOGBOOK.md")).toBe("log, cites docs/tickets/T-1/INDEX.md and docs/findings/internal/FIND-INT-001-x.md\n");
  });

  it("C-1: a run interrupted after M4 is resumed by a rerun and ends as an uninterrupted run", () => {
    repo = makeTaskRepo();
    oldLayout();
    // the interruption: the ticket folders and the template moved, findings and every rewrite did not
    for (const name of ["T-1", "T-2", "_template"]) {
      mkdirSync(join(repo.project, "docs/tickets"), { recursive: true });
      git(repo.project, "mv", `docs/${name}`, `docs/tickets/${name}`);
    }
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode, r.output).toBe(0);
    expect(r.output).toContain("OK M1 resuming:");
    expect(r.output).toContain("OK M5 git mv findings docs/findings");
    expect(r.output).not.toContain("WARN M6 docs/tickets/T-1/INDEX.md");
    expect(read("docs/tickets/T-1/INDEX.md")).toBe("# T-1\nSee [adr](../../adr/0001-x.md) and [log](LOGBOOK.md) and [src](../../../src/a.ts).\n");
    expect(read("docs/tickets/T-1/LOGBOOK.md")).toBe("log, cites docs/tickets/T-1/INDEX.md and docs/findings/internal/FIND-INT-001-x.md\n");
    expect(read("docs/adr/0001-x.md")).toContain("[T-1](../tickets/T-1/INDEX.md)");
    expect(read("docs/findings/internal/FIND-INT-001-x.md")).toContain("[t](../../tickets/T-1/INDEX.md)");
    expect(read("AGENTS.md")).toBe("Tickets in docs/tickets/T-1/ and docs/findings/ at the root.\n");
    // the same tree as a run that was never interrupted
    const resumed = git(repo.project, "status", "--porcelain");
    git(repo.project, "reset", "-q", "--hard");
    git(repo.project, "clean", "-fdq");
    expect(migrateDocs(repo.project, false).exitCode).toBe(0);
    expect(git(repo.project, "status", "--porcelain")).toBe(resumed);
  });

  it("C-1: a resumed tree with every move done still gets its rewrites; any other change still refuses", () => {
    repo = makeTaskRepo();
    oldLayout();
    mkdirSync(join(repo.project, "docs/tickets"), { recursive: true });
    for (const name of ["T-1", "T-2", "_template"]) git(repo.project, "mv", `docs/${name}`, `docs/tickets/${name}`);
    git(repo.project, "mv", "findings", "docs/findings");
    const r = migrateDocs(repo.project, true);
    expect(r.exitCode, r.output).toBe(0);
    expect(r.output).toContain("DRY OK M1 resuming:");
    expect(r.output).toContain("would rewrite");
    put("docs/stray.md", "unrelated\n");
    const refused = migrateDocs(repo.project, false);
    expect(refused.exitCode).toBe(1);
    expect(refused.output).toContain("FAIL M1 the working tree is not clean");
    git(repo.project, "add", "docs/stray.md");
    expect(migrateDocs(repo.project, false).output).toContain("FAIL M1 the working tree is not clean");
  });

  it("C-4: a rewritten relative link is never rewritten again by a text rule", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("docs/README.md", "index [f](../findings/internal/FIND-INT-001-x.md) and [t](T-1/INDEX.md) and findings/ in prose\n");
    commit();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode, r.output).toBe(0);
    expect(read("docs/README.md")).toBe("index [f](findings/internal/FIND-INT-001-x.md) and [t](tickets/T-1/INDEX.md) and docs/findings/ in prose\n");
  });

  it("C-5: the README.md at the repository root is rewritten too", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("README.md", "See [t](docs/T-1/INDEX.md), [f](findings/internal/FIND-INT-001-x.md) and docs/T-2/.\n");
    commit();
    expect(migrateDocs(repo.project, false).exitCode).toBe(0);
    expect(read("README.md")).toBe("See [t](docs/tickets/T-1/INDEX.md), [f](docs/findings/internal/FIND-INT-001-x.md) and docs/tickets/T-2/.\n");
  });

  it("C-6: the dry run computes M8 as the run does, and a loose folder is a DRY FAIL M8 in both", () => {
    repo = makeTaskRepo();
    oldLayout();
    const ok = migrateDocs(repo.project, true);
    expect(ok.output).toContain("DRY OK M8");
    // an empty folder is untracked, so the plan does not see it, but the root would not be clean
    mkdirSync(join(repo.project, "docs/loose-empty"));
    const dry = migrateDocs(repo.project, true);
    expect(dry.exitCode).toBe(1);
    expect(dry.output).toContain("DRY FAIL M8 would still be loose at the root of docs/: loose-empty");
    const real = migrateDocs(repo.project, false);
    expect(real.exitCode).toBe(1);
    expect(real.output).toContain("FAIL M8 still loose at the root of docs/: loose-empty");
  });

  it("C-11: links skipped for a percent escape or a scheme are counted in a WARN", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("docs/workflow/links.md", "[a](https://example.com/x) [b](mailto:a@b.c) [c](my%20file.md) [d](../adr/0001-x.md)\n");
    commit();
    const r = migrateDocs(repo.project, false);
    expect(r.output).toContain("WARN M6 3 links were not examined");
  });

  /** The tree an uninterrupted run leaves, to compare a resumed run with. */
  const uninterrupted = (): { status: string; files: Record<string, string> } => {
    git(repo.project, "reset", "-q", "--hard");
    git(repo.project, "clean", "-fdq");
    expect(migrateDocs(repo.project, false).exitCode).toBe(0);
    const files: Record<string, string> = {};
    for (const f of readdirSync(repo.project, { recursive: true, withFileTypes: true }))
      if (f.isFile() && !f.parentPath.includes(".git")) files[join(f.parentPath, f.name).slice(repo.project.length)] = readFileSync(join(f.parentPath, f.name), "utf8");
    return { status: git(repo.project, "status", "--porcelain"), files };
  };
  const moveAll = (): void => {
    mkdirSync(join(repo.project, "docs/tickets"), { recursive: true });
    for (const name of ["T-1", "T-2", "_template"]) git(repo.project, "mv", `docs/${name}`, `docs/tickets/${name}`);
    git(repo.project, "mv", "findings", "docs/findings");
  };

  it("C-1: a read-only file to rewrite fails up front, in the dry run too, and nothing is changed", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("README.md", "See docs/T-1/.\n");
    commit();
    const before = snapshot();
    chmodSync(join(repo.project, "README.md"), 0o444);
    try {
      for (const dry of [true, false]) {
        const r = migrateDocs(repo.project, dry);
        expect(r.exitCode, r.output).toBe(1);
        expect(r.output).toContain("FAIL M6 README.md is not writable; nothing was changed");
        expect(snapshot()).toBe(before);
      }
    } finally {
      chmodSync(join(repo.project, "README.md"), 0o644);
    }
    expect(migrateDocs(repo.project, false).exitCode).toBe(0);
    expect(read("README.md")).toBe("See docs/tickets/T-1/.\n");
  });

  it("C-1: an interruption in M6 (moves done, one file rewritten, staged or not) is finished by a rerun", () => {
    for (const staged of [true, false]) {
      repo = makeTaskRepo();
      oldLayout();
      moveAll();
      put("AGENTS.md", "Tickets in docs/tickets/T-1/ and docs/findings/ at the root.\n");
      if (staged) git(repo.project, "add", "AGENTS.md");
      const r = migrateDocs(repo.project, false);
      expect(r.exitCode, r.output).toBe(0);
      expect(r.output).toContain("OK M1 resuming:");
      const resumed = { status: git(repo.project, "status", "--porcelain"), files: read("docs/tickets/T-1/LOGBOOK.md") };
      const clean = uninterrupted();
      expect(resumed.status).toBe(clean.status);
      expect(resumed.files).toBe(clean.files["/docs/tickets/T-1/LOGBOOK.md"]);
      repo.cleanup();
    }
  });

  it("C-1: every step leaves one staged set; nothing is unstaged or untracked after a run", () => {
    repo = makeTaskRepo();
    oldLayout();
    expect(migrateDocs(repo.project, false).exitCode).toBe(0);
    for (const line of git(repo.project, "status", "--porcelain").split("\n")) expect(line[1], line).toBe(" ");
  });

  it("C-1: an interruption in M7 (skeleton files missing or untracked) is finished by a rerun", () => {
    repo = makeTaskRepo();
    oldLayout();
    expect(migrateDocs(repo.project, false).exitCode).toBe(0);
    const whole = git(repo.project, "status", "--porcelain");
    git(repo.project, "rm", "-qf", "docs/rfcs/README.md", "docs/prds/README.md");
    git(repo.project, "reset", "-q", "--", "docs/issues/README.md");
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode, r.output).toBe(0);
    expect(r.output).toContain("OK M1 resuming:");
    expect(git(repo.project, "status", "--porcelain")).toBe(whole);
  });

  it("C-1: an interruption in M8 (a loose folder) is finished once the folder is removed", () => {
    repo = makeTaskRepo();
    oldLayout();
    mkdirSync(join(repo.project, "docs/emptyfoo"));
    const first = migrateDocs(repo.project, false);
    expect(first.exitCode).toBe(1);
    expect(first.output).toContain("FAIL M8 still loose at the root of docs/: emptyfoo");
    for (const line of git(repo.project, "status", "--porcelain").split("\n")) expect(line[1], line).toBe(" ");
    const refused = migrateDocs(repo.project, false);
    expect(refused.output).toContain("FAIL M8 still loose");
    expect(refused.output).toContain("OK M1 resuming:");
    rmSync(join(repo.project, "docs/emptyfoo"), { recursive: true });
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode, r.output).toBe(0);
    expect(r.output).toContain("OK M8 confirmed");
  });

  it("C-1: a staged add inside a moving folder is refused, naming the path, before and after the move", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("docs/T-2/EXTRA.md", "user file\n");
    git(repo.project, "add", "docs/T-2/EXTRA.md");
    const before = snapshot();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL M1 the working tree is not clean (A  docs/T-2/EXTRA.md");
    expect(snapshot()).toBe(before);
    repo.cleanup();
    repo = makeTaskRepo();
    oldLayout();
    moveAll();
    put("docs/tickets/T-2/EXTRA.md", "user file\n");
    git(repo.project, "add", "docs/tickets/T-2/EXTRA.md");
    const after = migrateDocs(repo.project, false);
    expect(after.exitCode).toBe(1);
    expect(after.output).toContain("docs/tickets/T-2/EXTRA.md");
    expect(after.output).toContain("a staged add the plan does not list");
  });

  it("C-1: a staged deletion is refused, naming the path", () => {
    repo = makeTaskRepo();
    oldLayout();
    moveAll();
    git(repo.project, "rm", "-qf", "docs/tickets/T-1/LOGBOOK.md");
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL M1 the working tree is not clean (D  docs/T-1/LOGBOOK.md");
    expect(r.output).toContain("a staged deletion that is not a move of the plan");
  });

  it("C-1: an unrelated edit to a markdown file beside a resumed migration is refused", () => {
    repo = makeTaskRepo();
    oldLayout();
    moveAll();
    put("docs/workflow/spec.md", "my own edit\n");
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("docs/workflow/spec.md is changed and its content is not what this migration writes");
  });

  it("C-13: a second run on a migrated tree rewrites nothing, even where a line names an old path on purpose", () => {
    repo = makeTaskRepo();
    oldLayout();
    migrateDocs(repo.project, false);
    commit();
    put("docs/workflow/spec.md", "Before, tickets lived in docs/T-1/ and findings/internal/x.md at the root.\n");
    commit();
    const before = snapshot();
    for (const dry of [true, false]) {
      const r = migrateDocs(repo.project, dry);
      expect(r.exitCode).toBe(0);
      expect(r.output).toContain("OK M2 already in the new layout");
      expect(r.output).not.toContain("rewr");
      expect(snapshot()).toBe(before);
    }
    expect(read("docs/workflow/spec.md")).toBe("Before, tickets lived in docs/T-1/ and findings/internal/x.md at the root.\n");
  });

  it("the link WARN does not say 'left as it is' when a path rule rewrites the text", () => {
    repo = makeTaskRepo();
    oldLayout();
    put("docs/workflow/y.md", "[x](docs/T-1/nope.md) and [z](gone.md)\n");
    commit();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode, r.output).toBe(0);
    expect(r.output).toMatch(/WARN M6 docs\/workflow\/y\.md:1 link to docs\/T-1\/nope\.md does not resolve; the path in it matches a cited path and was rewritten as text/);
    expect(r.output).toMatch(/link to gone\.md does not resolve; left as it is/);
    expect(read("docs/workflow/y.md")).toBe("[x](docs/tickets/T-1/nope.md) and [z](gone.md)\n");
  });

  /** A migration whose run finished: every move staged, the skeleton added, nothing committed. */
  const migratedUncommitted = (): void => {
    repo = makeTaskRepo();
    oldLayout();
    put("docs/T-1/data.png", "original bytes\n");
    commit();
    const r = migrateDocs(repo.project, false);
    expect(r.exitCode, r.output).toBe(0);
  };
  const refusesUntouched = (expected: string): void => {
    const state = (): string => `${snapshot()}\n${git(repo.project, "diff")}\n${git(repo.project, "diff", "--cached")}`;
    const before = state();
    for (const dry of [true, false]) {
      const r = migrateDocs(repo.project, dry);
      expect(r.exitCode, r.output).toBe(1);
      expect(r.output).toContain(expected);
      expect(state()).toBe(before);
    }
  };

  it("resume: an unstaged edit to a non-markdown file of a moved folder is refused", () => {
    migratedUncommitted();
    put("docs/tickets/T-1/data.png", "edited bytes\n");
    refusesUntouched("FAIL M1 the working tree is not clean (AM docs/tickets/T-1/data.png: a moved file whose content was changed");
    expect(read("docs/tickets/T-1/data.png")).toBe("edited bytes\n");
  });

  it("resume: an unstaged edit to a skeleton file is refused", () => {
    migratedUncommitted();
    put("docs/tickets/_template/ARCHITECTURE.md", "my own edit\n");
    refusesUntouched("FAIL M1 the working tree is not clean (AM docs/tickets/_template/ARCHITECTURE.md: a skeleton file whose content is not what docs init writes");
  });

  it("resume: a staged edit hidden by restoring the skeleton file in the working tree is refused", () => {
    migratedUncommitted();
    const written = read("docs/rfcs/README.md");
    put("docs/rfcs/README.md", "my own edit\n");
    git(repo.project, "add", "docs/rfcs/README.md");
    put("docs/rfcs/README.md", written);
    refusesUntouched("docs/rfcs/README.md: a skeleton file whose content is not what docs init writes");
  });

  it("resume: an edited untracked skeleton file is refused and not staged", () => {
    migratedUncommitted();
    git(repo.project, "reset", "-q", "--", "docs/issues/README.md");
    put("docs/issues/README.md", "my own text\n");
    refusesUntouched("?? docs/issues/README.md: a skeleton file whose content is not what docs init writes");
  });

  it("resume: an unrelated untracked file is refused", () => {
    migratedUncommitted();
    put("notes.txt", "mine\n");
    refusesUntouched("FAIL M1 the working tree is not clean (?? notes.txt: an untracked file the migration does not create");
  });

  it("resume: an unrelated staged rename is refused", () => {
    migratedUncommitted();
    git(repo.project, "mv", "src/a.ts", "src/b.ts");
    refusesUntouched("src/a.ts: a staged deletion that is not a move of the plan");
  });

  it("resume: a staged edit hidden by restoring a rewritten markdown file is refused, not overwritten in the index", () => {
    migratedUncommitted();
    const written = read("docs/workflow/spec.md");
    put("docs/workflow/spec.md", "my own edit\n");
    git(repo.project, "add", "docs/workflow/spec.md");
    put("docs/workflow/spec.md", written);
    refusesUntouched("MM docs/workflow/spec.md: a staged change the migration does not make");
  });
});
