import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { commitFile, git } from "./task-fixtures";
import { BEGIN, END, type Entry, ID, makeTicketRepo, nextSessionText, outLines, progressText, seedTicket, ticket, type Seed } from "./ticket-fixtures";
import type { TaskRepo } from "./task-fixtures";

let repo: TaskRepo;
afterEach(() => repo?.cleanup());
const e = (phase: number, category: string, status: string): Entry => ({ phase, category, status });
const check = (...extra: string[]) => ticket(repo.project, "check", ...extra);
const kinds = (r: { output: string }): string[] => outLines(r).filter((l) => !l.startsWith("check:")).map((l) => l.split(" ").slice(0, 2).join(" "));
const find = (r: { output: string }, id: string): string => outLines(r).find((l) => l.split(" ")[1] === id) ?? "";
/** A ticket whose phase 1 is done and logged: every check passes. */
const good = (extra: Seed = {}): void => {
  seedTicket(repo, { entries: [e(1, "documentation", "done")], ...extra });
};

describe("maestro ticket check", () => {
  it("prints every step as OK on a sound ticket and exits 0", () => {
    repo = makeTicketRepo();
    good();
    const r = check();
    expect(r.exitCode).toBe(0);
    expect(kinds(r)).toEqual(["OK T1", "OK T2", "OK T3", "OK T4", "OK G1", "OK G2", "OK G3", "OK L1", "OK L2", "OK L3", "OK O1", "OK K1", "OK K2", "OK K3", "OK S1", "OK C1", "OK C2", "OK C3", "OK C4", "OK C5", "OK C7", "OK C8", "OK C9", "OK C10", "OK D1", "OK C6", "OK C11", "OK C12", "OK C13", "OK C14"]);
    expect(find(r, "T1")).toBe("OK T1 INDEX.md: ticket TKT-1, mode full");
    expect(find(r, "T3")).toBe("OK T3 PROGRESS.yaml valid, 1 entries");
    expect(outLines(r).at(-1)).toBe("check: 30 OK, 0 WARN, 0 FAIL");
  });

  it("does not stop at the first FAIL, exits 1, and counts each level", () => {
    repo = makeTicketRepo();
    good({ nextSession: `text\n${BEGIN}\nno end\n`, logbook: "# Logbook\n" });
    const r = check();
    expect(r.exitCode).toBe(1);
    expect(find(r, "T4")).toBe("FAIL T4 NEXT-SESSION.md has no maestro:next-session:end marker");
    expect(kinds(r)).toEqual(["OK T1", "OK T2", "OK T3", "FAIL T4", "OK G1", "OK G2", "OK G3", "WARN L1", "OK L2", "OK L3", "OK O1", "OK K1", "OK K2", "OK K3", "OK S1", "OK C1", "OK C2", "OK C3", "OK C4", "OK C5", "OK C7", "OK C8", "OK C9", "OK C10", "OK D1", "OK C6", "OK C11", "OK C12", "OK C13", "OK C14"]);
    expect(outLines(r).at(-1)).toBe("check: 28 OK, 1 WARN, 1 FAIL");
  });

  it("WARNs alone keep exit 0", () => {
    repo = makeTicketRepo();
    good({ logbook: "# Logbook\n" });
    const r = check();
    expect(r.exitCode).toBe(0);
    expect(r.output).toContain("WARN L1");
  });

  it("is read only: it writes nothing and touches no git state", () => {
    repo = makeTicketRepo();
    good();
    const head = git(repo.project, "rev-parse", "HEAD");
    check();
    expect(git(repo.project, "status", "--porcelain")).toBe("");
    expect(git(repo.project, "rev-parse", "HEAD")).toBe(head);
  });

  it("exit 2 on a usage error or an unresolvable ticket", () => {
    repo = makeTicketRepo();
    good();
    for (const args of [["--bogus", "1"], ["--ticket"], ["extra"]]) expect(check(...args).exitCode, args.join(" ")).toBe(2);
    expect(check("--ticket", "bad").exitCode).toBe(2);
    expect(check("--help").exitCode).toBe(0);
    expect(check("--help").output).toContain("usage: maestro ticket check");
  });

  describe("T1 INDEX.md", () => {
    it("FAILs on another ticket, an invalid mode, a missing key or no front matter", () => {
      const cases: [string, RegExp][] = [
        ["---\nticket: OTHER-2\nmode: full\n---\n", /^FAIL T1 .*OTHER-2/],
        ["---\nticket: TKT-1\nmode: both\n---\n", /^FAIL T1 .*mode/],
        ["---\nticket: TKT-1\n---\n", /^FAIL T1 .*mode/],
        ["---\nmode: full\n---\n", /^FAIL T1 .*ticket/],
        ["just text\n", /^FAIL T1 .*front matter/],
      ];
      for (const [index, expected] of cases) {
        repo = makeTicketRepo();
        good({ index });
        const r = check();
        expect(r.exitCode, index).toBe(1);
        expect(find(r, "T1")).toMatch(expected);
        repo.cleanup();
      }
    });

    it("accepts mode local", () => {
      repo = makeTicketRepo();
      good({ mode: "local" });
      expect(find(check(), "T1")).toBe("OK T1 INDEX.md: ticket TKT-1, mode local");
    });
  });

  describe("T2 required files", () => {
    it("FAILs naming the missing files, and the steps that needed them print not checked", () => {
      repo = makeTicketRepo();
      good({ progress: null, nextSession: null, logbook: null });
      const r = check();
      expect(r.exitCode).toBe(1);
      expect(find(r, "T2")).toBe("FAIL T2 missing: LOGBOOK.md, PROGRESS.yaml, NEXT-SESSION.md");
      expect(find(r, "T3")).toMatch(/^WARN T3 not checked: /);
      expect(find(r, "T4")).toMatch(/^WARN T4 not checked: /);
      expect(find(r, "L1")).toMatch(/^WARN L1 not checked: /);
      expect(find(r, "G3")).toMatch(/^WARN G3 not checked: /);
    });

    it("a missing INDEX.md is a T2 FAIL and T1 is not checked", () => {
      repo = makeTicketRepo();
      good({ index: null });
      const r = check("--ticket", ID);
      expect(find(r, "T2")).toBe("FAIL T2 missing: INDEX.md");
      expect(find(r, "T1")).toMatch(/^WARN T1 not checked: /);
      expect(r.exitCode).toBe(1);
    });
  });

  describe("T3 PROGRESS.yaml", () => {
    const valid = progressText(ID, [e(1, "a", "done"), e(2, "a", "pending")]);
    const variants: [string, string][] = [
      ["entries out of order", progressText(ID, [e(2, "a", "done"), e(1, "a", "done")])],
      ["category out of order", progressText(ID, [e(1, "b", "done"), e(1, "a", "done")])],
      ["a duplicate pair", progressText(ID, [e(1, "a", "done"), e(1, "a", "pending")])],
      ["ticket of another id", progressText("OTHER-9", [])],
      ["a bad date", progressText(ID, [], "2026-1-2")],
      ["a bad status", valid.replace("status: done", "status: finished")],
      ["a quoted value", valid.replace("category: a\n    status: done", 'category: "a"\n    status: done')],
      ["a leading zero phase", valid.replace("phase: 1\n", "phase: 01\n")],
      ["an extra key", valid.replace("    status: done\n", "    status: done\n    note: x\n")],
      ["keys in another order", valid.replace("    category: a\n    status: done\n", "    status: done\n    category: a\n")],
      ["a missing comment line", valid.split("\n").slice(1).join("\n")],
      ["an extra comment", valid.replace("updated:", "# hi\nupdated:")],
      ["CRLF line endings", valid.replace(/\n/g, "\r\n")],
      ["no trailing newline", valid.trimEnd()],
      ["two trailing newlines", `${valid}\n`],
      ["a flow list", valid.replace(/entries:[\s\S]*/, "entries: [{phase: 1}]\n")],
      ["a swapped top-level order", valid.replace("ticket: TKT-1\nupdated: 2026-01-02", "updated: 2026-01-02\nticket: TKT-1")],
    ];
    for (const [name, progress] of variants) {
      it(`FAILs on ${name}`, () => {
        repo = makeTicketRepo();
        good({ progress });
        const r = check();
        expect(r.exitCode).toBe(1);
        expect(find(r, "T3")).toMatch(/^FAIL T3 PROGRESS\.yaml is invalid: /);
      });
    }

    it("accepts a valid file with several entries and an empty one", () => {
      repo = makeTicketRepo();
      good({ progress: valid });
      expect(find(check(), "T3")).toBe("OK T3 PROGRESS.yaml valid, 2 entries");
      repo.cleanup();
      repo = makeTicketRepo();
      good({ progress: progressText(ID, []) });
      expect(find(check(), "T3")).toBe("OK T3 PROGRESS.yaml valid, 0 entries");
    });
  });

  describe("T4 NEXT-SESSION.md", () => {
    it("FAILs on a missing, repeated or misordered marker", () => {
      const cases: [string, RegExp][] = [
        [`x\n${END}\n`, /has no maestro:next-session:begin marker$/],
        [`x\n${BEGIN}\n`, /has no maestro:next-session:end marker$/],
        [`${BEGIN}\n${BEGIN}\n${END}\n`, /has more than one/],
        [`${BEGIN}\n${END}\n${END}\n`, /has more than one/],
        [`${END}\n${BEGIN}\n`, /has the end marker before the begin marker/],
        ["nothing\n", /has no maestro:next-session:begin marker$/],
      ];
      for (const [nextSession, expected] of cases) {
        repo = makeTicketRepo();
        good({ nextSession });
        const r = check();
        expect(r.exitCode, nextSession).toBe(1);
        expect(find(r, "T4")).toMatch(new RegExp(`^FAIL T4 NEXT-SESSION\\.md ${expected.source}`));
        repo.cleanup();
      }
    });

    it("an empty block is OK, as init creates it", () => {
      repo = makeTicketRepo();
      good({ nextSession: nextSessionText(ID, []) });
      expect(find(check(), "T4")).toMatch(/^OK T4 /);
    });
  });

  describe("G1 and G2 coherence with git (WARN)", () => {
    it("G1 WARNs on a detached HEAD, exit 0", () => {
      repo = makeTicketRepo();
      good();
      git(repo.project, "checkout", "--detach");
      const r = check();
      expect(r.exitCode).toBe(0);
      expect(find(r, "G1")).toMatch(/^WARN G1 .*detached/);
    });

    it("G2 WARNs when the worktree was moved, so its registration is prunable", () => {
      repo = makeTicketRepo();
      good();
      git(repo.project, "worktree", "add", repo.worktree, "-b", "feat/moved");
      const moved = join(repo.base, "wt-moved");
      renameSync(repo.worktree, moved);
      const r = ticket(moved, "check");
      expect(r.exitCode).toBe(0);
      expect(find(r, "G2")).toMatch(/^WARN G2 /);
    });

    it("G2 is OK in a healthy linked worktree", () => {
      repo = makeTicketRepo();
      good();
      git(repo.project, "worktree", "add", repo.worktree, "-b", "feat/linked");
      expect(find(ticket(repo.worktree, "check"), "G2")).toMatch(/^OK G2 /);
    });
  });

  describe("G3 a done phase has no unmerged branch", () => {
    const branchWithCommit = (name: string): void => {
      git(repo.project, "checkout", "-b", name);
      commitFile(repo.project, `${name.replace(/\W/g, "_")}.txt`);
      git(repo.project, "checkout", "main");
    };

    it("WARNs naming the branch and the default branch, for a done phase", () => {
      repo = makeTicketRepo();
      seedTicket(repo, { entries: [e(6, "a", "done")], logbook: "## 2026-01-01\nphase 6\n" });
      branchWithCommit("feat/claude-kit-phase6");
      const r = check();
      expect(r.exitCode).toBe(0);
      expect(find(r, "G3")).toBe("WARN G3 phase 6 is done but branch feat/claude-kit-phase6 is not merged into main");
    });

    it("matches case-insensitively and by the delimiters, not by a longer number", () => {
      repo = makeTicketRepo();
      seedTicket(repo, { entries: [e(1, "a", "done"), e(6, "a", "done")], logbook: "## 2026-01-01\nphase 1 phase 6\n" });
      branchWithCommit("Feature-PHASE6-x");
      branchWithCommit("work/phase-10");
      branchWithCommit("phase-1x");
      const r = check();
      expect(outLines(r).filter((l) => l.startsWith("WARN G3"))).toEqual(["WARN G3 phase 6 is done but branch Feature-PHASE6-x is not merged into main"]);
    });

    it("is OK once the branch is merged, and ignores a phase that is not done", () => {
      repo = makeTicketRepo();
      seedTicket(repo, { entries: [e(6, "a", "done"), e(7, "a", "in-progress")], logbook: "## 2026-01-01\nphase 6\n" });
      branchWithCommit("feat/phase7");
      branchWithCommit("feat/phase6");
      git(repo.project, "merge", "--ff-only", "feat/phase6");
      expect(find(check(), "G3")).toMatch(/^OK G3 /);
    });

    it("takes the default branch from origin/HEAD, else main", () => {
      repo = makeTicketRepo();
      seedTicket(repo, { entries: [e(6, "a", "done")], logbook: "## 2026-01-01\nphase 6\n" });
      branchWithCommit("feat/phase6");
      git(repo.project, "branch", "develop", "feat/phase6");
      git(repo.project, "update-ref", "refs/remotes/origin/develop", "feat/phase6");
      git(repo.project, "symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/develop");
      expect(find(check(), "G3")).toMatch(/^OK G3 /);
    });
  });

  describe("L1 drift against LOGBOOK.md (WARN, the LOGBOOK wins)", () => {
    const l1 = (logbook: string, phases: number[]): string[] => {
      repo = makeTicketRepo();
      seedTicket(repo, { entries: phases.map((p) => e(p, "a", "done")), logbook });
      return outLines(check()).filter((l) => l.split(" ")[1] === "L1");
    };
    const warn = (n: number): string => `WARN L1 phase ${n} is done in PROGRESS.yaml but LOGBOOK.md has no dated entry that mentions it; the LOGBOOK wins`;

    it("is OK when every done phase is mentioned in a dated entry; Phase 1, phase-1, Phase 1.5 and a mention in the body count", () => {
      for (const text of ["## 2026-01-01 - Phase 1\n", "## 2026-01-01 10:30 - phase-1\n", "## 2026-01-01\nPHASE 1.5 done\n", "## 2026-01-01 - x\nbody phase 1 body\n"]) {
        expect(l1(`# Logbook\n\n${text}`, [1]), text).toEqual([expect.stringMatching(/^OK L1 /)]);
        repo.cleanup();
      }
    });

    it("WARNs, one line per phase, when the phase is only mentioned as part of a longer number or not at all", () => {
      expect(l1("## 2026-01-01 - Phase 10\n## 2026-01-02 - Phase 11 and phase 100\n", [1, 2])).toEqual([warn(1), warn(2)]);
    });

    it("an entry ends at the next '## ': a mention under another heading does not count", () => {
      expect(l1("## 2026-01-01 - Phase 2\ntext\n## Notes\nphase 1 is mentioned here\n", [1, 2])).toEqual([warn(1)]);
    });

    it("an undated heading does not start an entry, nor does the template placeholder", () => {
      expect(l1("## Phase 1 summary\n\n## <YYYY-MM-DD - title>\nphase 1\n", [1])).toEqual([warn(1)]);
    });

    it("a mention before the first dated entry does not count", () => {
      expect(l1("Intro about phase 1.\n\n## 2026-01-01 - other\n", [1])).toEqual([warn(1)]);
    });

    it("a phase that is not done needs no mention", () => {
      repo = makeTicketRepo();
      seedTicket(repo, { entries: [e(1, "a", "in-progress"), e(2, "a", "pending")], logbook: "# Logbook\n" });
      expect(outLines(check()).filter((l) => l.split(" ")[1] === "L1")).toEqual([expect.stringMatching(/^OK L1 /)]);
    });
  });
  describe("O1 evidence outside the repository (WARN, never FAIL)", () => {
    const o1 = (files: Record<string, string>): string[] => {
      repo = makeTicketRepo();
      const dir = seedTicket(repo, { entries: [e(1, "documentation", "done")] });
      mkdirSync(join(dir, "delegations"), { recursive: true });
      for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
      git(repo.project, "add", ".");
      git(repo.project, "commit", "--allow-empty", "-m", "records");
      return outLines(check()).filter((l) => l.split(" ")[1] === "O1");
    };

    it("is OK on a ticket whose records cite nothing outside the repository", () => {
      expect(o1({})).toEqual(["OK O1 no record cites evidence outside the repository"]);
    });

    it("WARNs naming the file and its first offending line for a record citing /tmp/x/probe.txt", () => {
      const r = o1({ "AUDIT.md": "# Audit\n\nthe probe is in /tmp/x/probe.txt\nand /tmp/y\n" });
      expect(r).toEqual(["WARN O1 AUDIT.md:3 cites evidence outside the repository (/tmp, scratchpad, mktemp or ~/); truth stays in the repository"]);
    });

    it("flags /var/tmp/, a scratchpad path, mktemp and ~/ and names a delegations/ file with its relative path", () => {
      const r = o1({ "a.md": "see /var/tmp/a\n", "b.md": "x\n/tmp/claude-1/s/1/scratchpad/d.md\n", "c.yaml": "k: v\nout: $(mktemp)\n", "d.md": "~/notes.txt\n", "delegations/001-x.md": "draft at /tmp/d.md\n" });
      expect(r.map((l) => l.split(" ").slice(0, 3).join(" "))).toEqual(["WARN O1 a.md:1", "WARN O1 b.md:2", "WARN O1 c.yaml:2", "WARN O1 d.md:1", "WARN O1 delegations/001-x.md:1"]);
    });

    it("does not flag a line that says logs, clones or command output, or that names maestro task tmp", () => {
      const r = o1({ "a.md": "logs go to /tmp/x/run.log\nthe clone is /tmp/x/repo\ncommand output in /tmp/o\nrun `maestro task tmp new` for /tmp/z\n" });
      expect(r).toEqual(["OK O1 no record cites evidence outside the repository"]);
    });

    it("does not flag a line that forbids or instructs, even with ~/ or a scratchpad path", () => {
      const r = o1({ "a.md": "Do not write to ~/.claude\nnever use /tmp/x/a\nyou must not keep /tmp/y\ndon't leave drafts in /var/tmp/z\nno files under /tmp/w\nwork without /scratchpad/q\n" });
      expect(r).toEqual(["OK O1 no record cites evidence outside the repository"]);
    });

    it("does not flag a bare mktemp -d mention but still flags a real path on a plain line", () => {
      expect(o1({ "a.md": "make a directory with mktemp -d\nuse `mktemp -d` under your scratch\n" })).toEqual(["OK O1 no record cites evidence outside the repository"]);
      expect(o1({ "a.md": "left over: /tmp/claude-1/s/1/scratchpad/x\n" })).toEqual([expect.stringMatching(/^WARN O1 a\.md:1 /)]);
    });

    it("does not flag ~/ followed by a dot (a configuration directory) but still flags ~/notes.txt", () => {
      expect(o1({ "a.md": "the plugin is enabled in ~/.claude/settings.json\ncat ~/.aws/credentials\n" })).toEqual(["OK O1 no record cites evidence outside the repository"]);
      expect(o1({ "a.md": "saved in ~/notes.txt\n" })).toEqual([expect.stringMatching(/^WARN O1 a\.md:1 /)]);
    });

    it("flags a path inside a fenced block conservatively, like any other line", () => {
      expect(o1({ "a.md": "```bash\ncat /tmp/x/probe.txt\n```\n" })).toEqual([expect.stringMatching(/^WARN O1 a\.md:2 /)]);
    });

    it("does not flag a word that only contains tmp, and keeps exit 0 with the WARN", () => {
      expect(o1({ "a.md": "see src/tmp/x and mytmp/y and https://e.com/tmp/z\n" })).toEqual(["OK O1 no record cites evidence outside the repository"]);
      o1({ "QUESTIONS.md": "/tmp/x\n" });
      expect(check().exitCode).toBe(0);
    });

    it("is not checked, never a FAIL, for a record that is not a readable file", () => {
      repo = makeTicketRepo();
      const dir = seedTicket(repo, { entries: [e(1, "documentation", "done")] });
      mkdirSync(join(dir, "notes.md"));
      const r = check();
      expect(find(r, "O1")).toBe("WARN O1 not checked: notes.md not a readable file");
      expect(r.exitCode).toBe(0);
    });
  });
});
