import { afterEach, describe, expect, it } from "vitest";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { writeAtomically } from "../src/ticket/adopt";
import { git } from "./task-fixtures";
import type { TaskRepo } from "./task-fixtures";
import { BEGIN, END, ID, indexText, makeTicketRepo, nextSessionText, outLines, progressText, seedTicket, ticket } from "./ticket-fixtures";

/** Fixes of antagonist 094 (A-1 to A-8), on real git and real directories. */
let repo: TaskRepo;
afterEach(() => repo?.cleanup());
const folder = (): string => join(repo.project, "docs", ID);
const read = (name: string): string => readFileSync(join(folder(), name), "utf8");
const set = (phase: string, ...extra: string[]) => ticket(repo.project, "progress", "set", "--phase", phase, "--category", "a", "--status", "done", ...extra);
const line = (r: { output: string }, step: string): string => outLines(r).find((l) => l.split(" ")[1] === step) ?? "";
const adopt = () => ticket(repo.project, "init", "--ticket", ID, "--adopt");
const stage = (s: Parameters<typeof seedTicket>[1] = {}): void => {
  repo = makeTicketRepo();
  seedTicket(repo, s);
};
/** Replaces a seeded file by a directory of the same name. */
const asDirectory = (name: string): void => {
  const path = join(folder(), name);
  git(repo.project, "rm", "-q", "-f", `docs/${ID}/${name}`);
  mkdirSync(path);
};

describe("A-1 the phase is bounded, so it always reads back", () => {
  it("progress set refuses a phase above 999999 (exit 2, reason, nothing written) and accepts 999999", () => {
    stage();
    const old = read("PROGRESS.yaml");
    for (const phase of ["1000000", "1000000000000000000000", "9007199254740993", "99999999999999999999999999"]) {
      const r = set(phase);
      expect(r.exitCode, phase).toBe(2);
      expect(r.output).toContain("0 to 999999");
      expect(read("PROGRESS.yaml")).toBe(old);
    }
    expect(set("999999").exitCode).toBe(0);
    expect(read("PROGRESS.yaml")).toContain("phase: 999999\n");
    expect(set("1").exitCode).toBe(0);
  });

  it("the reader shares the bound: check FAILs T3 and status prints unknown on a phase above 999999", () => {
    stage({ progress: progressText(ID, [{ phase: 1000000, category: "a", status: "done" }]) });
    const c = ticket(repo.project, "check");
    expect(c.exitCode).toBe(1);
    expect(line(c, "T3")).toMatch(/^FAIL T3 PROGRESS\.yaml is invalid: .*1000000/);
    expect(outLines(ticket(repo.project, "status")).find((l) => l.startsWith("Done:"))).toMatch(/unknown \(docs\/TKT-1\/PROGRESS\.yaml: /);
    const e21 = progressText(ID, []).replace("entries: []", "entries:\n  - phase: 1e+21\n    category: a\n    status: done");
    repo.cleanup();
    stage({ progress: e21 });
    expect(line(ticket(repo.project, "check"), "T3")).toMatch(/^FAIL T3 /);
  });
});

describe("A-2 required files are regular readable files", () => {
  it("INDEX.md as a directory: T1 FAIL (not WARN), T2 FAIL, exit 1; status says not a readable file", () => {
    stage();
    asDirectory("INDEX.md");
    const r = ticket(repo.project, "check", "--ticket", ID);
    expect(r.exitCode).toBe(1);
    expect(line(r, "T1")).toBe("FAIL T1 INDEX.md is not a readable file");
    expect(line(r, "T2")).toBe("FAIL T2 not a readable file: INDEX.md");
    const s = ticket(repo.project, "status", "--ticket", ID);
    expect(outLines(s)).toContain("Ticket:     unknown (docs/TKT-1/INDEX.md: not a readable file)");
  });

  it("PROGRESS.yaml and NEXT-SESSION.md as directories: T2 FAIL, dependent steps not checked, status not a readable file", () => {
    stage();
    asDirectory("PROGRESS.yaml");
    asDirectory("NEXT-SESSION.md");
    const r = ticket(repo.project, "check");
    expect(r.exitCode).toBe(1);
    expect(line(r, "T2")).toBe("FAIL T2 not a readable file: PROGRESS.yaml, NEXT-SESSION.md");
    expect(line(r, "T3")).toMatch(/^WARN T3 not checked: PROGRESS\.yaml not a readable file/);
    expect(line(r, "T4")).toMatch(/^WARN T4 not checked: NEXT-SESSION\.md not a readable file/);
    const out = ticket(repo.project, "status").output;
    expect(out).toContain("Done: unknown (docs/TKT-1/PROGRESS.yaml: not a readable file)");
    expect(out).toContain("unknown (docs/TKT-1/NEXT-SESSION.md: not a readable file)");
  });

  it("a missing file is still called missing", () => {
    stage({ progress: null });
    expect(line(ticket(repo.project, "check"), "T2")).toBe("FAIL T2 missing: PROGRESS.yaml");
    expect(ticket(repo.project, "status").output).toContain("PROGRESS.yaml: file missing");
  });

  it("progress set on a PROGRESS.yaml that is a directory fails and leaves it alone", () => {
    stage();
    asDirectory("PROGRESS.yaml");
    const r = set("1");
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL P2");
    expect(lstatSync(join(folder(), "PROGRESS.yaml")).isDirectory()).toBe(true);
  });

  it("adopt on an INDEX.md that is a directory says not a readable file and writes nothing", () => {
    stage({ progress: null });
    asDirectory("INDEX.md");
    const r = adopt();
    expect(r.exitCode).toBe(1);
    expect(r.output).toContain("FAIL A2 docs/TKT-1/INDEX.md is not a readable file");
    expect(existsSync(join(folder(), "PROGRESS.yaml"))).toBe(false);
  });
});

describe("A-3 adopt warns about markers that check T4 will reject", () => {
  const cases: [string, string][] = [
    ["reversed", `# x\n${END}\n${BEGIN}\n`],
    ["duplicated begin", `# x\n${BEGIN}\n${BEGIN}\n${END}\n`],
    ["duplicated end", `# x\n${BEGIN}\n${END}\n${END}\n`],
  ];
  for (const [name, nextSession] of cases) {
    it(`${name}: WARN A4 naming T4, exit 0, the file untouched, and check then FAILs T4`, () => {
      stage({ nextSession });
      const r = adopt();
      expect(r.exitCode).toBe(0);
      expect(line(r, "A4")).toMatch(/^WARN A4 NEXT-SESSION\.md .*T4/);
      expect(read("NEXT-SESSION.md")).toBe(nextSession);
      expect(line(ticket(repo.project, "check"), "T4")).toMatch(/^FAIL T4 /);
    });
  }

  it("exactly one begin before one end is still OK A4", () => {
    stage({ nextSession: nextSessionText(ID, ["prompt"]) });
    expect(line(adopt(), "A4")).toBe("OK A4 NEXT-SESSION.md has its markers; left untouched");
  });
});

describe("A-4 a symlinked PROGRESS.yaml or NEXT-SESSION.md is refused", () => {
  it("adopt: FAIL A4 on a symlinked NEXT-SESSION.md (also a dangling one), nothing written, link and target kept", () => {
    stage({ progress: null, nextSession: null });
    const target = join(repo.project, "elsewhere.md");
    writeFileSync(target, "# notes\n");
    symlinkSync(target, join(folder(), "NEXT-SESSION.md"));
    const r = adopt();
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL A4 .*symlink/);
    expect(lstatSync(join(folder(), "NEXT-SESSION.md")).isSymbolicLink()).toBe(true);
    expect(readFileSync(target, "utf8")).toBe("# notes\n");
    expect(existsSync(join(folder(), "PROGRESS.yaml"))).toBe(false);
    repo.cleanup();
    stage({ progress: null, nextSession: null });
    symlinkSync(join(repo.project, "nowhere.md"), join(folder(), "NEXT-SESSION.md"));
    const dangling = adopt();
    expect(dangling.exitCode).toBe(1);
    expect(dangling.output).toMatch(/FAIL A4 .*symlink/);
    expect(lstatSync(join(folder(), "NEXT-SESSION.md")).isSymbolicLink()).toBe(true);
  });

  it("progress set: FAIL P2 on a symlinked PROGRESS.yaml, nothing written, link and target kept", () => {
    stage({ progress: null });
    const target = join(repo.project, "elsewhere.yaml");
    const text = progressText(ID, []);
    writeFileSync(target, text);
    symlinkSync(target, join(folder(), "PROGRESS.yaml"));
    const r = set("1");
    expect(r.exitCode).toBe(1);
    expect(r.output).toMatch(/FAIL P2 .*symlink/);
    expect(r.output).not.toContain("P3");
    expect(lstatSync(join(folder(), "PROGRESS.yaml")).isSymbolicLink()).toBe(true);
    expect(readFileSync(target, "utf8")).toBe(text);
    expect(readdirSync(folder()).filter((n) => n.includes(".tmp-"))).toEqual([]);
  });
});

describe("A-5 a failed write names what was already written", () => {
  it("writeAtomically: a failing second rename reports the first file as written, and removes the temporary files", () => {
    stage();
    const dir = join(repo.project, "docs", "scratch");
    mkdirSync(join(dir, "SECOND", "inside"), { recursive: true });
    const failed = writeAtomically(dir, [{ name: "FIRST", text: "one\n" }, { name: "SECOND", text: "two\n" }]);
    expect(failed).not.toBeNull();
    expect(failed!.written).toEqual(["FIRST"]);
    expect(readFileSync(join(dir, "FIRST"), "utf8")).toBe("one\n");
    expect(readdirSync(dir).sort()).toEqual(["FIRST", "SECOND"]);
  });

  it("writeAtomically: a first failure reports nothing written; success reports null", () => {
    stage();
    const dir = join(repo.project, "docs", "scratch");
    mkdirSync(join(dir, "FIRST", "inside"), { recursive: true });
    expect(writeAtomically(dir, [{ name: "FIRST", text: "one\n" }])!.written).toEqual([]);
    expect(writeAtomically(dir, [{ name: "OTHER", text: "x\n" }])).toBeNull();
  });
});

describe("A-6 the front matter of INDEX.md is read strictly", () => {
  const dup = "---\nticket: TKT-1\nmode: full\nmode: local\nstatus: X\n---\n";
  const crlf = indexText(ID).replace(/\n/g, "\r\n");

  it("a duplicate key is FAIL T1 and FAIL A2, naming the key", () => {
    stage({ index: dup, progress: null });
    const c = ticket(repo.project, "check");
    expect(c.exitCode).toBe(1);
    expect(line(c, "T1")).toBe("FAIL T1 INDEX.md: the front matter has the key mode more than once");
    const a = adopt();
    expect(a.exitCode).toBe(1);
    expect(a.output).toMatch(/FAIL A2 .*mode more than once/);
    expect(existsSync(join(folder(), "PROGRESS.yaml"))).toBe(false);
    expect(ticket(repo.project, "status").output).toContain("Mode:       unknown (docs/TKT-1/INDEX.md: the front matter has the key mode more than once)");
  });

  it("CRLF line endings are named in T1, A2 and status", () => {
    stage({ index: crlf, progress: null });
    expect(line(ticket(repo.project, "check"), "T1")).toMatch(/^FAIL T1 INDEX\.md: CRLF/);
    const a = adopt();
    expect(a.exitCode).toBe(1);
    expect(a.output).toMatch(/FAIL A2 .*CRLF/);
    expect(existsSync(join(folder(), "PROGRESS.yaml"))).toBe(false);
    expect(ticket(repo.project, "status").output).toMatch(/Ticket: .*unknown \(docs\/TKT-1\/INDEX\.md: CRLF/);
  });
});

describe("A-7 a ticket id never leaves the docs root, whatever the pattern", () => {
  it("with a pattern that allows . / and \\ (.+ itself is refused by the config validation), ids with a separator, . or .. are refused (exit 2) by every subcommand and nothing is created", () => {
    repo = makeTicketRepo();
    mkdirSync(join(repo.project, ".maestro"));
    writeFileSync(join(repo.project, ".maestro", "config.yaml"), "workflow:\n  ticket:\n    pattern: '[A-Za-z0-9./\\\\-]+'\n");
    seedTicket(repo, { id: "plain" });
    const before = readdirSync(repo.project).sort();
    for (const id of ["../x", "a/b", "a\\b", "..", ".", "/abs"]) {
      for (const args of [["init", "--ticket", id, "--mode", "full"], ["init", "--ticket", id, "--adopt"], ["status", "--ticket", id], ["check", "--ticket", id], ["progress", "set", "--phase", "1", "--category", "a", "--status", "done", "--ticket", id]]) {
        const r = ticket(repo.project, ...args);
        expect(r.exitCode, args.join(" ")).toBe(2);
      }
    }
    expect(readdirSync(repo.project).sort()).toEqual(before);
    expect(existsSync(join(repo.project, "..", "x"))).toBe(false);
    const ok = ticket(repo.project, "init", "--ticket", "fine-1", "--mode", "full");
    expect(ok.output).toContain("OK I7");
  });
});

describe("A-8 --help counts only where a flag stands", () => {
  it("a --help that is the value of a flag is not help: exit 2, nothing created", () => {
    repo = makeTicketRepo();
    for (const args of [["init", "--ticket", "GH-4", "--mode", "--help"], ["init", "--ticket", "--help", "--mode", "full"], ["status", "--ticket", "--help"], ["check", "--ticket", "-h"], ["progress", "set", "--phase", "1", "--category", "--help", "--status", "done"]]) {
      const r = ticket(repo.project, ...args);
      expect(r.exitCode, args.join(" ")).toBe(2);
    }
    expect(existsSync(join(repo.project, "docs", "GH-4"))).toBe(false);
  });

  it("--help and -h in flag position still print usage with exit 0", () => {
    repo = makeTicketRepo();
    for (const args of [["init", "--help"], ["init", "--ticket", "GH-4", "-h"], ["init", "--adopt", "--help"], ["status", "-h"], ["check", "--ticket", "GH-4", "--help"], ["progress", "set", "--help"], ["progress", "set", "--phase", "1", "-h"]]) {
      const r = ticket(repo.project, ...args);
      expect(r.exitCode, args.join(" ")).toBe(0);
      expect(r.output).toContain("usage: maestro ticket");
    }
  });
});
